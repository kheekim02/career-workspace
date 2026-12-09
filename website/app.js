/* ============================================================
   Kunhee (Geoffrey) Kim — portfolio
   2D knowledge graph: filters, clustering, particles, degree sizing
   ============================================================ */

/* ---------- 1. Graph data model ---------- */
const COLORS = {
  person:  "#c9a227",   /* muted gold */
  org:     "#6889d4",   /* muted periwinkle */
  project: "#45b5a8",   /* muted teal */
  skill:   "#9a72c4",   /* muted violet */
};

const DEG = Math.PI / 180;
/* Deterministic home positions (hub + compass sectors). Angles in radians, 0 = east. */
const HOME_SEEDS = {
  me:        { r: 0,   a: 0 },
  gia:       { r: 96,  a: 214 * DEG },
  frontsignal: { r: 150, a: 326 * DEG },
  ucdavis:   { r: 150, a: 250 * DEG },
  berkeley:  { r: 96,  a: 290 * DEG },
  alpha:     { r: 148, a: 12 * DEG },
  cleantech: { r: 152, a: 48 * DEG },
  pathwise:  { r: 146, a: 82 * DEG },
  fnf:       { r: 140, a: 118 * DEG },
  football:  { r: 134, a: 152 * DEG },
  harmony:   { r: 128, a: 186 * DEG },
};
const SKILL_HOME = { r: 210, a0: 200 * DEG, a1: 340 * DEG };
/* Lift the default cluster — projects sit on the lower arc so the bbox sits below center. */
const HOME_OFFSET_Y = -42;

const NODES = [
  { id: "me", group: "person", label: "Geoffrey Kim",
    desc: "UC Berkeley Data Science graduate building data and AI systems. Product Development and AI at FrontSignal; previously Financial Data Analyst at Global Insight Advisors.",
    desc_ko: "데이터와 AI 시스템을 만드는 UC 버클리 데이터 사이언스 졸업생. FrontSignal 제품 개발 및 AI 담당, 이전 Global Insight Advisors 재무 데이터 분석가.",
    meta: ["Python", "SQL", "AWS", "Neo4j"] },
  { id: "gia", group: "org", label: "Global Insight Advisors",
    desc: "Financial Data Analyst (Jan–Nov 2026). Built a point-in-time industry taxonomy from 650k+ SEC filings, ran a causal study on 585 matched pairs, and expanded the MarketLattice LLM agent.",
    desc_ko: "재무 데이터 분석가 (2026년 1월–11월). 65만+ SEC 공시로 시점 기준 산업 분류를 구축하고, 585개 매칭 쌍으로 인과 분석을 수행했으며, MarketLattice LLM 에이전트를 확장했습니다.",
    meta: ["Jan – Nov 2026", "Financial Data", "Causal Inference"] },
  { id: "frontsignal", group: "org", label: "FrontSignal",
    desc: "Product Development and AI (Nov 2026–Present). AI due-diligence platform for early-stage investors, spun out of Global Insight Advisors. Owns AWS Cognito sign-in and per-company data isolation, designed usage-based Stripe billing, and benchmarked PDF extraction.",
    desc_ko: "제품 개발 및 AI (2026년 11월–현재). Global Insight Advisors에서 분사한 초기 투자자용 AI 실사 플랫폼. AWS Cognito 로그인과 회사별 데이터 격리, 사용량 기반 Stripe 결제, PDF 추출 벤치마크를 담당합니다.",
    meta: ["Nov 2026 – Present", "AWS", "OpenTofu", "Stripe"] },
  { id: "ucdavis", group: "org", label: "UC Davis CS",
    desc: "Research collaboration with Prof. Vladimir Filkov on an AI system that scores early-stage startup success likelihood from engineered features on Cleantech Open accelerator data.",
    desc_ko: "Vladimir Filkov 교수와 Cleantech Open 액셀러레이터 데이터의 엔지니어링된 특성으로 초기 스타트업 성공 가능성을 점수화하는 AI 시스템 연구 협업.",
    meta: ["Prof. Vladimir Filkov", "Startup scoring", "Feature engineering"] },
  { id: "berkeley", group: "org", label: "UC Berkeley",
    desc: "B.A. Data Science Graduate (3-year track). GPA 3.81. Changemaker & Entrepreneurship & Technology (SCET) certificates.",
    desc_ko: "데이터 사이언스 학사 졸업 (3년 트랙). GPA 3.81. Changemaker 및 기업가정신·기술(SCET) 수료증 취득.",
    meta: ["B.A. Data Science", "GPA 3.81", "Graduated"] },
  { id: "alpha", group: "project", label: "MarketLattice",
    desc: "LLM agent that answers cause-and-effect questions about companies from SEC data. Neo4j graph of 4.49M insider trades and 3.02M corporate events with nightly refresh, plus an exact-quote tool over a 78 GB filing archive.",
    desc_ko: "SEC 데이터로 기업에 관한 인과 질문에 답하는 LLM 에이전트. 내부자 거래 449만 건과 기업 이벤트 302만 건의 Neo4j 그래프(매일 갱신), 78 GB 공시 아카이브의 정확한 인용 도구.",
    meta: ["Neo4j", "LLM", "4.49M Trades", "Point-in-Time"] },
  { id: "cleantech", group: "project", label: "CleanTech Judging",
    desc: "Judging platform for CleanTech Open 2025, hosted on Vercel and Supabase PostgreSQL: side-by-side PDF review, judge login and assignment, live score saving and CSV export for a 92-startup cohort on a 282-question rubric.",
    desc_ko: "CleanTech Open 2025 심사 플랫폼 (Vercel, Supabase PostgreSQL): PDF 나란히 보기, 심사위원 로그인과 배정, 실시간 점수 저장, CSV 내보내기. 92개 스타트업, 282개 문항 평가.",
    meta: ["Vercel", "Supabase", "92 Startups"], link: "https://www.cleantechopen.org/" },
  { id: "pathwise", group: "project", label: "PathWise",
    desc: "iOS running app (Spring 2026) that routes loops to a target elevation, with a backend that scores city crime and traffic data every 30 minutes. Routes in under 2 seconds. Presented at a Berkeley startup pitch competition.",
    desc_ko: "목표 고도에 맞춰 러닝 루프를 만드는 iOS 앱 (2026년 봄). 백엔드가 30분마다 도시 범죄·교통 데이터를 점수화합니다. 2초 미만 경로 생성. 버클리 스타트업 피치 대회에서 발표.",
    meta: ["Swift", "FastAPI", "PostGIS", "GraphHopper"], link: "https://github.com/kheekim02" },
  { id: "fnf", group: "project", label: "FamiliesNotFees",
    desc: "Student researcher with Prof. Jill Berrick (Aug 2024 – May 2026). Developed the project's WordPress website and maintained Tableau maps of national child-welfare data used by state policymakers and advocates; 4,000+ views.",
    desc_ko: "Jill Berrick 교수 연구팀 학생 연구원 (2024년 8월–2026년 5월). 프로젝트 WordPress 웹사이트를 개발하고, 주 정책 입안자와 옹호자가 사용하는 전국 아동 복지 데이터 Tableau 지도를 관리했습니다. 조회수 4,000+.",
    meta: ["Aug 2024 – May 2026", "WordPress", "Tableau", "Policy"] },
  { id: "football", group: "project", label: "Football Analysis",
    desc: "AI/ML football analytics platform that extracts real-time performance data from video. Computer-vision pipelines for player detection, multi-object tracking, and camera perspective transformation for spatial-temporal modeling.",
    desc_ko: "영상에서 실시간 경기 데이터를 추출하는 AI/ML 축구 분석 플랫폼. 선수 감지, 다중 객체 추적, 카메라 원근 변환을 위한 컴퓨터 비전 파이프라인으로 시공간 모델링 수행.",
    meta: ["YOLO", "OpenCV", "Tracking"] },
  { id: "harmony", group: "project", label: "HarmonyAI",
    desc: "100% offline macOS app that auto-generates musically-correct vocal harmonies. Detects key & pitch contour, computes diatonic shifts (3rds/5ths/octaves) via PSOLA, with a real-time waveform/mixing GUI.",
    desc_ko: "음악적으로 정확한 보컬 화음을 자동 생성하는 100% 오프라인 macOS 앱. 키와 피치 컨투어를 감지하고 PSOLA로 다이어토닉 시프트(3도/5도/옥타브)를 계산하며, 실시간 파형/믹싱 GUI 제공.",
    meta: ["librosa", "PSOLA", "PySide6"] },
  { id: "python",   group: "skill", label: "Python",     desc: "Primary language: Pandas, Polars, FastAPI, concurrent pipelines.", desc_ko: "주력 언어: Pandas, Polars, FastAPI, 동시성 파이프라인.", meta: ["Pandas","Polars","FastAPI"] },
  { id: "sql",      group: "skill", label: "SQL",        desc: "Advanced SQL, schema design, query-planner diagnostics, performance tuning.", desc_ko: "고급 SQL, 스키마 설계, 쿼리 플래너 진단, 성능 튜닝.", meta: ["Schema design","Tuning"] },
  { id: "postgres", group: "skill", label: "PostgreSQL", desc: "Research data in PostgreSQL for SEC filings and insider trades; Supabase PostgreSQL for the CleanTech Open judging platform.", desc_ko: "SEC 공시와 내부자 거래 연구 데이터, CleanTech Open 심사 플랫폼의 Supabase PostgreSQL.", meta: ["Research data","Supabase"] },
  { id: "neo4j",    group: "skill", label: "Neo4j",      desc: "MarketLattice graph of 4.49M insider trades and 3.02M corporate events, refreshed nightly.", desc_ko: "내부자 거래 449만 건과 기업 이벤트 302만 건의 MarketLattice 그래프 (매일 갱신).", meta: ["Knowledge graph","Cypher"] },
  { id: "spark",    group: "skill", label: "Spark",      desc: "Spark pipelines for SEC filings and insider-trade research data.", desc_ko: "SEC 공시와 내부자 거래 연구 데이터를 위한 Spark 파이프라인.", meta: ["PySpark"] },
  { id: "ml",       group: "skill", label: "AI / Causal", desc: "LLM agents and document pipelines (Docling, Ollama), RAG, and causal inference with propensity-score matching and difference-in-differences.", desc_ko: "LLM 에이전트와 문서 파이프라인(Docling, Ollama), RAG, 성향점수 매칭과 이중차분법을 활용한 인과 추론.", meta: ["LLM","RAG","PSM / DiD"] },
  { id: "infra",    group: "skill", label: "Cloud / Infra", desc: "AWS (Cognito, IAM, Lambda, DynamoDB, S3), OpenTofu / Terraform, GitHub Actions CI/CD, Docker.", desc_ko: "AWS (Cognito, IAM, Lambda, DynamoDB, S3), OpenTofu / Terraform, GitHub Actions CI/CD, Docker.", meta: ["AWS","OpenTofu","CI/CD"] },
  { id: "swift",    group: "skill", label: "Swift / iOS", desc: "SwiftUI, MapKit, ActivityKit, AVFoundation native development.", desc_ko: "SwiftUI, MapKit, ActivityKit, AVFoundation 네이티브 개발.", meta: ["SwiftUI","MapKit"] },
  { id: "tableau",  group: "skill", label: "Tableau",    desc: "Interactive dashboards for research & decision support.", desc_ko: "리서치 및 의사결정 지원을 위한 인터랙티브 대시보드.", meta: ["Dashboards"] },
  { id: "cv",       group: "skill", label: "Computer Vision", desc: "Real-time video analysis: YOLO detection, multi-object tracking, perspective transforms with OpenCV.", desc_ko: "실시간 영상 분석: YOLO 감지, 다중 객체 추적, OpenCV 기반 원근 변환.", meta: ["YOLO","OpenCV","Tracking"] },
  { id: "dsp",      group: "skill", label: "Audio DSP",   desc: "Digital signal processing: pitch detection (pYIN), key estimation, and PSOLA harmony synthesis.", desc_ko: "디지털 신호 처리: 피치 감지(pYIN), 키 추정, PSOLA 화음 합성.", meta: ["librosa","PSOLA","pYIN"] },
];

const LINK_DEFS = [
  ["me","gia","worked at"], ["me","frontsignal","works at"], ["gia","frontsignal","spun out"], ["me","berkeley","studied at"], ["me","ucdavis","collaborated"],
  ["me","alpha","built"], ["me","pathwise","built"], ["me","fnf","researched"],
  ["me","football","built"], ["me","harmony","built"], ["me","cleantech","built"],
  ["gia","alpha","powers"], ["gia","cleantech","powers"], ["frontsignal","infra","uses"], ["frontsignal","ml","uses"],
  ["ucdavis","cleantech","collaborated on"],
  ["berkeley","fnf","hosts"], ["berkeley","pathwise","incubated"],
  ["alpha","python","uses"], ["alpha","postgres","uses"], ["alpha","neo4j","uses"],
  ["alpha","ml","uses"], ["alpha","spark","uses"], ["alpha","infra","uses"],
  ["cleantech","python","uses"], ["cleantech","ml","uses"], ["cleantech","sql","uses"],
  ["pathwise","swift","uses"], ["pathwise","python","uses"], ["pathwise","postgres","uses"], ["pathwise","infra","uses"],
  ["fnf","tableau","uses"],
  ["football","python","uses"], ["football","ml","uses"], ["football","cv","uses"],
  ["harmony","python","uses"], ["harmony","dsp","uses"],
  ["me","python","skills"], ["me","sql","skills"],
];

/* Per-node glyph drawn inside the sphere (Rec 2) */
const NODE_GLYPHS = {
  me: "◎", gia: "⌂", frontsignal: "⌂", berkeley: "▣", ucdavis: "▣",
  alpha: "◈", cleantech: "◈", pathwise: "◉", fnf: "◆", football: "◐", harmony: "◑",
  python: "Py", sql: "SQL", postgres: "PG", neo4j: "N4",
  spark: "Sp", ml: "ML", infra: "Dev", swift: "Sw", tableau: "Tb",
  cv: "CV", dsp: "DSP",
};
const GROUP_GLYPHS = { person: "◎", org: "◇", project: "◈", skill: "◆" };

/* ---------- 2. Degree + state ---------- */
const DEGREE = {};
NODES.forEach(n => { DEGREE[n.id] = 0; });
LINK_DEFS.forEach(([s, t]) => { DEGREE[s]++; DEGREE[t]++; });

// Meaningful sizing: clear tier by role, refined by how connected the node is.
//   me (hub) > projects & orgs (anchors) > skills (leaves)
function nodeSize(node) {
  const d = DEGREE[node.id] || 1;
  if (node.id === "me") return 40;
  if (node.group === "project") return 22 + d * 1.4;
  if (node.group === "org") return 18 + d * 1.2;
  return 11 + d * 1.2; // skills
}

// Single persistent dataset — nodes keep their positions across filtering.
const graphData = {
  nodes: NODES.map((n, i) => ({ ...n, val: nodeSize(n), degree: DEGREE[n.id], __ei: i })),
  links: LINK_DEFS.map(([source, target, rel]) => ({ source, target, rel })),
};

const canvasEl = document.getElementById("graph-canvas");
const viewportEl = document.getElementById("graph-viewport");
const bgCanvas = document.getElementById("graph-bg");
let Graph = null;
let hoverNode = null;
let highlightNodes = new Set();
let highlightLinks = new Set();
let activeGroups = new Set(["person", "org", "project"]);
let baseZoom = 1;
let focusNode = null;

/* Progressive disclosure: skills stay hidden until the visitor hovers/clicks a
   node they belong to (keeps the default view uncluttered). The legend "Skills
   & Tech" toggle pins them all on. */
let revealedSkills = new Set();
function skillsPinned() { return activeGroups.has("skill"); }
function byId(id) { return graphData.nodes.find(n => n.id === id); }
function updateRevealedSkills() {
  revealedSkills.clear();
  if (!skillsPinned()) {
    const src = hoverNode || focusNode;
    if (src) {
      neighbors(src).ns.forEach(id => {
        const n = byId(id);
        if (n && n.group === "skill") revealedSkills.add(id);
      });
    }
  }
  startRevealLoop();
}

/* ---- Shared render state ---- */
let useFullRenderer = !/[?&]renderer=safe/.test(location.search);

/* ---------- 3. Visibility-based filtering helpers ---------- */
function isNodeVisible(node) {
  if (activeGroups.has(node.group)) return true;
  if (node.group === "skill") {
    // Visible while targeted OR still fading out (alpha not yet zero).
    return revealedSkills.has(node.id) || (skillReveal.get(node.id) ?? 0) > 0.01;
  }
  return false;
}
function isLinkVisible(link) {
  const s = typeof link.source === "object" ? link.source : graphData.nodes.find(n => n.id === link.source);
  const t = typeof link.target === "object" ? link.target : graphData.nodes.find(n => n.id === link.target);
  return s && t && isNodeVisible(s) && isNodeVisible(t);
}

function neighbors(node) {
  const ns = new Set([node.id]);
  const ls = new Set();
  graphData.links.forEach(l => {
    const s = l.source.id || l.source;
    const t = l.target.id || l.target;
    if (s === node.id) { ns.add(t); ls.add(l); }
    if (t === node.id) { ns.add(s); ls.add(l); }
  });
  return { ns, ls };
}

function particleCount(link) {
  if (!isLinkVisible(link)) return 0;
  return highlightLinks.has(link) ? 4 : 0;
}

/* ---- Color helpers ---- */
function hexRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}
function lightenHex(hex, amt) {
  const [r, g, b] = hexRgb(hex);
  const f = v => Math.round(v + (255 - v) * amt);
  return `${f(r)},${f(g)},${f(b)}`;
}
function darkenHex(hex, amt) {
  const [r, g, b] = hexRgb(hex);
  const f = v => Math.round(v * (1 - amt));
  return `${f(r)},${f(g)},${f(b)}`;
}

/* ---- Matte grain pattern (built once) ---- */
let grainPattern = null;
function getGrainPattern(ctx) {
  if (grainPattern) return grainPattern;
  const c = document.createElement("canvas");
  c.width = c.height = 72;
  const g = c.getContext("2d");
  const img = g.createImageData(72, 72);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 90 + Math.random() * 110;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainPattern = ctx.createPattern(c, "repeat");
  return grainPattern;
}

/* ---- Entrance timeline (staggered pop-in on first load) ---- */
let entranceStart = 0;
const ENTER_DUR = 520;     // ms per node
const ENTER_STAGGER = 55;  // ms between nodes
function entranceFactor(node) {
  if (!entranceStart) return { o: 1, s: 1, dy: 0 };
  const t = performance.now() - entranceStart - (node.__ei || 0) * ENTER_STAGGER;
  if (t >= ENTER_DUR) return { o: 1, s: 1, dy: 0 };
  if (t <= 0) return { o: 0, s: 0.7, dy: 10 };
  const e = easeOutCubic(t / ENTER_DUR);
  return { o: e, s: 0.7 + 0.3 * e, dy: 10 * (1 - e) };
}

/* ---- Reveal animation: skills fade + scale in/out smoothly ---- */
const skillReveal = new Map();   // id -> linear progress 0..1
let revealRaf = null;
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function revealAlpha(node) {
  if (node.group !== "skill") return 1;
  return easeOutCubic(skillReveal.get(node.id) ?? 0);
}
function revealTarget(id) {
  return (skillsPinned() || revealedSkills.has(id)) ? 1 : 0;
}
function startRevealLoop() {
  if (!revealRaf) revealRaf = requestAnimationFrame(tickReveal);
}
function tickReveal() {
  revealRaf = null;
  let animating = false;
  let visibilityChanged = false;
  graphData.nodes.forEach(n => {
    if (n.group !== "skill") return;
    const tgt = revealTarget(n.id);
    let cur = skillReveal.get(n.id) ?? 0;
    const before = cur > 0.01;
    const step = 0.11;
    if (cur < tgt) cur = Math.min(tgt, cur + step);
    else if (cur > tgt) cur = Math.max(tgt, cur - step);
    skillReveal.set(n.id, cur);
    if (Math.abs(cur - tgt) > 0.001) animating = true;
    if ((cur > 0.01) !== before) visibilityChanged = true;
  });
  // When a node crosses the visibility threshold, refresh the accessor so
  // force-graph starts/stops rendering it (and its links).
  if (visibilityChanged) applyVisibility();
  if (animating) revealRaf = requestAnimationFrame(tickReveal);
}
/* ---- Visual state: calm at rest, rich on hover / focus ---- */
function getNodeVisualState(node) {
  const inSubgraph = highlightNodes.size === 0 || highlightNodes.has(node.id);
  const interacting = highlightNodes.size > 0 || focusNode != null;
  const dim = highlightNodes.size > 0 && !highlightNodes.has(node.id);
  const isFocusCenter = focusNode && focusNode.id === node.id;
  const isHub = node.id === "me";
  const isHovered = hoverNode && hoverNode.id === node.id;
  const ra = revealAlpha(node);   // 1 for non-skills; 0..1 fade for skills

  return {
    opacity: (dim ? (interacting ? 0.18 : 1) : 1) * ra,
    scale: (dim && interacting ? 0.9 : 1) * (node.group === "skill" ? 0.62 + 0.38 * ra : 1),
    showGlow: isHub || isFocusCenter || isHovered,
    glowAlpha: isFocusCenter ? 0.16 : isHovered ? 0.12 : isHub ? 0.05 : 0,
    showRing: isFocusCenter,
    showGlyph: interacting && inSubgraph,
    // Structural nodes always labeled; skill labels appear only on interaction.
    showLabel: node.group === "skill" ? (interacting && inSubgraph) : true,
    labelBright: !interacting || inSubgraph,
    color: COLORS[node.group] || "#888",
  };
}

function setFocusVignette(on) {
  if (viewportEl) viewportEl.classList.toggle("is-focused", !!on);
}

/* ---- Node radius (shared) ---- */
function nodeRadius(node) {
  return Math.sqrt(Math.max(node.val, 1)) * 4;
}

/* Label with a subtle dark backing plate — placement follows compass sector */
function labelPlacement(node) {
  if (node.id === "me") {
    return { textAlign: "center", textBaseline: "top" };
  }
  const a = node.__homeAngle ?? Math.atan2(node.y, node.x);
  const c = Math.cos(a);
  const s = Math.sin(a);
  if (s < -0.45) return { textAlign: "center", textBaseline: "bottom" };
  if (c > 0.45) return { textAlign: "left", textBaseline: "middle" };
  if (s > 0.45) return { textAlign: "center", textBaseline: "top" };
  return { textAlign: "right", textBaseline: "middle" };
}

function drawLabelPlain(node, ctx, scale, r, vs) {
  if (!Number.isFinite(node.x) || !Number.isFinite(node.y)) return;
  scale = safeScale(scale);
  const isHub = node.id === "me";
  const fontSize = Math.max((isHub ? 11 : 9.5) / scale, 3.4);
  const pl = labelPlacement(node);
  ctx.font = `${isHub ? 700 : 500} ${fontSize}px Inter, Arial, sans-serif`;
  ctx.textAlign = pl.textAlign;
  ctx.textBaseline = pl.textBaseline;

  const text = node.label;
  const tw = ctx.measureText(text).width;
  const padX = 4 / scale;
  const padY = 2 / scale;
  const op = vs.opacity;
  const g = 4 / scale;

  let tx, ty;
  if (pl.textBaseline === "top") {
    tx = node.x; ty = node.y + r + g;
  } else if (pl.textBaseline === "bottom") {
    tx = node.x; ty = node.y - r - g;
  } else if (pl.textAlign === "left") {
    tx = node.x + r + g; ty = node.y;
  } else {
    tx = node.x - r - g; ty = node.y;
  }

  let bx, by, bw, bh;
  if (pl.textBaseline === "top") {
    bx = tx - tw / 2 - padX; by = ty - padY; bw = tw + padX * 2; bh = fontSize + padY * 2;
  } else if (pl.textBaseline === "bottom") {
    bx = tx - tw / 2 - padX; by = ty - fontSize - padY; bw = tw + padX * 2; bh = fontSize + padY * 2;
  } else if (pl.textAlign === "left") {
    bx = tx - padX; by = ty - fontSize / 2 - padY; bw = tw + padX * 2; bh = fontSize + padY * 2;
  } else {
    bx = tx - tw - padX; by = ty - fontSize / 2 - padY; bw = tw + padX * 2; bh = fontSize + padY * 2;
  }

  ctx.fillStyle = `rgba(8,12,18,${(vs.labelBright ? 0.72 : 0.45) * op})`;
  roundRect(ctx, bx, by, bw, bh, 3 / scale);
  ctx.fill();

  ctx.fillStyle = vs.labelBright
    ? `rgba(236,242,248,${0.96 * op})`
    : `rgba(170,182,198,${0.7 * op})`;
  ctx.fillText(text, tx, ty);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const LINK_CURVE = 0.06;

/* Full renderer paints the node itself (transparent base). Safe mode keeps a
   reliable solid built-in circle. */
function nodeColor(node) {
  const vs = getNodeVisualState(node);
  if (useFullRenderer) return "rgba(0,0,0,0)";
  const [r, g, b] = hexRgb(vs.color);
  return `rgba(${r},${g},${b},${vs.opacity})`;
}

function safeScale(scale) {
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}

function drawNodeDecor(node, ctx, scale) {
  scale = safeScale(scale);
  if (!Number.isFinite(node.x) || !Number.isFinite(node.y)) return;

  const vs = getNodeVisualState(node);

  // Hover lift: ease a per-node progress toward 1 while hovered.
  const hovTarget = (hoverNode && hoverNode.id === node.id) ? 1 : 0;
  node.__hp = (node.__hp ?? 0) + (hovTarget - (node.__hp ?? 0)) * 0.25;
  if (node.__hp < 0.001) node.__hp = 0;
  const hp = node.__hp;
  const lift = 1 + 0.2 * hp;

  // Staggered entrance on first load.
  const ent = entranceFactor(node);

  const op = vs.opacity * ent.o;
  if (op <= 0.001) return;
  const x = node.x;
  const y = node.y + ent.dy;
  const R = Math.max(nodeRadius(node) * vs.scale * lift * ent.s, 2);
  const [cr, cg, cb] = hexRgb(vs.color);

  ctx.save();

  if (!useFullRenderer) {
    // Safe mode: built-in circle is the node; just add label.
    if (vs.showLabel) drawLabelPlain(node, ctx, scale, R, vs);
    ctx.restore();
    return;
  }

  ctx.globalAlpha = op;

  // Color halo behind the node: faint ambient separation at rest, strong on
  // hover (replaces a black shadow, which is invisible on the dark canvas).
  ctx.globalCompositeOperation = "destination-over";
  const haloA = Math.max(0.06, vs.glowAlpha, 0.4 * hp);
  const haloR = R * (1.5 + 0.7 * hp);
  const halo = ctx.createRadialGradient(x, y, R * 0.7, x, y, haloR);
  halo.addColorStop(0, `rgba(${cr},${cg},${cb},${haloA})`);
  halo.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
  ctx.beginPath(); ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fillStyle = halo; ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  // Vibrant gradient fill: bright top → vivid base, only a touch deeper below.
  const grad = ctx.createLinearGradient(x, y - R, x, y + R);
  grad.addColorStop(0, `rgb(${lightenHex(vs.color, 0.55)})`);
  grad.addColorStop(0.4, `rgb(${lightenHex(vs.color, 0.12)})`);
  grad.addColorStop(1, `rgb(${darkenHex(vs.color, 0.1)})`);
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = grad; ctx.fill();

  // Glossy top highlight for a clean, bright sheen.
  const sy = y - R * 0.36;
  const sheen = ctx.createRadialGradient(x, sy, R * 0.05, x, sy, R * 1.0);
  sheen.addColorStop(0, `rgba(255,255,255,${(0.34 + 0.18 * hp) * op})`);
  sheen.addColorStop(0.5, "rgba(255,255,255,0)");
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = sheen; ctx.fill();

  // Crisp rim — brightens toward white on hover for an obvious response.
  const rimL = 0.5 + 0.4 * hp;
  ctx.beginPath(); ctx.arc(x, y, Math.max(R - 0.6 / scale, 1), 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${lightenHex(vs.color, rimL)},${(0.7 + 0.3 * hp) * op})`;
  ctx.lineWidth = (1.4 + 1.2 * hp) / scale;
  ctx.stroke();

  // Selection ring — focused node only.
  if (vs.showRing) {
    ctx.beginPath();
    ctx.arc(x, y, R + 4 / scale, 0, Math.PI * 2);
    ctx.strokeStyle = vs.color;
    ctx.lineWidth = 1.5 / scale;
    ctx.stroke();
  }

  // Glyph — visible in active subgraph only.
  if (vs.showGlyph) {
    const glyph = NODE_GLYPHS[node.id] || GROUP_GLYPHS[node.group] || "";
    if (glyph) {
      const gSize = Math.max(R * (glyph.length > 2 ? 0.36 : 0.48), 4 / scale);
      ctx.font = `600 ${gSize}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(10,14,20,0.82)";
      ctx.fillText(glyph, x, y);
    }
  }

  if (vs.showLabel) drawLabelPlain(node, ctx, scale, R, vs);

  ctx.restore();
}

function linkColorTransparent() { return "rgba(0,0,0,0)"; }

function drawLinkDecor(link, ctx, scale) {
  scale = safeScale(scale);
  if (!isLinkVisible(link)) return;
  const s = link.source, t = link.target;
  if (!Number.isFinite(s.x) || !Number.isFinite(s.y) ||
      !Number.isFinite(t.x) || !Number.isFinite(t.y)) return;

  const highlighted = highlightLinks.has(link);
  const interacting = highlightNodes.size > 0 || focusNode != null;
  // Fade links in/out with the reveal of any skill endpoint.
  const la = Math.min(revealAlpha(s), revealAlpha(t));
  if (la <= 0.01) return;
  const mx = (s.x + t.x) / 2, my = (s.y + t.y) / 2;
  const dx = t.x - s.x, dy = t.y - s.y;
  const cpx = mx + dy * LINK_CURVE;
  const cpy = my - dx * LINK_CURVE;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.quadraticCurveTo(cpx, cpy, t.x, t.y);
  if (highlighted) {
    ctx.strokeStyle = `rgba(110,240,220,${0.9 * la})`;
    ctx.lineWidth = 2.2 / scale;
  } else {
    ctx.strokeStyle = interacting
      ? `rgba(140,155,180,${0.16 * la})`
      : `rgba(150,165,190,${0.55 * la})`;
    ctx.lineWidth = 1.4 / scale;
  }
  ctx.stroke();

  if (highlighted && link.rel) {
    const lx = 0.25 * s.x + 0.5 * cpx + 0.25 * t.x;
    const ly = 0.25 * s.y + 0.5 * cpy + 0.25 * t.y;
    const fs = Math.max(8 / scale, 3.2);
    ctx.font = `500 ${fs}px "JetBrains Mono", ui-monospace, monospace`;
    const tw = ctx.measureText(link.rel).width;
    const pad = 3 / scale;
    ctx.fillStyle = "rgba(8,12,18,0.82)";
    roundRect(ctx, lx - tw / 2 - pad, ly - fs / 2 - pad, tw + pad * 2, fs + pad * 2, 3 / scale);
    ctx.fill();
    ctx.fillStyle = "rgba(120,245,225,0.95)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(link.rel, lx, ly);
  }
  ctx.restore();
}

function applyRendererMode() {
  if (!Graph) return;
  // Nodes: reliable built-in circle base + decoration on top ("after").
  Graph.nodeColor(nodeColor)
    .nodeCanvasObject(drawNodeDecor)
    .nodeCanvasObjectMode(() => "after");
  // Links: built-in curvature for particle alignment; we paint the visuals.
  Graph.linkCurvature(LINK_CURVE)
    .linkColor(linkColorTransparent)
    .linkWidth(() => 0)
    .linkCanvasObject(drawLinkDecor)
    .linkCanvasObjectMode(() => "after");
}

/* ---------- 4. Deterministic home layout + focus springs ---------- */
function canvasAspect() {
  const w = canvasEl?.clientWidth || 800;
  const h = canvasEl?.clientHeight || 600;
  return Math.max(1, Math.min(1.85, w / Math.max(h, 1)));
}

function polarToXY(cx, cy, radius, angleRad, aspect) {
  return {
    x: cx + Math.cos(angleRad) * radius * aspect,
    y: cy + Math.sin(angleRad) * radius,
  };
}

function placeOnArc(list, cx, cy, radius, startAngle, endAngle, aspect, targetMap) {
  const n = list.length;
  if (!n) return;
  list.forEach((node, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const a = startAngle + t * (endAngle - startAngle);
    targetMap.set(node.id, polarToXY(cx, cy, radius, a, aspect));
    node.__homeAngle = a;
  });
}

function computeHomeLayout(cx = 0, cy = 0, aspect = null) {
  aspect = aspect ?? canvasAspect();
  const layout = new Map();
  const me = byId("me");
  if (me) {
    layout.set("me", { x: cx, y: cy });
    me.__homeAngle = 0;
  }

  graphData.nodes.forEach(n => {
    if (n.id === "me") return;
    const seed = HOME_SEEDS[n.id];
    if (seed) {
      layout.set(n.id, polarToXY(cx, cy, seed.r, seed.a, aspect));
      n.__homeAngle = seed.a;
    }
  });

  const skills = graphData.nodes
    .filter(n => n.group === "skill")
    .sort((a, b) => a.label.localeCompare(b.label));
  placeOnArc(skills, cx, cy, SKILL_HOME.r, SKILL_HOME.a0, SKILL_HOME.a1, aspect, layout);

  return layout;
}

function installHomeLayout() {
  if (!Graph) return;
  const c = Graph.centerAt();
  const layout = computeHomeLayout(c.x, c.y + HOME_OFFSET_Y, canvasAspect());
  layout.forEach((p, id) => {
    const n = byId(id);
    if (!n) return;
    n.x = p.x;
    n.y = p.y;
    if (!focusNode) {
      n.fx = p.x;
      n.fy = p.y;
      n.__vx = 0;
      n.__vy = 0;
      n.__pinned = true;
    }
    homePos.set(id, { x: p.x, y: p.y });
  });
}

/* Click-to-center: spring animation to radial targets around the focused node. */
const SPRING_K = 0.045;
const SPRING_D = 0.80;
const RING_INNER = 78;
const RING_OUTER = 158;
const homePos = new Map();
let layoutTargets = null;
let layoutRaf = null;

function captureHome() {
  if (homePos.size === 0) installHomeLayout();
  else graphData.nodes.forEach(n => homePos.set(n.id, { x: n.x, y: n.y }));
}

function buildRadialTargets(focus) {
  const c = Graph.centerAt();
  const visible = graphData.nodes.filter(isNodeVisible);
  const nb = neighbors(focus).ns;
  const neigh = visible.filter(n => n.id !== focus.id && nb.has(n.id));
  const others = visible.filter(n => n.id !== focus.id && !nb.has(n.id));
  const t = new Map();
  t.set(focus.id, { x: c.x, y: c.y });
  const aspect = canvasAspect();
  neigh.forEach((n, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(neigh.length, 1);
    t.set(n.id, polarToXY(c.x, c.y, RING_INNER, a, aspect));
  });
  others.forEach((n, i) => {
    const a = -Math.PI / 2 + 0.35 + (i * 2 * Math.PI) / Math.max(others.length, 1);
    t.set(n.id, polarToXY(c.x, c.y, RING_OUTER, a, aspect));
  });
  return t;
}

let __focusFitTimer = null;
function focusOnNode(node) {
  if (!Graph) return;
  if (homePos.size === 0) captureHome();
  if (focusNode === node) { unfocus(); return; }
  focusNode = node;
  layoutTargets = buildRadialTargets(node);
  setFocusVignette(true);
  startLayoutLoop();
  // Once the spring layout has mostly settled, zoom so the focused cluster
  // fills the canvas (removes the large empty margins around a small cluster).
  clearTimeout(__focusFitTimer);
  __focusFitTimer = setTimeout(fitFocus, 480);
}

function fitFocus() {
  if (!Graph || !focusNode) return;
  const h = canvasEl.clientHeight || 600;
  const pad = Math.round(Math.max(40, Math.min(80, h * 0.11)));
  Graph.zoomToFit(620, pad, isNodeVisible);
}

function unfocus() {
  if (!Graph || !focusNode) return;
  focusNode = null;
  clearTimeout(__focusFitTimer);
  const t = new Map();
  homePos.forEach((p, id) => t.set(id, { x: p.x, y: p.y }));
  layoutTargets = t;
  setFocusVignette(highlightNodes.size > 0);
  startLayoutLoop();
  // Re-frame the whole graph once nodes have returned home.
  setTimeout(() => fitGraph(560), 480);
}

function startLayoutLoop() {
  if (!layoutRaf) layoutRaf = requestAnimationFrame(layoutTick);
}

function layoutTick() {
  layoutRaf = null;
  if (!Graph || !layoutTargets) return;
  let moving = false;
  graphData.nodes.forEach(n => {
    const tg = layoutTargets.get(n.id);
    if (!tg) return;
    n.__vx = ((n.__vx || 0) + (tg.x - n.x) * SPRING_K) * SPRING_D;
    n.__vy = ((n.__vy || 0) + (tg.y - n.y) * SPRING_K) * SPRING_D;
    n.x += n.__vx;
    n.y += n.__vy;
    // Keep the d3 pin in sync so the (permanently warm) engine holds positions.
    if (n.__pinned) { n.fx = n.x; n.fy = n.y; }
    if (Math.abs(tg.x - n.x) > 0.4 || Math.abs(tg.y - n.y) > 0.4 ||
        Math.abs(n.__vx) > 0.4 || Math.abs(n.__vy) > 0.4) moving = true;
  });
  if (moving) {
    layoutRaf = requestAnimationFrame(layoutTick);
  } else {
    layoutTargets.forEach((tg, id) => {
      const n = graphData.nodes.find(x => x.id === id);
      if (n) {
        n.x = tg.x; n.y = tg.y; n.__vx = 0; n.__vy = 0;
        if (n.__pinned) { n.fx = tg.x; n.fy = tg.y; }
      }
    });
    if (!focusNode) layoutTargets = null;  // released: free nodes for dragging
  }
}

/* ---------- 7. Init ---------- */
function initGraph() {
  Graph = ForceGraph()(canvasEl)
    .graphData(graphData)
    .backgroundColor("rgba(0,0,0,0)")
    .nodeRelSize(4)
    .nodeVal("val")
    .nodeLabel(() => "")
    .nodeVisibility(isNodeVisible)
    .linkVisibility(isLinkVisible)
    .warmupTicks(0)
    .cooldownTime(0)
    .linkDirectionalParticles(particleCount)
    .linkDirectionalParticleWidth(l => highlightLinks.has(l) ? 2 : 0)
    .linkDirectionalParticleSpeed(l => highlightLinks.has(l) ? 0.006 : 0)
    .linkDirectionalParticleColor(l => highlightLinks.has(l) ? "rgba(94,234,212,0.6)" : "rgba(0,0,0,0)")
    .onNodeHover(node => {
      highlightNodes.clear();
      highlightLinks.clear();
      if (node) {
        const { ns, ls } = neighbors(node);
        highlightNodes = ns;
        highlightLinks = ls;
        canvasEl.style.cursor = "pointer";
        hoverNode = node;
      } else {
        canvasEl.style.cursor = "grab";
        hoverNode = null;
      }
      updateRevealedSkills();
      applyVisibility();
      if (Graph) {
        Graph.nodeColor(nodeColor);
        Graph.linkDirectionalParticles(particleCount);
      }
    })
    .onNodeClick(node => {
      showPanel(node);
      updateRevealedSkills();
      applyVisibility();
      focusOnNode(node);
    })
    .onBackgroundClick(() => {
      resetPanel();
      unfocus();
      updateRevealedSkills();
      applyVisibility();
    });

  applyRendererMode();
  // autoPauseRedraw=true halts drawing once the engine cools.
  if (Graph.autoPauseRedraw) Graph.autoPauseRedraw(false);
  Graph.resumeAnimation();
  entranceStart = performance.now();

  Graph.d3Force("charge").strength(0);
  const linkForce = Graph.d3Force("link");
  linkForce.distance(l => {
    const sg = l.source.group || "";
    const tg = l.target.group || "";
    return (sg === "skill" || tg === "skill") ? 76 : 116;
  });
  linkForce.strength(0);

  sizeGraph();
  installHomeLayout();
  graphData.nodes.forEach(n => {
    if (Number.isFinite(n.x) && Number.isFinite(n.y)) {
      n.fx = n.x; n.fy = n.y; n.__pinned = true;
    }
  });
  if (Graph.cooldownTicks) Graph.cooldownTicks(Infinity);
  if (Graph.cooldownTime) Graph.cooldownTime(Infinity);
  if (Graph.d3ReheatSimulation) Graph.d3ReheatSimulation();

  [80, 300, 600].forEach(t =>
    setTimeout(() => { sizeGraph(); if (!focusNode) fitGraph(400); }, t)
  );
  setTimeout(() => {
    if (Graph && !focusNode) baseZoom = Graph.zoom();
  }, 650);
  if (/[?&]debug=1/.test(location.search)) {
    window.__G = Graph;
    window.__focusOnNode = focusOnNode;
    window.__unfocus = unfocus;
  }
  updateDebug();
}

/* Fit the whole graph (with breathing room scaled to the canvas height so
   node labels never clip) into the current canvas. Never fights an active
   focus/centering. */
function fitGraph(ms) {
  if (!Graph || focusNode) return;
  const h = canvasEl.clientHeight || canvasEl.offsetHeight || 600;
  const w = canvasEl.clientWidth || canvasEl.offsetWidth || 800;
  /* side labels run ~120px past their node, so pad by width as well as height */
  const pad = Math.round(Math.max(46, Math.min(130, h * 0.13, w * 0.17), Math.min(130, w * (w < 560 ? 0.26 : 0.15))));
  const dur = ms || 400;
  Graph.zoomToFit(dur, pad, isNodeVisible);
  const hub = byId("me");
  if (hub && Number.isFinite(hub.x) && Number.isFinite(hub.y)) {
    Graph.centerAt(hub.x, hub.y, dur);
  }
}

let __refitTimer = null;
function sizeGraph() {
  if (!Graph) return;
  const w = canvasEl.clientWidth || canvasEl.offsetWidth || 800;
  const h = canvasEl.clientHeight || canvasEl.offsetHeight || 600;
  Graph.width(w).height(h);
  if (!focusNode) {
    installHomeLayout();
    clearTimeout(__refitTimer);
    __refitTimer = setTimeout(() => fitGraph(400), 160);
  }
  updateDebug();
}
window.addEventListener("resize", sizeGraph);
if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(() => sizeGraph()).observe(canvasEl);
}

/* ---------- 7b. Visible diagnostic (add ?debug=1 to URL) ---------- */
function updateDebug() {
  if (!/[?&]debug=1/.test(location.search)) return;
  let box = document.getElementById("graph-debug");
  if (!box) {
    box = document.createElement("div");
    box.id = "graph-debug";
    box.style.cssText =
      "position:absolute;top:8px;left:8px;z-index:50;font:11px/1.5 monospace;" +
      "background:rgba(0,0,0,0.8);color:#5eead4;padding:8px 10px;border-radius:8px;" +
      "max-width:90%;white-space:pre;pointer-events:none;border:1px solid #5eead4";
    canvasEl.style.position = "relative";
    canvasEl.appendChild(box);
  }
  let n0 = null;
  try { const d = Graph && Graph.graphData(); n0 = d && d.nodes[0]; } catch (e) {}
  box.textContent = [
    "ForceGraph: " + (typeof window.ForceGraph),
    "canvas client: " + canvasEl.clientWidth + " x " + canvasEl.clientHeight,
    "DPR: " + window.devicePixelRatio,
    "nodes: " + (Graph ? Graph.graphData().nodes.length : "n/a"),
    "node0: " + (n0 ? (n0.id + " (" + Math.round(n0.x) + "," + Math.round(n0.y) + ")") : "n/a"),
    "zoom: " + (Graph && Graph.zoom ? Graph.zoom().toFixed(2) : "n/a"),
  ].join("\n");
}

/* ---------- 8. Legend filters (visibility-based) ---------- */
function applyVisibility() {
  if (!Graph) return;
  Graph.nodeVisibility(isNodeVisible);
  Graph.linkVisibility(isLinkVisible);
  Graph.linkDirectionalParticles(particleCount);
}

function refreshVisibility() {
  if (!Graph) return;
  updateRevealedSkills();
  applyVisibility();
  if (focusNode) {
    if (isNodeVisible(focusNode)) {
      layoutTargets = buildRadialTargets(focusNode);
      startLayoutLoop();
    } else {
      unfocus();
    }
  } else {
    setTimeout(() => fitGraph(400), 120);
  }
}

document.querySelectorAll(".legend-item").forEach(item => {
  const toggle = () => {
    const group = item.dataset.group;
    if (activeGroups.has(group)) {
      if (activeGroups.size === 1) return; // keep at least one
      activeGroups.delete(group);
      item.classList.remove("active");
    } else {
      activeGroups.add(group);
      item.classList.add("active");
    }
    refreshVisibility();
  };
  item.addEventListener("click", toggle);
  item.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
  });
});

/* Quick-filter preset dispatcher */
window.__applyGraphFilter = function (filterType) {
  if (filterType === "all") {
    unfocus();
    activeGroups = new Set(["person", "org", "project"]);
    document.querySelectorAll(".legend-item").forEach(item => {
      const g = item.dataset.group;
      if (activeGroups.has(g)) item.classList.add("active");
      else item.classList.remove("active");
    });
    refreshVisibility();
  } else if (filterType === "quant") {
    activeGroups = new Set(["person", "org", "project", "skill"]);
    document.querySelectorAll(".legend-item").forEach(item => item.classList.add("active"));
    refreshVisibility();
    const target = byId("alpha") || byId("gia");
    if (target) setTimeout(() => focusOnNode(target), 80);
  } else if (filterType === "ai") {
    activeGroups = new Set(["person", "org", "project", "skill"]);
    document.querySelectorAll(".legend-item").forEach(item => item.classList.add("active"));
    refreshVisibility();
    const target = byId("frontsignal") || byId("infra");
    if (target) setTimeout(() => focusOnNode(target), 80);
  } else if (filterType === "fullstack") {
    activeGroups = new Set(["person", "org", "project", "skill"]);
    document.querySelectorAll(".legend-item").forEach(item => item.classList.add("active"));
    refreshVisibility();
    const target = byId("pathwise") || byId("postgres");
    if (target) setTimeout(() => focusOnNode(target), 80);
  }
};

/* ---------- 9. Detail panel ---------- */
const panelDefault = document.querySelector(".panel-default");
const panelDetail = document.querySelector(".panel-detail");
const GROUP_LABELS = {
  person:  { en: "ME",           ko: "나" },
  org:     { en: "ORGANIZATION", ko: "소속" },
  project: { en: "PROJECT",      ko: "프로젝트" },
  skill:   { en: "SKILL / TECH", ko: "기술" },
};

function showPanel(node) {
  panelDefault.hidden = true;
  panelDetail.hidden = false;
  const tag = document.getElementById("panel-tag");
  tag.textContent = GROUP_LABELS[node.group][currentLang] || node.group;
  tag.style.color = COLORS[node.group];
  tag.style.background = COLORS[node.group] + "1a";
  document.getElementById("panel-title").textContent = node.label;
  document.getElementById("panel-desc").textContent =
    currentLang === "ko" && node.desc_ko ? node.desc_ko : node.desc;
  const meta = [...(node.meta || []), `${DEGREE[node.id]} connections`];
  document.getElementById("panel-meta").innerHTML =
    meta.map(m => `<span>${m}</span>`).join("");
  document.getElementById("panel-links").innerHTML =
    node.link ? `<a href="${node.link}" target="_blank" rel="noopener">↗ ${node.link.replace("https://","")}</a>` : "";
}
function resetPanel() {
  panelDetail.hidden = true;
  panelDefault.hidden = false;
}

document.getElementById("graph-reset").addEventListener("click", () => {
  resetPanel();
  highlightNodes.clear();
  highlightLinks.clear();
  setFocusVignette(false);
  unfocus();
  if (Graph) Graph.nodeColor(nodeColor);
});

/* ---------- 10. i18n ---------- */
const I18N = {
  nav_graph: ["Graph", "그래프"],
  nav_experience: ["Experience", "경력"],
  nav_projects: ["Work", "작업"],
  nav_about: ["About", "소개"],
  nav_contact: ["Contact", "연락처"],
  mh_left: ["Data Engineering · Quantitative Research", "데이터 엔지니어링 · 퀀트 리서치"],
  mh_right: ["San Francisco Bay Area", "샌프란시스코 베이 에어리어"],
  dl_vol: ["Vol. 01 — Portfolio", "Vol. 01 — 포트폴리오"],
  dl_school: ["UC Berkeley, Data Science '26", "UC 버클리, 데이터 사이언스 '26"],
  dl_bi: ["Bilingual · EN / 한국어", "이중 언어 · EN / 한국어"],
  hero_headline: [
    "The engineer who builds the <em>pipeline</em>, not just the product.",
    "제품이 아니라 그 <em>파이프라인</em>을 만드는 엔지니어."
  ],
  lede_first: ["I design and scale", "저는 설계하고 확장합니다 —"],
  lede_rest: [
    "production data pipelines, multi-terabyte data lakes and warehouses, and ML/NLP systems — from SEC filing graphs to real-time routing engines.",
    "프로덕션 데이터 파이프라인, 멀티 테라바이트 데이터 레이크·웨어하우스, ML/NLP 시스템을 — SEC 공시 그래프부터 실시간 라우팅 엔진까지."
  ],
  byline_role: ["Financial Data Analyst, Global Insight Advisors", "재무 데이터 분석가, Global Insight Advisors"],
  metric_label: ["Filings ingested", "수집한 공시"],
  metric_sub: ["33M records · 28K entities", "3,300만 레코드 · 28K 기업"],
  metric_live: ["Pipeline live", "파이프라인 가동 중"],
  fig_filings: ["Filings ingested", "수집한 공시"],
  fig_records: ["Records managed", "관리 레코드"],
  fig_llm: ["LLM throughput", "LLM 처리량"],
  fig_gpa: ["GPA · 3-yr degree", "GPA · 3년 졸업"],
  stamp_alpha: ["Live · Daily", "가동 중 · 매일"],
  stamp_pathwise: ["Shipped · iOS", "출시 · iOS"],
  hero_explore: ["Read the work", "작업 살펴보기"],
  hero_contact: ["Get in touch", "연락하기"],
  graph_title: ["Knowledge Graph", "지식 그래프"],
  graph_sub: [
    "My career as a graph — the way I build my systems. Click a node to pull it to the center and watch the graph reorganize. Hover to trace connections, and use the legend to filter by type.",
    "그래프로 표현한 제 커리어 — 제가 시스템을 만드는 방식 그대로. 노드를 클릭하면 중앙으로 끌려오며 그래프가 재배치됩니다. 호버해 연결을 추적하고, 범례로 유형을 필터링하세요."
  ],
  panel_eyebrow: ["THE GRAPH", "그래프 소개"],
  panel_intro: [
    "A live map of my career — how I connect to the organizations I've worked with, the projects I've built, and the tools I use. Larger nodes are more central; color marks the type. Hover to trace a connection, click to focus a node and reorganize the graph around it.",
    "제 커리어를 실시간으로 보여주는 지도 — 함께한 조직, 직접 만든 프로젝트, 사용하는 기술의 연결 관계입니다. 노드가 클수록 더 중심적이며, 색은 유형을 나타냅니다. 호버하면 연결을 추적하고, 클릭하면 해당 노드를 중심으로 그래프가 재배치됩니다."
  ],
  panel_readkey: ["Node size = how connected · Color = type · Hover a project to reveal its tools", "노드 크기 = 연결 정도 · 색 = 유형 · 프로젝트에 호버하면 사용 기술이 나타납니다"],
  panel_hint: ["◍ Click a node to inspect", "◍ 노드를 클릭해 살펴보세요"],
  legend_filter: ["Filter by type — click to toggle", "유형별 필터 — 클릭하여 전환"],
  legend_me: ["Me", "나"],
  legend_org: ["Organizations", "소속"],
  legend_project: ["Projects", "프로젝트"],
  legend_skill: ["Skills & Tech", "기술"],
  graph_reset: ["⟳ Reset view", "⟳ 보기 초기화"],
  graph_tip: ["Tip: scroll to zoom · drag to pan · click legend to filter", "팁: 스크롤 확대/축소 · 드래그 이동 · 범례 클릭 필터"],
  exp_title: ["Experience", "경력"],
  exp_role: ["Financial Data Analyst", "재무 데이터 분석가"],
  exp_b1: [
    "Saved the firm from deploying a losing trading strategy by exposing lookahead bias in a legacy sentiment model through rigorous out-of-sample backtesting.",
    "엄격한 표본 외 백테스팅으로 기존 감성 모델의 룩어헤드 편향을 밝혀내, 손실을 낼 트레이딩 전략의 배포를 막았습니다."
  ],
  exp_b2: [
    "Replaced a fragile CSV-based SEC scraper with a resilient threaded PostgreSQL pipeline spanning 28,000+ entities, with no data loss on restarts.",
    "취약한 CSV 기반 SEC 스크래퍼를 28,000개 이상의 기업을 아우르는 견고한 멀티스레드 PostgreSQL 파이프라인으로 교체해, 재시작 시 데이터 손실을 없앴습니다."
  ],
  exp_b3: [
    "Designed a modular PostgreSQL warehouse schema and tuned storage so analysts run complex cross-filing queries without bottlenecks.",
    "모듈식 PostgreSQL 웨어하우스 스키마를 설계하고 스토리지를 튜닝해, 분석가들이 병목 없이 복잡한 교차 공시 쿼리를 실행하도록 했습니다."
  ],
  exp_b4: [
    "Engineered an unattended NLP pipeline converting raw filing text into a Neo4j corporate-relationship knowledge graph.",
    "원시 공시 텍스트를 Neo4j 기업 관계 지식 그래프로 변환하는 무인 NLP 파이프라인을 구축했습니다."
  ],
  proj_title: ["Selected Work", "주요 작업"],
  proj_sub: ["The pipelines, not just the products. Each project shown as the system it really is.", "결과물뿐 아니라 파이프라인까지. 각 프로젝트를 실제 시스템 그대로 보여줍니다."],
  proj_alpha: [
    "A quantitative research pipeline testing whether corporate events in SEC filings predict stock returns — evolving from text sentiment to a Graph Neural Network over a Neo4j knowledge graph, with a fully autonomous daily orchestration loop.",
    "SEC 공시의 기업 이벤트가 주가 수익률을 예측하는지 검증하는 퀀트 리서치 파이프라인 — 텍스트 감성 분석에서 Neo4j 지식 그래프 기반 그래프 신경망까지, 완전 자동화된 일일 오케스트레이션."
  ],
  proj_pathwise: [
    "An intelligent iOS running app that generates elevation-controlled, geofenced routing loops with native turn-by-turn navigation — sub-2-second route generation via parallelized spatial queries and a resilient, database-agnostic fallback.",
    "고도 제어 및 지오펜스 러닝 루트를 생성하는 지능형 iOS 러닝 앱 — 병렬 공간 쿼리로 2초 미만 경로 생성, 데이터베이스 비종속 폴백으로 높은 가용성."
  ],
  about_title: ["About", "소개"],
  about_edu: ["Education", "학력"],
  about_degree: ["B.A. Data Science · May 2026", "데이터 사이언스 학사 · 2026년 5월"],
  about_edu_detail: ["GPA 3.81 · Completed in 3 years · Berkeley Changemaker & Entrepreneurship & Technology (SCET) Certificates", "GPA 3.81 · 3년 만에 졸업 · Berkeley Changemaker 및 기업가정신·기술(SCET) 수료증"],
  about_lang: ["Bilingual", "이중 언어"],
  lang_fluent: ["Fluent", "유창함"],
  lang_native: ["Native", "원어민"],
  about_lang_detail: ["2 years lived in Korea during military service (2022–2024). Comfortable working and presenting in both languages.", "군 복무로 한국에서 2년 거주 (2022–2024). 두 언어 모두로 업무와 발표가 가능합니다."],
  contact_title: ["Get in touch", "연락처"],
  contact_sub: ["Open to Opportunities. Let's talk.", "새로운 기회에 열려 있습니다. 편하게 연락 주세요."],
  footer_built: ["Built with vanilla JS + force-graph · hosted on Cloudflare Workers", "바닐라 JS + force-graph로 제작 · Cloudflare Workers 호스팅"],
};

// Site is English-only; panel descriptions read the English `desc` field.
const currentLang = "en";

/* ---------- 11. Animated stat counters ---------- */
function animateCounters() {
  document.querySelectorAll(".stat-num").forEach(el => {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    const dur = 1400;
    const start = performance.now();
    const fmt = n => {
      if (target >= 1_000_000) return (n / 1_000_000).toFixed(2).replace(/\.00$/, "") + "M";
      if (target >= 1000) return Math.round(n / 1000) + "K";
      return Math.round(n).toString();
    };
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * eased) + (p === 1 ? suffix : "");
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

/* ---------- 12. Boot ---------- */
document.getElementById("year").textContent = new Date().getFullYear();

function showGraphFallback() {
  canvasEl.innerHTML =
    '<div class="graph-fallback">' +
    "<p>The interactive graph couldn't load in this browser.</p>" +
    "<p>Try a hard refresh (Cmd/Ctrl + Shift + R) or a different browser.</p>" +
    "</div>";
}

/* ---- On-screen diagnostic (visible without DevTools) ----
   Captures JS errors and detects a stalled render loop, then prints the
   findings over the graph so a screenshot is enough to diagnose. */
const __diag = { errors: [], frames: 0, started: Date.now() };
const __debug = /[?&]debug=1/.test(location.search);
function showDiag(extra) {
  // Visible diagnostic overlay is opt-in (?debug=1) so it never surfaces to
  // visitors; real errors are still logged to the console below.
  if (!__debug) return;
  let box = document.getElementById("graph-diag");
  if (!box) {
    box = document.createElement("div");
    box.id = "graph-diag";
    box.style.cssText =
      "position:absolute;left:10px;right:10px;top:10px;z-index:60;" +
      "font:11px/1.5 ui-monospace,Menlo,monospace;background:rgba(20,0,0,0.9);" +
      "color:#ff8a8a;padding:10px 12px;border-radius:8px;white-space:pre-wrap;" +
      "border:1px solid #ff5555;max-height:90%;overflow:auto;";
    canvasEl.style.position = "relative";
    canvasEl.appendChild(box);
  }
  const cvs = canvasEl.querySelector("canvas");
  const lines = [
    "GRAPH DIAGNOSTIC",
    "ForceGraph lib: " + (typeof window.ForceGraph),
    "Graph created: " + !!Graph,
    "renderer: " + (useFullRenderer ? "full" : "safe"),
    "canvas el: " + (cvs ? cvs.width + "x" + cvs.height + " (css " + cvs.style.width + ")" : "MISSING"),
    "client box: " + canvasEl.clientWidth + "x" + canvasEl.clientHeight,
    "DPR: " + window.devicePixelRatio,
    "frames seen: " + __diag.frames,
    "hardware accel: " + detectWebGL(),
    extra || "",
    __diag.errors.length ? "ERRORS:\n" + __diag.errors.join("\n") : "no JS errors captured",
  ];
  box.textContent = lines.filter(Boolean).join("\n");
}
function detectWebGL() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
    if (!gl) return "WebGL UNAVAILABLE";
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "WebGL ok";
  } catch (e) { return "WebGL error: " + e.message; }
}
window.addEventListener("error", e => {
  __diag.errors.push((e.message || "error") + (e.filename ? " @ " + e.filename.split("/").pop() + ":" + e.lineno : ""));
  showDiag();
});
window.addEventListener("unhandledrejection", e => {
  __diag.errors.push("promise: " + (e.reason && e.reason.message ? e.reason.message : e.reason));
  showDiag();
});

window.addEventListener("load", () => {
  if (window.ForceGraph) {
    try {
      initGraph();
      if (Graph) Graph.onRenderFramePre(() => { __diag.frames++; });
    } catch (err) {
      console.error("Graph init failed:", err);
      __diag.errors.push("init: " + err.message);
      showDiag("initGraph() threw");
    }
  } else {
    console.error("force-graph library failed to load.");
    showDiag("force-graph library did not load");
  }
  animateCounters();

  // Watchdog: if the graph is in view but no frames have painted, surface it.
  setTimeout(() => {
    if (__diag.frames === 0 && !document.hidden) {
      showDiag("RENDER LOOP STALLED — 0 frames painted");
    }
  }, 4000);
});
