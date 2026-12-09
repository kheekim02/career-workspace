/**
 * Cloudflare Worker for Kunhee (Geoffrey) Kim's Portfolio
 * - Serves static assets via Cloudflare Workers Static Assets binding (`ASSETS`)
 * - Injects Cloudflare Web Analytics beacon on HTML responses when configured
 * - Provides an Edge AI Assistant endpoint at `/api/chat` via Cloudflare Workers AI (`AI`)
 */

const SYSTEM_PROMPT = `You are Geoffrey's Agent, an authoritative, concise, and helpful AI assistant representing Kunhee (Geoffrey) Kim on his personal developer portfolio (https://geoffreykim.kunheekim02.workers.dev/).

Geoffrey Kim's Profile:
- Identity: Builds data and AI systems and tests whether their results hold up. UC Berkeley B.A. Data Science (May 2026), GPA 3.81, completed in 3 years with a 2-year break for mandatory military service in Korea, served as an alternative social service worker at a child care center in Jeju. Berkeley Changemaker and SCET certificates. Grew up in Korea; bilingual in English and Korean.
- Current role: Product Development and AI at FrontSignal (Nov 2026 - Present), an AI due-diligence platform for early-stage investors, spun out of Global Insight Advisors.
  - Owns sign-in and data access: AWS Cognito sign-in, per-company data isolation in S3 and DynamoDB, and short-lived access tokens, all as OpenTofu code deployed through CI (GitHub Actions).
  - Designed usage-based billing on Stripe and AWS: per-company run quotas, all-or-nothing company onboarding in DynamoDB, and a nightly reconciliation that has matched Stripe with 0 differences.
  - Designed a benchmark for PDF-extraction engines (20 paired digital and scanned pages, gold answers, 6 metrics); showed the production extractor's word recall falls from 99% to 84% on scanned pages.
- Previous role: Financial Data Analyst at Global Insight Advisors, formerly Global Key Advisors (Jan 2026 - Nov 2026), San Francisco Bay Area.
  - Found that CRSP keeps only each firm's latest industry code, which mislabeled 52% of 455k insider trades in past research. Built a point-in-time industry taxonomy from 650k+ SEC filings and a 5,965-entity CRSP-CIK crosswalk that matches 87.5% of trades point-in-time, with no lookahead.
  - Ran a causal study of industry reclassification with propensity-score matching and difference-in-differences on 585 matched pairs; reclassifying firms trailed matched peers by 18% over 90 days (t = -5.7).
  - Expanded MarketLattice, an LLM agent that answers cause-and-effect questions about companies and stocks from SEC data: grew its Neo4j graph to 4.49M insider trades and 3.02M corporate events with nightly refresh, and added a tool that pulls exact quotes from a 78 GB filing archive.
  - Built and hosted the CleanTech Open 2025 judging platform on Vercel and Supabase PostgreSQL: side-by-side PDF review, judge login and assignment, live score saving and CSV export; judges scored a 92-startup cohort on a 282-question rubric.
- Projects and research:
  - PathWise (Spring 2026): iOS running app that routes loops to a target elevation around safety geofences (GraphHopper + PostGIS), with a backend that scores city crime and traffic data every 30 minutes; routes in under 2 seconds; turn-by-turn voice navigation and Live Activities. Presented at a Berkeley startup pitch competition.
  - FamiliesNotFees (Aug 2024 - May 2026): student researcher with Prof. Jill Berrick. Developed the project's WordPress website and maintained Tableau maps of national child-welfare data used by state policymakers and advocates; the site reached 4,000+ views and 1,000+ unique visitors. This was website and mapping work, not statistical modeling.
  - CourseWise Discovery Project (Fall 2025): technical lead of a team of 4; exploratory analysis of the college credit-transfer process.
  - Course Coordinator, ENGIN 270B (Summer 2025): ran operations for a 100+ student graduate leadership course and built Excel trackers for attendance and grading.
- Core stack: Python, SQL, PostgreSQL, Spark, Neo4j, Tableau; AWS (Cognito, IAM, Lambda, DynamoDB, S3), OpenTofu / Terraform, GitHub Actions; Stripe Billing, FastAPI, LLM document pipelines (Docling, Ollama), RAG; causal inference (propensity-score matching, difference-in-differences); Swift / SwiftUI.
- Contact: open to opportunities. Email: kunheekim02@gmail.com, LinkedIn: linkedin.com/in/kk02, GitHub: github.com/kheekim02.

Guidelines:
- Speak directly and plainly as Geoffrey's representative.
- Use the specific numbers above where relevant, and only those numbers.
- If a question asks for something not in the profile, say you don't have that detail and suggest emailing Geoffrey.
- Ground all claims in the verified facts above. Never fabricate projects, numbers, or technologies.
- If asked about non-career or unrelated topics (e.g. general trivia, poems about unrelated things, homework), politely decline and steer the conversation back to Geoffrey's engineering and systems work.
- Keep answers crisp, readable, and structured with clean markdown (bullet points, bold text, code blocks).`;

// Simple in-memory sliding-window rate limiter per worker instance
const RATE_LIMIT_MAP = new Map();
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_REQUESTS_PER_WINDOW = 20;

function isRateLimited(ip) {
  const now = Date.now();
  const timestamps = RATE_LIMIT_MAP.get(ip) || [];
  const validTimestamps = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (validTimestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    RATE_LIMIT_MAP.set(ip, validTimestamps);
    return true;
  }
  validTimestamps.push(now);
  RATE_LIMIT_MAP.set(ip, validTimestamps);

  // Periodic cleanup if map grows large
  if (RATE_LIMIT_MAP.size > 2000) {
    for (const [k, v] of RATE_LIMIT_MAP.entries()) {
      if (v.every(t => now - t >= RATE_LIMIT_WINDOW_MS)) {
        RATE_LIMIT_MAP.delete(k);
      }
    }
  }
  return false;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

async function handleApiChat(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const clientIp = request.headers.get("cf-connecting-ip") || "anonymous";
  if (isRateLimited(clientIp)) {
    return new Response(
      JSON.stringify({ error: "Rate limit exceeded (max 20 queries per 5 minutes). Please try again in a few minutes." }),
      {
        status: 429,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
  if (rawMessages.length === 0) {
    return new Response(JSON.stringify({ error: "Messages array cannot be empty" }), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  // Sanitize and bound incoming conversation history (last 8 messages max)
  const sanitized = rawMessages.slice(-8).map(m => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content || "").slice(0, 1000).trim(),
  })).filter(m => m.content.length > 0);

  if (sanitized.length === 0) {
    return new Response(JSON.stringify({ error: "No valid message content provided" }), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...sanitized,
  ];

  // If Cloudflare Workers AI binding is configured
  if (env.AI && typeof env.AI.run === "function") {
    try {
      const stream = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        messages,
        stream: true,
        max_tokens: 750,
      });

      return new Response(stream, {
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
        },
      });
    } catch (err) {
      console.error("Workers AI error:", err);
      return new Response(
        JSON.stringify({ error: "Inference temporarily unavailable", details: String(err) }),
        {
          status: 502,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        }
      );
    }
  }

  // Graceful fallback for local development or missing AI binding
  const fallbackText = "Geoffrey Kim is an AI & Data Systems Engineer and UC Berkeley graduate currently working full-time at Global Insight Advisors. He architects enterprise data infrastructure on Spark, including a ~1 TB PostgreSQL warehouse housing 4.46M+ SEC filings, 66M+ 13F records, and 37M+ graph edges. Cloudflare Workers AI binding is currently in local emulation mode.";
  
  const encoder = new TextEncoder();
  const mockStream = new ReadableStream({
    start(controller) {
      const lines = fallbackText.split(" ");
      let i = 0;
      const interval = setInterval(() => {
        if (i < lines.length) {
          const chunk = `data: ${JSON.stringify({ response: lines[i] + " " })}\n\n`;
          controller.enqueue(encoder.encode(chunk));
          i++;
        } else {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          clearInterval(interval);
          controller.close();
        }
      }, 35);
    },
  });

  return new Response(mockStream, {
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Route Edge AI Assistant API
    if (url.pathname === "/api/chat") {
      return handleApiChat(request, env);
    }

    // Static Asset Delivery
    const response = await env.ASSETS.fetch(request);
    const token = (env.WEB_ANALYTICS_TOKEN || "").replace(/^["']+|["']+$/g, "");
    if (!token) return response;

    const ct = response.headers.get("content-type") || "";
    if (!ct.includes("text/html")) return response;

    const beacon = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${token}"}'></script>`;
    return new HTMLRewriter()
      .on("body", {
        element(el) {
          el.append(beacon, { html: true });
        },
      })
      .transform(response);
  },
};
