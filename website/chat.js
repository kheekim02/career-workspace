/**
 * Edge AI Assistant & Interactive Features Controller
 * - Streaming Cloudflare Workers AI client (/api/chat)
 * - Architecture Deep-Dive Drawers (<dialog>)
 * - Knowledge Graph Quick-Filter presets
 * - Quick Action Bar & Email Clipboard Helper
 */

(function () {
  'use strict';

  // State
  let chatHistory = [];
  let isGenerating = false;

  // DOM Elements
  let chatDrawer = null;
  let chatMessagesEl = null;
  let chatInput = null;
  let chatForm = null;
  let openBtn = null;
  let closeBtn = null;

  /* ---------- 1. Markdown Mini-Parser (Safe & Lightweight) ---------- */
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderMarkdown(text) {
    if (!text) return '';
    const escaped = escapeHtml(text);

    // Code blocks ```code```
    let formatted = escaped.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (match, lang, code) => {
      return `<pre class="chat-code"><code class="lang-${lang}">${code.trim()}</code></pre>`;
    });

    // Inline code `code`
    formatted = formatted.replace(/`([^`]+)`/g, '<code class="chat-inline-code">$1</code>');

    // Bold **text**
    formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Italic *text*
    formatted = formatted.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // Line breaks & bullet points
    const lines = formatted.split('\n');
    let inList = false;
    const outputLines = [];

    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        if (!inList) {
          inList = true;
          outputLines.push('<ul class="chat-list">');
        }
        outputLines.push(`<li>${trimmed.substring(2)}</li>`);
      } else {
        if (inList) {
          inList = false;
          outputLines.push('</ul>');
        }
        if (trimmed.length > 0) {
          outputLines.push(`<p>${line}</p>`);
        }
      }
    });

    if (inList) outputLines.push('</ul>');
    return outputLines.join('');
  }

  function pausePageScroll() {
    if (window.lenis && typeof window.lenis.stop === 'function') {
      window.lenis.stop();
    }
  }

  function resumePageScroll() {
    if (window.lenis && typeof window.lenis.start === 'function') {
      window.lenis.start();
    }
  }

  /* ---------- 2. Chat Drawer UI & Lifecycle ---------- */
  function initChatUI() {
    chatDrawer = document.getElementById('ai-chat-drawer');
    chatMessagesEl = document.getElementById('chat-messages');
    chatInput = document.getElementById('chat-input');
    chatForm = document.getElementById('chat-form');
    openBtn = document.getElementById('open-ai-chat-btn');
    closeBtn = document.getElementById('close-ai-chat-btn');

    if (!chatDrawer || !chatForm) return;

    // Open Drawer
    function openChat() {
      chatDrawer.classList.add('open');
      document.body.classList.add('chat-open');
      pausePageScroll();
      if (chatInput) {
        setTimeout(() => chatInput.focus(), 150);
      }
    }

    // Close Drawer
    function closeChat() {
      chatDrawer.classList.remove('open');
      document.body.classList.remove('chat-open');
      resumePageScroll();
    }

    if (openBtn) openBtn.addEventListener('click', openChat);
    if (closeBtn) closeBtn.addEventListener('click', closeChat);

    // Escape key closes
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && chatDrawer.classList.contains('open')) {
        closeChat();
      }
    });

    // Close on backdrop click
    chatDrawer.addEventListener('click', (e) => {
      if (e.target === chatDrawer) {
        closeChat();
      }
    });

    // Handle Form Submit
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = chatInput.value.trim();
      if (!query || isGenerating) return;
      sendMessage(query);
      chatInput.value = '';
    });

    // Quick Prompt Chips
    const chips = document.querySelectorAll('.chat-chip');
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        const prompt = chip.getAttribute('data-prompt');
        if (prompt && !isGenerating) {
          sendMessage(prompt);
        }
      });
    });
  }

  /* ---------- 3. Streaming Chat Engine ---------- */
  function appendMessage(role, content = '', isStreaming = false) {
    if (!chatMessagesEl) return null;

    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg chat-${role}`;

    const label = document.createElement('span');
    label.className = 'chat-msg-author';
    label.textContent = role === 'user' ? 'You' : "Geoffrey's Agent";

    const body = document.createElement('div');
    body.className = 'chat-msg-body';
    body.innerHTML = renderMarkdown(content);

    msgDiv.appendChild(label);
    msgDiv.appendChild(body);
    chatMessagesEl.appendChild(msgDiv);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;

    return { msgDiv, body };
  }

  async function sendMessage(text) {
    isGenerating = true;
    if (chatInput) chatInput.disabled = true;

    // Add User Message
    appendMessage('user', text);
    chatHistory.push({ role: 'user', content: text });

    // Prepare Assistant Message Placeholder
    const assistantItem = appendMessage('assistant', '', true);
    const bodyEl = assistantItem ? assistantItem.body : null;
    let accumulated = '';

    // Scroll to bottom
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: chatHistory }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      if (!response.body) {
        throw new Error('ReadableStream not supported by browser');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep partial line

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.substring(6).trim();
            if (dataStr === '[DONE]') break;
            try {
              const parsed = JSON.parse(dataStr);
              const chunk = parsed.response || '';
              accumulated += chunk;
              if (bodyEl) {
                bodyEl.innerHTML = renderMarkdown(accumulated);
                chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
              }
            } catch {
              // Ignore partial JSON chunks
            }
          }
        }
      }

      if (accumulated) {
        chatHistory.push({ role: 'assistant', content: accumulated });
      }
    } catch (err) {
      console.error('Chat error:', err);
      if (bodyEl) {
        bodyEl.innerHTML = `<span class="chat-err">Error: ${escapeHtml(err.message || 'Failed to connect to agent')}</span>`;
      }
    } finally {
      isGenerating = false;
      if (chatInput) {
        chatInput.disabled = false;
        chatInput.focus();
      }
    }
  }

  /* ---------- 4. Architecture Deep-Dive Drawers (<dialog>) ---------- */
  function initArchDrawers() {
    const dialogs = document.querySelectorAll('dialog.arch-dialog');
    dialogs.forEach(dialog => {
      dialog.addEventListener('close', () => {
        resumePageScroll();
      });

      // Close on backdrop click
      dialog.addEventListener('click', (e) => {
        const rect = dialog.getBoundingClientRect();
        const isInDialog = (
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width
        );
        if (!isInDialog) {
          dialog.close();
        }
      });
    });

    const triggers = document.querySelectorAll('[data-drawer]');
    triggers.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-drawer');
        const dialog = document.getElementById(targetId);
        if (dialog && typeof dialog.showModal === 'function') {
          pausePageScroll();
          dialog.showModal();
        }
      });
    });

    const closeBtns = document.querySelectorAll('[data-close-drawer]');
    closeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const dialog = btn.closest('dialog');
        if (dialog && typeof dialog.close === 'function') {
          dialog.close();
        }
      });
    });
  }

  /* ---------- 5. Knowledge Graph Quick-Filter Presets ---------- */
  function initGraphQuickFilters() {
    const filterChips = document.querySelectorAll('#graph-quick-filters .chip');
    if (!filterChips.length) return;

    filterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        filterChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');

        const filterType = chip.getAttribute('data-filter');
        if (typeof window.__applyGraphFilter === 'function') {
          window.__applyGraphFilter(filterType);
        }
      });
    });
  }

  /* ---------- 6. Quick Action Bar & Email Clipboard ---------- */
  function initQuickBar() {
    const copyBtn = document.getElementById('copy-email-btn');
    const copyText = document.getElementById('copy-email-text');
    if (!copyBtn) return;

    copyBtn.addEventListener('click', async () => {
      const email = 'kunheekim02@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
        if (copyText) {
          const original = copyText.textContent;
          copyText.textContent = 'Copied!';
          copyBtn.classList.add('copied');
          setTimeout(() => {
            copyText.textContent = original;
            copyBtn.classList.remove('copied');
          }, 2000);
        }
      } catch (err) {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  /* ---------- Initialization ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initChatUI();
    initArchDrawers();
    initGraphQuickFilters();
    initQuickBar();
  });

})();
