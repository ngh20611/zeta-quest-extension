/**
 * frame-bridge.js
 * 제타(zeta-ai.io) 채팅 본문이 렌더링되는 cross-origin iframe(frame.pingpong.ai) 전용 브리지.
 * 화면에 이미 표시된 대화 텍스트만 부모 창(https://zeta-ai.io)의 DomAdapter로 전달한다.
 */
(function (root) {
  'use strict';

  if (root === root.top) return;
  if (!/zeta-ai\.io/i.test(location.hash + ' ' + document.referrer)) return;

  const TARGET_ORIGIN = 'https://zeta-ai.io';
  const DEBOUNCE_MS = 1000;
  const EDITOR_SELECTOR = 'textarea,[contenteditable="true"],[contenteditable="plaintext-only"],[role="textbox"],input[type="text"]';
  const compact = text => text.replace(/[\s*\u200b]/g, '');

  let draft = null;
  let lastTyped = '';
  let awaitingReply = false;
  let seenUsers = new WeakSet();
  const groupedTurns = new WeakMap();
  let initialized = false;
  let pendingNode = null;
  let lastUserText = '';
  let lastNode = null;
  let lastEndText = '';
  let lastContextKey = '';
  let currentReply = '';
  let changedAt = 0;
  let contextAt = 0;
  let scanTimer = null;

  function post(payload) {
    try {
      root.parent.postMessage({ source: 'zeta-quest-frame', ...payload }, TARGET_ORIGIN);
    } catch (_) {}
  }

  function extractText(el) {
    if (!el) return '';
    const clone = el.cloneNode(true);
    clone.querySelectorAll('button, svg, time, img, [aria-hidden="true"]').forEach((n) => n.remove());
    clone.querySelectorAll('em, i').forEach((em) => {
      const t = (em.textContent || '').trim();
      if (t && !/^\*.*\*$/.test(t)) em.textContent = `*${t}*`;
    });
    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function classifyRole(el, logRect) {
    const explicit =
      el.getAttribute('data-message-role') ||
      el.getAttribute('data-message-author-role') ||
      el.getAttribute('data-role') ||
      '';
    if (/^(ai|assistant|bot|character)$/i.test(explicit)) return 'ai';
    if (/^(user|human|me|self)$/i.test(explicit)) return 'user';

    const cls = `${el.className || ''} ${el.parentElement?.className || ''}`.toLowerCase();
    if (/(^|[\s_-])(user|my-message|mine|outgoing|right)([\s_-]|$)/.test(cls)) return 'user';
    if (/(^|[\s_-])(assistant|bot|character|incoming|ai-message|left)([\s_-]|$)/.test(cls)) return 'ai';

    if (el.querySelector('img, svg, button, em, [aria-label*="Regenerate"], [aria-label*="재생성"]')) return 'ai';

    try {
      const descendants = [el, ...Array.from(el.querySelectorAll('div,p,span')).slice(0, 16)];
      for (const node of descendants) {
        const style = root.getComputedStyle(node);
        if (style.alignSelf === 'flex-end' || style.justifyContent === 'flex-end' || style.textAlign === 'right') {
          return 'user';
        }
        const rect = node.getBoundingClientRect();
        if (logRect && logRect.width > 240 && rect.width > 0 && rect.width < logRect.width * 0.78) {
          const center = rect.left + rect.width / 2;
          const logCenter = logRect.left + logRect.width / 2;
          if (center > logCenter + 28) return 'user';
        }
      }
    } catch (_) {}

    return 'ai';
  }

  function collectRows() {
    const log = document.querySelector('[role="log"]');
    if (!log) return [];
    const logRect = log.getBoundingClientRect();
    const expected = awaitingReply ? lastUserText : draft?.text;

    // Unwrap nested single-child layout wrappers inside [role="log"] until the turn list container.
    let container = log;
    while (container.children.length === 1 && container.firstElementChild?.children.length >= 1) {
      container = container.firstElementChild;
    }

    const items = Array.from(container.children).filter(
      (n) => n.nodeType === 1 && !n.matches('header, nav, footer, form, button') && n.getClientRects().length
    );

    // A virtual list item can contain both the submitted bubble and the reply.
    // Split only along the path to an exact rendered match for the submission.
    function splitTurn(node) {
      if (!expected || node.matches('[data-message-role="assistant"],[data-role="assistant"]')) return [node];
      const key = compact(expected);
      const body = compact(node.textContent);
      if (!key || body === key || !body.includes(key)) return [node];
      const children = Array.from(node.children);
      const part = children.find(child => compact(child.textContent).includes(key));
      if (!part) return [node];
      const parts = splitTurn(part);
      if (!parts.some(el => compact(extractText(el)) === key)) return [node];
      return children.flatMap(child => child === part ? parts : [child]);
    }
    const rows = [];
    const bubbles = items.slice(-100).flatMap(item => {
      const parts = splitTurn(item);
      if (parts.length > 1) groupedTurns.set(item, parts);
      const saved = groupedTurns.get(item);
      return saved?.every(part => item.contains(part)) ? saved : parts;
    });
    for (const node of bubbles) {
      const text = extractText(node);
      if (!text || /^(답변은 모두 AI가 생성한 내용이에요[.]?|첫 장면 없이 시작|Regenerate answers|복사|다시 생성|수정|삭제|더보기|\d+:\d+)$/.test(text)) {
        continue;
      }
      const match = expected && !pendingNode?.isConnected && compact(text) === compact(expected) &&
        !node.matches('[data-message-role="assistant"],[data-role="assistant"]');
      const role = match || node === pendingNode || seenUsers.has(node) ? 'user' : classifyRole(node, logRect);
      rows.push({ node, role, text: match ? expected : text });
    }
    return rows;
  }

  function baseline(rows = collectRows()) {
    lastNode = rows.at(-1)?.node || null;
    lastEndText = rows.at(-1)?.text || '';
    for (const b of rows) {
      if (b.role === 'user') seenUsers.add(b.node);
    }
    if (rows.length) initialized = true;
    const user = rows.findLast((b) => b.role === 'user');
    lastUserText = user?.text || '';
    awaitingReply = false;
    pendingNode = null;
    currentReply = '';
    changedAt = 0;
  }

  function syncContext(rows) {
    const replies = rows.filter((b) => b.role === 'ai').slice(-16).map((b) => b.text);
    if (!replies.length) return;
    const key = JSON.stringify(replies);
    if (key === lastContextKey) return;
    lastContextKey = key;
    post({ type: 'context', replies });
  }

  function rememberSend(event) {
    if (event.type === 'input') {
      const field = event.target?.closest?.(EDITOR_SELECTOR);
      if (field) {
        const v = (field.value ?? field.innerText ?? '').replace(/\s+/g, ' ').trim();
        if (v && v.length <= 12000) lastTyped = v;
      }
      return;
    }
    if (event.type === 'keydown' && (event.key !== 'Enter' || event.isComposing || event.shiftKey || event.repeat)) return;
    const target = event.target;
    if (!target?.closest) return;
    const btn = target.closest('button,[role="button"]');
    const field = target.closest(EDITOR_SELECTOR) || document.querySelector(EDITOR_SELECTOR);
    if (event.type === 'click') {
      if (!btn || btn.closest('[role="log"],[role="dialog"],nav,header')) return;
      const label = (btn.getAttribute('aria-label') || btn.textContent || '').trim();
      if (!/send|전송|보내기/i.test(label) && (label || !field || !lastTyped)) return;
    }
    const liveVal = field ? (field.value ?? field.innerText ?? '').replace(/\s+/g, ' ').trim() : '';
    const value = liveVal || lastTyped;
    if (!value || value.length > 12000) return;
    lastTyped = '';
    draft = { text: value, time: Date.now(), count: collectRows().filter((b) => b.text === value).length };
  }

  function checkMessages() {
    if (draft && Date.now() - draft.time > 30000) draft = null;
    const rows = collectRows();
    const user = rows.findLast((b) => b.role === 'user');
    const end = rows.at(-1);
    if (!end) return;

    if (!initialized && !draft) {
      syncContext(rows);
      baseline(rows);
      return;
    }

    if (!awaitingReply && user) {
      const sent =
        draft &&
        user.text === draft.text &&
        (!seenUsers.has(user.node) || rows.filter((b) => b.text === user.text).length > draft.count);
      const isNewUser = !seenUsers.has(user.node) && lastNode?.isConnected &&
        (lastNode.compareDocumentPosition(user.node) & 4);
      if (sent || isNewUser) {
        seenUsers.add(user.node);
        awaitingReply = true;
        lastUserText = user.text;
        pendingNode = user.node;
        draft = null;
        contextAt = 0;
        post({ type: 'user_turn', text: user.text });
      }
    }

    if (!awaitingReply) {
      if (!lastContextKey) {
        syncContext(rows);
        baseline(rows);
      } else if (end.node !== lastNode || end.text !== lastEndText) {
        lastNode = end.node;
        lastEndText = end.text;
        contextAt = Date.now();
      } else if (contextAt && Date.now() - contextAt >= 450) {
        contextAt = 0;
        syncContext(rows);
        baseline(rows);
      }
      return;
    }

    const index = rows.findLastIndex((b) => b.node === pendingNode || (b.role === 'user' && b.text === lastUserText));
    if (index < 0) return;
    const tail = rows.slice(index + 1).filter((b) => b.role === 'ai');
    if (!tail.length) return;
    const text = tail.map((b) => b.text).join('\n');
    if (!text || /^[. …]+$/.test(text)) return;

    const streaming = document.querySelector(
      '[data-streaming="true"],[aria-label*="생성 중지"],[aria-label*="응답 중지"],[aria-label*="Stop generating"]'
    );
    const hasRegenerate = Boolean(tail.at(-1)?.node?.querySelector('button[aria-label*="Regenerate"],button[aria-label*="재생성"]'));
    if (streaming || currentReply !== text) {
      currentReply = text;
      changedAt = Date.now();
      return;
    }
    if (Date.now() - changedAt < (hasRegenerate ? 350 : DEBOUNCE_MS)) return;

    const userText = lastUserText;
    const replies = rows.filter((b) => b.role === 'ai').slice(-16).map((b) => b.text);
    lastContextKey = JSON.stringify(replies);
    baseline(rows);
    post({ type: 'ai_turn', aiText: text, userText, replies });
  }

  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      checkMessages();
    }, lastNode ? 90 : 25);
  }

  root.addEventListener('message', (event) => {
    if (event.origin === TARGET_ORIGIN && event.data?.source === 'zeta-quest-host' && event.data.type === 'ping') {
      lastContextKey = '';
      checkMessages();
    }
  });
  for (const type of ['input', 'keydown', 'click', 'submit']) {
    document.addEventListener(type, rememberSend, true);
  }
  const observer = new MutationObserver(() => scheduleScan());
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  setInterval(() => {
    if (awaitingReply || draft || !lastNode || contextAt) checkMessages();
  }, 250);
  checkMessages();
})(typeof window !== 'undefined' ? window : globalThis);
