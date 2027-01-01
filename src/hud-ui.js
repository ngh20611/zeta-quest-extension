/**
 * hud-ui.js
 * Shadow DOM(mode: 'open')으로 스타일을 완전 격리한 Zeta Quest HUD.
 *
 * 장르별 맞춤형 디자인 시스템 (4종 테마):
 * - tsundere  (혐관·츤데레): Soft Rose × Blush Coral / Deep Plum Velvet Glass / ♥
 * - obsession (집착·피폐·질투): Crimson × Deep Violet / Obsidian Glass / ❖ (샤프 엣지)
 * - ropan     (로판·빙의·생존): Champagne Gold × Emerald / Midnight Sapphire Glass / ♛ (골드 오너먼트)
 * - custom    (커스텀): Zeta Violet × Lavender / Deep Charcoal Glass / ✦
 *
 * UI 상태 3가지:
 * 1) 우상단 36px Dynamic Island 미니 Pill (+ BGM ON 시 미니 이퀄라이저)
 * 2) 펼침 상태: 324px 장르 테마 글래스 카드 (퀘스트 선택 / 커스텀 / 설정 서브뷰)
 * 3) 상단 중앙 시네마틱 토스트 (+ 클리어 시 #맛제타 1클릭 복사)
 */
(function (root) {
  'use strict';

  const ZQ = (root.ZetaQuest = root.ZetaQuest || {});

  const THEME_META = ZQ.themes.meta;
  const visualTheme = ZQ.themes.resolve;

  const MOOD_META = {
    neutral: { label: '일상', glow: 'rgba(139, 92, 246, 0.16)', dot: '#A78BFA' },
    romantic: { label: '설렘', glow: 'rgba(244, 114, 182, 0.25)', dot: '#F472B6' },
    obsession: { label: '집착·긴장', glow: 'rgba(244, 63, 94, 0.28)', dot: '#F43F5E' },
    ropan: { label: '신뢰·로판', glow: 'rgba(250, 204, 21, 0.22)', dot: '#FACC15' }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return true;
    } catch (_) {
      return false;
    }
  }

  const STYLES = `
    :host {
      all: initial;
      font-family: 'ZQ Pretendard', Pretendard, 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif;
      color: #F4F4F8;
      -webkit-font-smoothing: antialiased;
    }
    * { box-sizing: border-box; }

    /* 장르별 CSS 변수 테마 시스템 */
    .theme-root {
      --zq-accent: #8B5CF6;
      --zq-accent-2: #A78BFA;
      --zq-surface: rgba(18, 18, 26, 0.86);
      --zq-surface-sheen: radial-gradient(120% 80% at 10% 0%, rgba(139, 92, 246, 0.18), transparent 60%);
      --zq-border: rgba(255, 255, 255, 0.11);
      --zq-border-strong: rgba(167, 139, 250, 0.45);
      --zq-badge-bg: rgba(139, 92, 246, 0.18);
      --zq-badge-fg: #DDD6FE;
      --zq-radius: 16px;
      --zq-shadow-tint: rgba(139, 92, 246, 0.16);
    }

    .theme-root[data-theme="tsundere"] {
      --zq-accent: #F472B6;
      --zq-accent-2: #FB7185;
      --zq-surface: rgba(24, 15, 27, 0.86);
      --zq-surface-sheen: radial-gradient(120% 85% at 12% 0%, rgba(244, 114, 182, 0.22), transparent 62%);
      --zq-border: rgba(244, 114, 182, 0.22);
      --zq-border-strong: rgba(244, 114, 182, 0.55);
      --zq-badge-bg: rgba(244, 114, 182, 0.18);
      --zq-badge-fg: #FBCFE8;
      --zq-radius: 18px;
      --zq-shadow-tint: rgba(244, 114, 182, 0.2);
    }

    .theme-root[data-theme="obsession"] {
      --zq-accent: #F43F5E;
      --zq-accent-2: #A855F7;
      --zq-surface: rgba(18, 10, 16, 0.90);
      --zq-surface-sheen: radial-gradient(130% 85% at 88% 0%, rgba(244, 63, 94, 0.22), rgba(147, 51, 234, 0.08) 45%, transparent 72%);
      --zq-border: rgba(244, 63, 94, 0.28);
      --zq-border-strong: rgba(244, 63, 94, 0.65);
      --zq-badge-bg: rgba(244, 63, 94, 0.18);
      --zq-badge-fg: #FDA4AF;
      --zq-radius: 12px;
      --zq-shadow-tint: rgba(244, 63, 94, 0.25);
    }

    .theme-root[data-theme="ropan"] {
      --zq-accent: #FACC15;
      --zq-accent-2: #34D399;
      --zq-surface: rgba(13, 18, 30, 0.88);
      --zq-surface-sheen: radial-gradient(120% 80% at 50% 0%, rgba(250, 204, 21, 0.17), rgba(52, 211, 153, 0.06) 50%, transparent 75%);
      --zq-border: rgba(250, 204, 21, 0.28);
      --zq-border-strong: rgba(250, 204, 21, 0.62);
      --zq-badge-bg: rgba(250, 204, 21, 0.15);
      --zq-badge-fg: #FEF08A;
      --zq-radius: 14px;
      --zq-shadow-tint: rgba(250, 204, 21, 0.18);
    }

    .theme-root[data-theme="lantern"] {--zq-accent:#ffc375;--zq-accent-2:#ff9251;--zq-border:#ffba6540;--zq-surface:#211813;--zq-shadow-tint:#ffab5324}
    .theme-root[data-theme="compass"] {--zq-accent:#5ef4d8;--zq-accent-2:#58b4e9;--zq-border:#50e6d140;--zq-surface:#0c1e26;--zq-shadow-tint:#23caba24}
${ZQ.themes.css}
    .ambient-glow {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 2147483640;
      transition: box-shadow 1.1s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.6s ease;
      opacity: 1;
    }
    .ambient-glow.off { opacity: 0; }
    .ambient-glow.climax {
      animation: zqHeartbeatGlow 1.35s ease-in-out infinite;
    }
    @keyframes zqHeartbeatGlow {
      0%, 100% { opacity: 0.72; }
      22% { opacity: 1; }
      38% { opacity: 0.78; }
      55% { opacity: 0.98; }
    }

    .hud-anchor {
      position: fixed;
      top: 14px;
      right: 16px;
      z-index: 2147483645;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
      pointer-events: none;
    }
    .hud-anchor > * { pointer-events: auto; }

    /* 1. Dynamic Island Mini Pill */
    .pill {
      height: 36px;
      padding: 0 14px;
      border-radius: 999px;
      background-color: var(--zq-surface);
      background-image: var(--zq-surface-sheen);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--zq-border);
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.46), 0 0 18px var(--zq-shadow-tint), inset 0 1px 0 rgba(255, 255, 255, 0.14);
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      font-weight: 500;
      color: #F3F4F6;
      cursor: pointer;
      user-select: none;
      transition: transform 0.18s ease, border-color 0.3s ease, box-shadow 0.4s ease, background-color 0.4s ease;
      font-variant-numeric: tabular-nums;
    }
    .pill:hover {
      transform: translateY(-1px);
      border-color: var(--zq-border-strong);
    }
    .pill.urgent {
      border-color: rgba(245, 158, 11, 0.72);
      box-shadow: 0 8px 26px rgba(245, 158, 11, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.15);
    }
    .pill.climax {
      border-color: var(--zq-accent);
      box-shadow: 0 8px 30px var(--zq-shadow-tint), 0 0 22px var(--zq-shadow-tint), inset 0 1px 0 rgba(255, 255, 255, 0.22);
      animation: zqClimaxPill 1.35s ease-in-out infinite;
    }
    @keyframes zqClimaxPill {
      0%, 100% { transform: scale(1); }
      25% { transform: scale(1.035); }
      50% { transform: scale(1.01); }
    }
    .pill.pulse { animation: zqPulse 0.48s ease; }

    @keyframes zqPulse {
      0% { transform: scale(1); }
      45% { transform: scale(1.045); border-color: var(--zq-border-strong); }
      100% { transform: scale(1); }
    }

    .pill-icon { color: var(--zq-accent); font-size: 13px; }
    .pill.urgent .pill-icon { color: #F59E0B; }
    .pill-sep { color: rgba(255, 255, 255, 0.24); }
    .pill-title {
      max-width: 132px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #F3F4F6;
    }
    .pill-metric { color: var(--zq-accent); font-weight: 700; }
    .pill-chevron {
      color: rgba(255, 255, 255, 0.55);
      font-size: 10px;
      transition: transform 0.2s ease;
    }
    .pill.open .pill-chevron { transform: rotate(180deg); }

    .eq {
      display: inline-flex;
      align-items: flex-end;
      gap: 2px;
      height: 10px;
    }
    .eq span {
      width: 2px;
      background: var(--zq-accent);
      border-radius: 1px;
      animation: zqEq 1s ease-in-out infinite;
    }
    .eq span:nth-child(2) { animation-delay: 0.2s; }
    .eq span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes zqEq {
      0%, 100% { height: 3px; opacity: 0.55; }
      50% { height: 10px; opacity: 1; }
    }

    /* 2. Genre-Themed Glass Card */
    .card {
      position: relative;
      width: 324px;
      border-radius: var(--zq-radius);
      background-color: var(--zq-surface);
      background-image: var(--zq-surface-sheen);
      backdrop-filter: blur(22px);
      -webkit-backdrop-filter: blur(22px);
      border: 1px solid var(--zq-border);
      box-shadow: 0 22px 52px rgba(0, 0, 0, 0.62), 0 0 32px var(--zq-shadow-tint), inset 0 1px 0 rgba(255, 255, 255, 0.14);
      padding: 15px 16px;
      display: flex;
      flex-direction: column;
      gap: 11px;
      overflow: hidden;
      transition: background-color 0.4s ease, border-color 0.4s ease, border-radius 0.3s ease;
    }
    .card.enter {
      animation: zqSlideIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    /* 상단 시그니처 림 라인 */
    .card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 14px;
      right: 14px;
      height: 1.5px;
      background: linear-gradient(90deg, transparent, var(--zq-accent), var(--zq-accent-2), transparent);
      opacity: 0.85;
    }
    /* 로판 테마 전용 코너 오너먼트 */
    .theme-root[data-theme="ropan"] .card::after {
      content: '✧';
      position: absolute;
      top: 10px;
      right: 12px;
      font-size: 13px;
      color: rgba(250, 204, 21, 0.55);
      pointer-events: none;
    }

    @keyframes zqSlideIn {
      from { opacity: 0; transform: translateY(-6px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .badges {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
      margin-bottom: 5px;
    }
    .badge {
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--zq-badge-bg);
      color: var(--zq-badge-fg);
      border: 1px solid var(--zq-border);
    }
    .badge.mood {
      background: rgba(255, 255, 255, 0.06);
      color: #E5E7EB;
      border-color: rgba(255, 255, 255, 0.1);
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .mood-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      display: inline-block;
    }
    .badge.auto {
      background: rgba(52, 211, 153, 0.14);
      color: #6EE7B7;
      border-color: rgba(52, 211, 153, 0.28);
    }

    .quest-title {
      font-size: 15px;
      font-weight: 700;
      color: #FFFFFF;
      letter-spacing: -0.025em;
      line-height: 1.3;
    }
    .quest-goal {
      font-size: 11.5px;
      color: #9CA3AF;
      line-height: 1.45;
      margin-top: 3px;
    }

    .turn-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #9CA3AF;
      font-variant-numeric: tabular-nums;
      margin-bottom: 4px;
    }
    .turn-row strong { color: #F3F4F6; }
    .turn-row.urgent strong { color: #F59E0B; }

    .bar-track {
      height: 4px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.09);
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .bar-turn { background: linear-gradient(90deg, var(--zq-accent), var(--zq-accent-2)); }
    .bar-turn.urgent { background: linear-gradient(90deg, #F59E0B, #FBBF24); }
    .bar-prog { background: linear-gradient(90deg, var(--zq-accent), var(--zq-accent-2)); }
    .bar-sec { background: linear-gradient(90deg, #6366F1, var(--zq-accent)); }

    .gauges {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      padding: 9px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(255, 255, 255, 0.065);
    }
    .gauge-head {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #9CA3AF;
      margin-bottom: 5px;
      font-variant-numeric: tabular-nums;
    }
    .gauge-head b { color: #F3F4F6; font-weight: 600; }

    .signal-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .chip {
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 999px;
      font-variant-numeric: tabular-nums;
      background: rgba(255, 255, 255, 0.06);
      color: #D1D5DB;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .chip.affection {
      background: rgba(244, 114, 182, 0.16);
      color: #FBCFE8;
      border-color: rgba(244, 114, 182, 0.34);
    }
    .chip.obsession {
      background: rgba(244, 63, 94, 0.18);
      color: #FDA4AF;
      border-color: rgba(244, 63, 94, 0.38);
    }
    .chip.trust {
      background: rgba(250, 204, 21, 0.14);
      color: #FEF08A;
      border-color: rgba(250, 204, 21, 0.32);
    }

    .commentary {
      font-size: 11.5px;
      color: #CBD5E1;
      line-height: 1.45;
      background: rgba(255, 255, 255, 0.032);
      padding: 7px 9px;
      border-radius: 8px;
      border-left: 2px solid var(--zq-accent);
    }
    .judge-tag {
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--zq-accent);
      margin-right: 5px;
    }

    .banner {
      padding: 9px 10px;
      border-radius: 10px;
      font-size: 11.5px;
      line-height: 1.45;
    }
    .banner.hint {
      background: rgba(245, 158, 11, 0.12);
      border: 1px solid rgba(245, 158, 11, 0.32);
      color: #FDE68A;
    }
    .banner.climax {
      background: linear-gradient(135deg, var(--zq-badge-bg), rgba(255, 255, 255, 0.05));
      border: 1px solid var(--zq-accent);
      color: #FFFFFF;
      box-shadow: 0 0 20px var(--zq-shadow-tint);
      font-weight: 600;
    }
    .banner.clear {
      background: rgba(52, 211, 153, 0.12);
      border: 1px solid rgba(52, 211, 153, 0.34);
      color: #A7F3D0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .banner-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .banner.fail {
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.32);
      color: #FECACA;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      padding-top: 6px;
      border-top: 1px solid rgba(255, 255, 255, 0.07);
    }
    .btn {
      appearance: none;
      border: 1px solid rgba(255, 255, 255, 0.11);
      background: rgba(255, 255, 255, 0.05);
      color: #E5E7EB;
      border-radius: 8px;
      padding: 5px 8px;
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }
    .btn:hover {
      background: rgba(255, 255, 255, 0.12);
      border-color: var(--zq-border-strong);
    }
    .btn.active {
      background: var(--zq-badge-bg);
      border-color: var(--zq-border-strong);
      color: var(--zq-badge-fg);
    }
    .btn.primary {
      width: 100%;
      background: linear-gradient(135deg, var(--zq-badge-bg), rgba(255, 255, 255, 0.08));
      border-color: var(--zq-border-strong);
      color: #FFFFFF;
      font-weight: 600;
      padding: 7.5px 10px;
      text-align: center;
    }
    .btn.primary:hover {
      filter: brightness(1.14);
    }
    .btn.copy {
      background: rgba(52, 211, 153, 0.18);
      border-color: rgba(52, 211, 153, 0.45);
      color: #D1FAE5;
      font-weight: 600;
    }

    /* Sub-views */
    .sub-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      font-weight: 700;
      color: #FFFFFF;
    }
    .quest-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 240px;
      overflow-y: auto;
    }
    .quest-item {
      padding: 9px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      cursor: pointer;
      text-align: left;
      color: inherit;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .quest-item:hover {
      background: rgba(255, 255, 255, 0.085);
      border-color: var(--zq-border-strong);
    }
    .quest-item.selected {
      border-color: var(--zq-accent);
      background: var(--zq-badge-bg);
    }
    .quest-item-title {
      font-size: 12.5px;
      font-weight: 600;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
    }
    .swatch {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      margin-right: 6px;
      vertical-align: middle;
    }
    .quest-item-goal {
      font-size: 11px;
      color: #9CA3AF;
      margin-top: 3px;
      padding-left: 14px;
    }

    .form {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .field label {
      display: block;
      font-size: 11px;
      color: #9CA3AF;
      margin-bottom: 3px;
    }
    .field input, .field select {
      width: 100%;
      padding: 7px 9px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(9, 9, 14, 0.72);
      color: #F9FAFB;
      font-size: 12px;
      outline: none;
    }
    .field input:focus, .field select:focus {
      border-color: var(--zq-accent);
    }

    .toggle-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      padding: 6px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    /* 3. Top-Center Cinematic Toast */
    .toast-wrap {
      position: fixed;
      top: 18px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 2147483647;
      pointer-events: none;
    }
    .toast {
      pointer-events: auto;
      min-width: 340px;
      max-width: 480px;
      padding: 12px 16px;
      border-radius: 14px;
      background-color: var(--zq-surface);
      background-image: var(--zq-surface-sheen);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(52, 211, 153, 0.5);
      box-shadow: 0 18px 44px rgba(0, 0, 0, 0.62), 0 0 28px rgba(52, 211, 153, 0.2);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      animation: zqToastIn 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .toast.fail {
      border-color: rgba(245, 158, 11, 0.55);
      box-shadow: 0 18px 44px rgba(0, 0, 0, 0.62), 0 0 28px rgba(245, 158, 11, 0.18);
    }
    .toast-title {
      font-size: 13px;
      font-weight: 700;
      color: #FFFFFF;
    }
    .toast-sub {
      font-size: 11.5px;
      color: #CBD5E1;
      margin-top: 2px;
    }
    .toast-btns {
      display: flex;
      gap: 6px;
      flex-shrink: 0;
    }
    @keyframes zqToastIn {
      from { opacity: 0; transform: translateY(-10px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .hud-anchor { max-width: calc(100vw - 28px); }
    .pill {max-width:100%}
    .card {max-width:calc(100vw - 28px);max-height:calc(100dvh - 80px);overflow:auto}
    .card > * {flex-shrink:0}
    .live-change {
      background:#181620f7;border:1px solid #ffffff24;padding:10px 13px;
      display:flex;gap:11px;flex-wrap:wrap;max-width:100%;border-radius:14px;
      color:#eeedf3;font-size:12px;font-weight:600;box-shadow:0 8px 24px #0004;
      animation:zqSlideIn .22s ease;
    }
    .live-change:has(.reply-hint){width:min(310px,calc(100vw - 32px))}
    .reply-hint{border:0;border-top:1px solid #ffffff18;background:none;color:#f0e6ff;padding:8px 0 0;cursor:pointer;text-align:left;word-break:keep-all;line-height:1.5;font:inherit;flex-basis:100%}
    .reply-hint:before{content:'다음 한마디  ';color:#d6afff;font-weight:700}
    .live-change strong {color:#c9c6d2;font-size:11px}
    .dashboard {
      width:310px; padding:14px; gap:11px; border-radius:20px;
      --ink:color-mix(in srgb,var(--zq-accent) 68%,white);
      background:radial-gradient(ellipse 82% 51% at 92% 3%,color-mix(in srgb,var(--zq-accent) 29%,transparent),transparent),#13121a;
      color:#f9f7fc; border:1px solid #ffffff24; box-shadow:0 16px 44px #0007;
      word-break:keep-all; overflow-wrap:anywhere;
    }
    .dashboard.connect{width:320px;padding:17px;gap:16px;background:radial-gradient(ellipse at 0 0,color-mix(in srgb,var(--zq-accent) 14%,transparent),transparent 52%),#14141c}
    .connect-head,.connect summary{display:flex;align-items:center;gap:8px}
    .connect-head{justify-content:space-between}
    .connect .genre{display:flex;align-items:center;gap:6px}
    .connect .genre:before{content:'';width:6px;height:6px;background:currentColor;box-shadow:0 0 9px currentColor;border-radius:50%}
    .connect h2{font-size:20px;font-weight:750;letter-spacing:-.045em;margin:5px 0 0}
    .connect .close-connect{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:50%;padding:0;background:#ffffff09;color:#dddce6}
    .connect form{display:grid;gap:9px;font-size:12px;min-width:0}
    .connect label,.connect summary{font-weight:650;color:#eeedf4}
    .connect textarea{display:block;width:100%;box-sizing:border-box;height:88px;min-height:64px;max-height:25vh;resize:vertical;background:#0b0b12a6;border-radius:12px;border:1px solid #ffffff24;color:#f8f8ff;padding:11px 12px;font:inherit;font-size:13px;line-height:1.55;letter-spacing:-.015em;outline:none;transition:border-color .18s,box-shadow .18s;color-scheme:dark}
    .connect textarea:focus{border-color:var(--ink);box-shadow:0 0 0 3px color-mix(in srgb,var(--ink) 11%,transparent)}
    .connect textarea::placeholder{color:#96949f}
    .connect summary{cursor:pointer;list-style:none;padding:7px 0}
    .connect summary:before{content:'+';color:var(--ink);font-size:17px;line-height:1}
    .connect details[open] summary:before{content:'−'}
    .connect small{font-size:10px;color:#bbb9c5;background:#ffffff0c;padding:2px 6px;border-radius:6px}
    .connect details textarea{height:64px;margin-top:4px}
    .connect p,.connect-note{margin:0;color:#bcbac9;line-height:1.55;font-size:11.5px}
    .connect-note{border-top:1px solid #ffffff17;padding-top:11px}
    .connect button[type=submit]{background:var(--ink);color:#18151b;font-size:13px;font-weight:750;min-height:39px;border:0;border-radius:11px}
    .connect button:disabled{opacity:.57;cursor:default}
    .dashboard:before {display:none}
    .scene {position:relative;padding:3px 79px 0 0;min-height:78px}
    .ornament-preview {width:84px;height:84px;filter:drop-shadow(0 7px 9px #0006)}
    .ornament-editor {display:grid;grid-template-columns:84px 1fr;align-items:center;gap:3px 10px;margin:12px 0 4px;border-top:1px solid #ffffff18;padding-top:8px}
    .ornament-editor .ornament-preview {grid-row:span 2}
    .ornament-editor label {display:flex;align-items:center;justify-content:space-between;color:#eee}
    .ornament-editor select {max-width:115px;background:#262432;color:white;border:1px solid #ffffff30;padding:5px;border-radius:7px}
    .finishes {display:flex;gap:5px;flex-wrap:wrap}
    .finishes button {border:1px solid #fff3;border-radius:50%;width:21px;height:21px;color:white;cursor:pointer;padding:0}
    .finishes [aria-pressed=true] {outline:2px solid white;outline-offset:1px}
    .scene .ornament-preview {position:absolute;right:-6px;top:-5px;width:84px;filter:drop-shadow(0 8px 9px #0007)}
    .genre,.guide strong {color:var(--ink);font-size:11px;font-weight:700}
    .scene h2 {font-size:20px;letter-spacing:-.055em;line-height:1.3;margin:5px 0}
    .objective,.guide {font-size:12.5px;line-height:1.58;color:#d7d4de}
    .objective .criterion {display:inline-block;margin-right:9px}
    .criterion.done {color:var(--ink);font-weight:700}
    .reading,.vitals,.dashboard nav,.dashboard footer {display:flex;align-items:center;gap:7px;font-size:12px}
    .reading b {font-size:18px;color:var(--ink);margin-left:auto}
    .reading small,.vitals {color:#bcb8c9;font-size:11.5px}
    .meter .bar-track {height:7px;margin:7px 0 10px;background:#ffffff16}
    .vitals {gap:16px}
    .vitals span:first-child {margin-right:auto}
    .vitals b {color:white;margin-left:3px}
    .vitals i {display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:5px}
    .guide {border-radius:11px;padding:11px 13px;background:#ffffff09;border:1px solid #ffffff0c}
    .guide strong {display:block;margin-bottom:3px}
    .guide div {margin-top:7px}
    .reply-controls{display:flex;gap:6px}
    .dashboard .reply-controls button{padding:6px 9px;font-size:11px;color:var(--ink)}
    .dashboard button {font:inherit;font-weight:600;cursor:pointer;color:#efedf5;background:#ffffff09;border:1px solid #ffffff17;border-radius:9px;padding:9px 2px;flex:1;transition:background .15s}
    .dashboard:not(.story) nav button:first-child, .story nav button[aria-pressed=true] {color:var(--ink);border-color:var(--zq-border)}
    .quest-links {display:flex;gap:8px;margin:-6px 0;font-size:12px}
    .quest-links button {padding:5px;color:#d0cede;background:none;border-color:transparent}
    .story-sub {display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:#b8b3c7}
    .story-sub details {min-width:0;flex:1}
    .story-sub summary {cursor:pointer;list-style:none;color:#c9c4d8}
    .story-sub summary::-webkit-details-marker {display:none}
    .story-sub summary::before {content:'▸ ';opacity:.7}
    .story-sub details[open] summary::before {content:'▾ '}
    .story-sub details p {margin:5px 0 0;color:#dedae8;line-height:1.45}
    .story-sub .sub-links {display:flex;align-items:center;gap:6px;flex-shrink:0}
    .story-sub button {padding:3px 7px;font-size:11px;color:#c9c4d8;background:#ffffff08;border:1px solid #ffffff12;border-radius:999px}
    .story-note {font-size:11px;color:#b8b3c7;opacity:.88;margin-top:-4px}
    .dashboard footer {border-top:1px solid #ffffff17;padding-top:11px;gap:4px}
    .dashboard footer button {font-size:11.5px;color:#bdb9cb;background:none;border-color:transparent}
    .dashboard button[aria-pressed=true] {color:var(--ink);background:#ffffff09}
    .dashboard footer .sound-switch {display:grid;justify-items:center;align-content:center;gap:3px;min-height:48px;padding:5px 2px;white-space:nowrap;line-height:1.2}
    .sound-switch b {font-size:10px;letter-spacing:.06em}
    .sound-switch span {font-size:12px}
    .sound-switch[aria-pressed=false] {opacity:.82}
    .dashboard .estimates {display:flex;justify-content:space-between;font-size:11px;color:#bbb6c9;gap:4px;margin-top:-4px}
    .card.preferences{width:350px;padding:16px 18px;gap:12px;background:radial-gradient(ellipse 100% 180px at 95% 0%,#49375c77,transparent),#1b1923;border-radius:22px;color:#f6f3ff}
    .preferences>*{flex:none}
    .preferences .sub-head{font-size:17px}
    .pref-group{border-radius:15px;background:#ffffff07;padding:2px 12px;border:1px solid #ffffff0d}
    .pref-group>*+*{border-top:1px solid #ffffff12}
    .pref-switch,.pref-group summary{display:flex;align-items:center;gap:9px;min-height:44px;width:100%;font:inherit;font-weight:650;font-size:13px;cursor:pointer;color:inherit}
    .pref-switch{border:0;background:none;padding:0;text-align:left}
    .pref-switch b{color:#d7baff;font-size:17px;width:20px;text-align:center}
    .pref-switch i{margin-left:auto;width:36px;height:21px;padding:3px;border-radius:20px;background:#595661}
    .pref-switch i:after{content:"";display:block;width:15px;height:15px;border-radius:50%;background:white}
    .pref-switch[aria-checked=true] i{background:#bba0ff}
    .pref-switch[aria-checked=true] i:after{margin-left:auto;background:#2a2040}
    .preferences small,.pref-note{color:#c5bfd3;font-size:11.5px;font-weight:500;line-height:1.5}
    .pref-note{margin:-2px 0 10px}
    .pref-group summary small{margin-left:auto}
    .pref-group summary:after{content:"";width:6px;height:6px;border:solid #c4bbd4;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin:0 4px 3px 2px}
    .pref-group details[open]>summary:after{transform:rotate(225deg);margin-top:6px}
    .pref-group details[open]{padding-bottom:10px}
    .pref-group summary:hover,.pref-switch:hover{color:#dac5ff}
    .preferences .design-grid:not(.jewel-grid){grid-template-columns:repeat(3,1fr)}
    .preferences .ornament-editor{margin:0;border:0;padding:0;grid-template-columns:64px 1fr}
    .preferences .ornament-preview{width:64px}
    .preferences .quest-links{margin:0;display:flex;gap:6px}
    .preferences .quest-links button{flex:1;background:#ffffff08;padding:8px 4px;border-radius:9px;font-size:12px}
    .preferences .quest-links{margin-top:7px}
    .preferences .usage-list{max-height:130px;overflow:auto}
    .chapter-log .resume-row{display:flex;gap:8px;margin:12px 0}
    .chapter-log .resume-row button{flex:1;margin:0;min-height:40px;font-size:13px}
    .design-choice {font-size:12px;line-height:1.7}
    .design-choice > div {color:#aba8bb}
    .design-grid {display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:6px}
    .design-grid .btn {padding:6px 0;font-size:11px;display:grid;gap:2px;place-items:center}
    .design-grid span {color:var(--pick);font-size:16px}
    .dashboard.chapter{width:350px;padding:18px;gap:14px;letter-spacing:-.02em;
      --tone:var(--zq-accent);--ink:color-mix(in srgb,var(--tone) 50%,white);
      background:radial-gradient(ellipse 105% 215px at 95% 0%,color-mix(in srgb,var(--tone) 28%,transparent),transparent 82%),linear-gradient(145deg,#1d1b26,#12121a 68%);
      border-color:color-mix(in srgb,var(--ink) 24%,#ffffff06)}
    .chapter[data-phase=cleared]{--tone:#efaa63}
    .chapter[data-phase=review],.chapter[data-phase=failed]{--tone:#ed7893}
    .chapter[data-phase=paused],.chapter[data-phase=stopped]{--tone:#7296ee}
    .chapter .scene{min-height:80px;padding:1px 83px 0 0}
    .chapter .scene h2{font-size:22px;font-weight:800;letter-spacing:-.04em;margin:6px 0}
    .chapter .genre{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:12.5px;line-height:1.4;color:var(--ink)}
    .chapter .genre b{font-size:11px;letter-spacing:.09em;font-weight:800}
    .chapter .objective{font-size:14px;color:#ddd9e6;line-height:1.5}
    .chapter .emblem{position:absolute;right:-5px;top:-1px;width:82px;height:82px;object-fit:contain;filter:drop-shadow(0 7px 9px #0006)}
    .chapter-log{font-size:14px;line-height:1.55;color:#e7e4ef;overflow-wrap:anywhere}
    .chapter-log details{border-radius:12px;background:#ffffff06;border:1px solid #ffffff12;padding:10px 12px}
    .chapter-log details+details,.chapter-log details+button,.chapter-log button+details{margin-top:9px}
    .chapter-log summary{display:flex;align-items:center;gap:8px;cursor:pointer;list-style:none;color:#f1edf8;font-weight:650}
    .chapter-log summary:after{content:'';margin-left:auto;width:6px;height:6px;transform:rotate(45deg);border:solid #bbb4c8;border-width:0 1.5px 1.5px 0;transition:transform .2s}
    .chapter-log details[open]>summary:after{transform:rotate(225deg)}
    .chapter-log summary span{color:var(--ink);font-size:13px}
    .chapter-log blockquote{position:relative;margin:0 0 0 5px;padding:13px 0 0 16px;font-size:13.5px;color:#d2cddd;line-height:1.55}
    .chapter-log blockquote:before{content:'';position:absolute;left:-3px;top:20px;width:7px;height:7px;border-radius:50%;background:var(--ink);box-shadow:0 0 9px var(--tone)}
    .chapter-log blockquote:not(:last-of-type):after{content:'';position:absolute;top:30px;bottom:-17px;left:0;border-left:1px solid #ffffff26}
    .chapter-log blockquote b{display:block;font-weight:700;color:white;font-size:14px;margin-bottom:3px}
    .chapter-log blockquote small{color:var(--ink);font-size:12px;margin-right:7px;font-weight:650}
    .chapter-log blockquote i{display:block;font-style:normal;color:#ada8bf}
    .chapter-log button{font:inherit;font-weight:650;background:#ffffff0b;border:1px solid #ffffff1a;border-radius:10px;padding:9px 12px;margin-top:10px;cursor:pointer}
    .chapter-log button+button{margin-left:6px}
    .chapter-log [data-op=watch],.chapter-log [data-op=resume],.chapter-log [data-op=continue]{background:var(--ink);color:#18141e}
    .chapter-log button:hover{filter:brightness(1.1);border-color:var(--ink)}
    .chapter-actions{display:grid;grid-auto-columns:1fr;grid-auto-flow:column;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid #ffffff16}
    .chapter-log .chapter-actions button,.chapter-log .stop-check button{display:flex;align-items:center;justify-content:center;gap:7px;margin:0;min-height:40px;font-size:13px;padding:6px;border-radius:12px}
    .chapter-actions [data-op=pause]{background:#b8a2ff13;color:#e0d4ff;border-color:#c9aaff35}
    .chapter-actions [data-action=check-stop]{color:#e7c7d1;background:#ffafc008}
    .chapter-actions svg{width:19px;height:19px;stroke:none}
    .chapter-log .stop-check{margin-top:10px;padding:12px;border-radius:13px;background:#ffffff09;color:#d9d4df;font-size:13px}
    .stop-check strong{display:block;margin-bottom:4px;color:white}
    .stop-check .chapter-actions{margin-top:10px;padding:0;border:0}
    .stop-check [data-op=stop]{background:#ffbed2;color:#371728}
    .chapter .reading,.chapter .vitals,.chapter .story-sub,.chapter .story-sub button{font-size:13px}
    .chapter .reading b{font-size:21px;font-weight:800}
    .chapter .reading small{font-size:12px}
    .chapter footer .sound-switch{font-size:13px}
    .chapter footer button{font-size:13px}
    .chapter .story-note{font-size:12px}
    .chapter .scene:not(:has(.emblem)){padding-right:0;min-height:0}
    .chapter .emblem[src*="morning-"]{width:130px;right:-23px}
    .chapter .scene:has([src*="morning-"]){padding-right:99px}
    .pill.goal-pill{height:auto;min-height:40px;padding:9px 15px;border-radius:20px;max-width:min(390px,calc(100vw - 32px))}
    .goal-pill .pill-title{max-width:none;min-width:0;white-space:normal;overflow-wrap:anywhere;text-align:left;line-height:1.45;font-size:14px;font-weight:650}
    .goal-pill .turn-count{white-space:nowrap;color:var(--zq-accent);font-weight:700}
    .goal-pill .pill-metric,.goal-pill .eq,.goal-pill .pill-title+.pill-sep{display:none}
    .dashboard.chapter.current{width:368px;gap:0;padding:19px 20px 12px;border-radius:22px;
      background:radial-gradient(ellipse 100% 195px at 85% -20px,color-mix(in srgb,var(--tone) 19%,transparent),transparent),#19181f}
    .current .goal-head,.current .goal-progress{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .current .goal-head{font-size:12px;color:var(--ink);font-weight:700;line-height:1.45}
    .current .goal-head button{display:flex;align-items:center;gap:5px;flex:none;padding:6px 10px;font-size:12px;border-radius:99px;color:#f3eaf2;background:#ffffff09;border:1px solid #ffffff22}
    .current .goal-head button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
    .current .goal-head button:hover{background:#ffffff19;border-color:var(--ink)}
    .current .goal-head button:disabled{opacity:.45;cursor:wait}
    .current .scene{margin:10px 0 14px;display:flex;flex-direction:column;justify-content:center}
    .current .scene h2{margin:0;line-height:1.36;font-size:21px;letter-spacing:-.04em;text-wrap:balance}
    .current .scene .emblem{top:50%;transform:translateY(-50%);height:82px}
    .current .scene:has(.ambient-ornament){min-height:70px;padding-right:84px}
    .current .ambient-ornament{pointer-events:none}
    .current .scene:has(.ambient-ornament)::after{
      content:'';position:absolute;right:1px;top:50%;width:72px;height:68px;transform:translateY(-50%);
      background:radial-gradient(ellipse,color-mix(in srgb,var(--tone) 19%,transparent),transparent 70%);
      pointer-events:none;z-index:-1;
    }
    .current .suggestion{display:flex;gap:9px;align-items:flex-start;font-size:14px;line-height:1.58;color:#f2eaf2;padding:12px 14px;border-radius:13px;background:color-mix(in srgb,var(--tone) 8%,#201e27)}
    .current svg{display:block;flex:none;width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
    .current .challenge-line{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:650;color:var(--ink);margin:6px 0 0}
    .current .challenge-line span{color:#ffda91;letter-spacing:1px}
    .current details.clues{padding:0;margin:0 0 10px;color:#ede9f0;font-size:13px;line-height:1.6}
    .current details.clues summary{cursor:pointer;font-weight:650;color:var(--ink);display:flex;gap:7px;align-items:center;padding:9px 12px;background:#ffffff09;border-radius:10px}
    .current details.clues svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6}
    .current details.clues p{margin:8px 12px;overflow-wrap:anywhere}
    .current .suggestion svg{margin-top:2px;color:var(--ink);width:17px;height:17px}
    .goal-progress{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:650;color:#f4eff7}
    .goal-progress strong{font-variant-numeric:tabular-nums;font-size:20px;letter-spacing:-.04em;color:var(--ink)}
    .goal-progress small{font-size:14px;color:#b3aebb;font-weight:550}
    .segments{display:flex;gap:5px;margin:7px 0 9px}
    .segments span{flex:1;height:8px;border-radius:6px;background:#ffffff18;overflow:hidden}
    .segments i{display:block;height:100%;border-radius:inherit;background:linear-gradient(95deg,var(--ink),var(--zq-accent))}
    .segment-labels:empty{display:none}
    .segment-labels:not(:empty){margin-bottom:12px}
    .segment-labels{display:flex;gap:7px;font-size:12.5px;line-height:1.45;color:#bdb7c9}
    .segment-labels span{flex:1;text-align:center}
    .segment-labels .filled{color:var(--ink);font-weight:650}
    .progress-block{margin:13px 0 15px}
    .progress-block .outcome{margin-top:8px;padding-left:10px;border-left:2px solid var(--ink)}
    .progress-block p{margin:0;color:#ede9f0;line-height:1.5;font-size:14px;overflow-wrap:anywhere}
    .progress-block p b{display:inline-block;font-size:12px;font-weight:650;color:var(--ink);margin-right:9px}
    .progress-block .goal-progress em{font-style:normal;font-size:12px;font-weight:500;color:#c1bace;margin-left:auto}
    .progress-block.earned .segments i{background:linear-gradient(90deg,#f4b381,#ffdda8)}
    .progress-block.earned strong{color:#ffdbad}
    .current .win-banner{display:flex;align-items:center;gap:10px;color:#ffe1a5;font-size:16px;font-weight:750}
    .current .win-banner b{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#ffdc93;color:#35261a;box-shadow:0 0 14px #ffc96555}
    .current.won .progress-block p{margin-top:10px;color:#f3e4cb}
    .current .win-banner small{margin-left:auto;color:#efd9b5;font-size:12px}
    .current.won .challenge-line{display:none}
    .current.won .scene h2,.current .feedback h3.win-label{color:#ffe1a5}
    .current.won .progress-block{padding:12px 14px;background:linear-gradient(110deg,#ffbd4921,#ffda8b05);border:1px solid #ffda8b40;border-radius:13px}
    .current.won .emblem{filter:drop-shadow(0 0 12px #ffc96588)}
    .current .win-track{margin-top:11px;height:4px;border-radius:8px;background:linear-gradient(90deg,#e4924d,#ffcf77,#fff3c9);box-shadow:0 0 9px #ffc46654;transform-origin:left}
    .current .vitals .gain{color:#ffe1a5;margin-left:5px;font-weight:700}
    @media(prefers-reduced-motion:no-preference){
      .current .win-track{animation:goal-fill .54s ease-out}
      .current .win-banner b{animation:zq-check .55s ease-out}
      @keyframes zq-check{0%{opacity:0;transform:scale(.6)}65%{transform:scale(1.16)}100%{opacity:1;transform:scale(1)}}
    }
    @media(prefers-reduced-motion:no-preference){
      .progress-block.earned .segments i{animation:goal-fill .44s ease-out;transform-origin:left}
      @keyframes goal-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
    }
    .current .chapter-log{border-top:1px solid #ffffff14}
    .current .chapter-log>details>summary{cursor:pointer;list-style:none;font-size:13px;font-weight:600;padding:12px 1px;color:#d6cfde}
    .current .feedback{display:grid;gap:10px;margin:0 0 10px;padding:12px 13px;border-radius:12px;background:#ffffff06;border:1px solid #ffffff10}
    .current .feedback h3{font-size:12px;font-weight:650;color:var(--ink);margin:0 0 4px}
    .current .feedback p{font-size:13px;line-height:1.55;color:#e6dfeb;margin:0}
    .current .turn-note{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-radius:14px;padding:11px 12px;background:linear-gradient(115deg,color-mix(in srgb,var(--ink) 8%,transparent),#ffffff04);border:1px solid #ffffff10}
    .turn-note h3{display:flex;align-items:center;gap:5px;font-size:12px;color:var(--ink);margin:0 auto 0 0}
    .turn-note p{width:100%;font-size:13px;line-height:1.5;margin:0;color:#ece7f4;overflow-wrap:anywhere}
    .current .turn-note .vitals{display:flex;flex-wrap:wrap;gap:6px;font-size:12px;margin:0}
    .turn-note .vitals span{background:#15121f66;border-radius:9px;padding:4px 7px;color:#d3cddb;overflow-wrap:anywhere}
    .turn-note .vitals b{color:var(--ink);font-variant-numeric:tabular-nums}
    .turn-note .vitals i.gain{width:auto;height:auto;margin-right:0}
    .current.won .turn-note{display:none}
    .current .chapter-log>details{background:none;border:0;padding:0;margin:0}
    .current .chapter-log>details[open]{padding-bottom:12px}
    .current .chapter-log blockquote:first-of-type{padding-top:4px}
    .current .chapter-log blockquote:first-of-type:before{top:11px}
    .current .chapter-log blockquote:first-of-type:after{top:19px}
    .current footer{padding-top:9px;gap:4px}
    .current footer .sound-switch,.current footer button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:32px;font-size:12px;padding:6px 3px;background:transparent;border:0;color:#c6c1ce}
    .current footer .sound-switch:before{content:'';width:6px;height:6px;border-radius:50%;background:#767281}
    .current footer .sound-switch[aria-pressed=true]:before{background:var(--ink);box-shadow:0 0 7px color-mix(in srgb,var(--ink) 40%,transparent)}
    .current footer button:hover{background:#ffffff0c}
    .current .story-note{margin:8px 0}
    .current .goal-head span{color:#bcb6c9;overflow-wrap:anywhere}
    .current .scene h2{font-size:23px;word-break:keep-all;overflow-wrap:anywhere}
    .current .challenge-line{margin:0 0 5px;font-size:11px;letter-spacing:0}
    .current .progress-block{margin:2px 0 16px}
    .current .goal-progress{font-size:12px;color:#c8c3d3}
    .current .goal-progress strong{font-size:19px}
    .current .quest-meter .segments{margin:6px 0 0}
    .current .quest-meter .segments span{height:9px;background:#ffffff1c}
    .current .quest-meter .segments i{position:relative;overflow:hidden;background:linear-gradient(90deg,var(--zq-accent),var(--ink))}
    @media(prefers-reduced-motion:no-preference){
      .current .quest-meter .segments i{animation:quest-breathe 1.7s ease-in-out infinite}
      @keyframes quest-breathe{0%,100%{filter:brightness(.9)}50%{filter:brightness(1.6)}}
      .current .quest-meter[aria-valuenow="0"] .segments span{animation:quest-idle-glow 5s ease-in-out infinite}
      @keyframes quest-idle-glow{0%,100%{background:#ffffff1c}50%{background:#ffffff30}}
    }
    .current .quest-tools{display:flex;align-items:center;gap:5px;padding-top:10px}
    .current .quest-tools button{display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 3px;flex:auto;background:#ffffff06;border:1px solid #ffffff09;border-radius:13px;color:#ded9e8;font-size:12px;white-space:nowrap}
    .current .quest-tools svg{width:22px;height:22px;stroke-width:1.45}
    .current .quest-tools button:hover,.current .quest-tools button[aria-expanded=true]{background:#ffffff10;border-color:#ffffff28;color:white}
    .current .quest-tools button[aria-expanded=true]{border-color:var(--ink)}
    .current .quest-tools small{padding:0 4px;border-radius:8px;background:#d2b1ff20;color:#e0caff;font-size:11px;line-height:16px}
    @media(prefers-reduced-motion:no-preference){
      .current .quest-tools svg{transition:transform .18s ease-out}
      .current .quest-tools button:hover svg{transform:translateY(-2px) rotate(-9deg)}
    }
    .current .quest-tools button:focus-visible{outline:2px solid var(--ink)}
    .current .quest-extra{margin-top:10px;line-height:1.55;font-size:13px;overflow-wrap:anywhere}
    .current .quest-extra[hidden],.current.won .quest-tools,.current.won .quest-extra{display:none}
    .current .quest-extra.clues{padding:12px 14px;background:#ffffff08;border-radius:12px}
    .current .clues p{margin:4px 0 0;color:#ddd8e8}
    .current .clues .outcome{margin:0;color:var(--ink);font-weight:650}
    .current .quest-extra details.clues{margin:8px 0 0}
    .current .quest-extra .chapter-log{border:0}
    .current .quest-extra .chapter-log>details>summary{padding:6px 1px}
    .current .quest-extra .chapter-log{order:initial}
    .current .quest-extra .feedback{margin-bottom:6px}
    .current .quest-extra .feedback h3{overflow-wrap:anywhere}
    .current .quest-extra .chapter-log>details{margin-top:3px}
    .chapter summary:focus:not(:focus-visible){outline:none}
    .chapter summary:focus-visible{outline:2px solid var(--ink);outline-offset:2px;border-radius:6px}
    .chapter .meter{order:0}
    .chapter .chapter-log{order:1}
    .chapter footer{order:2}
    .chapter .chapter-log button:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
    .jewel-grid .btn {--pick:#ffc49e;line-height:1.4;white-space:nowrap;font-size:10px}
    .jewel-grid img {width:46px;height:46px;object-fit:contain}
    .design-grid [aria-pressed=true] {border-color:var(--pick);background:#ffffff12}
    .dashboard.missed {border-color:#dc966d66;background:linear-gradient(140deg,#302228,#16151c 60%);max-width:min(330px,90vw)}
    .dashboard.missed .genre {color:#ffc398}
    .dashboard.missed h2 {font-size:18px;margin:6px 0}
    .dashboard.missed footer {margin-top:10px}
    .dashboard footer .play {flex:1.6;background:var(--ink);color:#17131e}
    .dashboard button:hover {background:#ffffff1e;color:white}
    .dashboard button:active {transform:scale(.97)}
  `;

  class HudUI {
    constructor(handlers) {
      this.handlers = handlers;
      this.isOpen = true;
      this.view = 'main';
      this.snapshot = null;
      this.toastTimer = null;
      this.pulsePending = false;
      this.copiedFlag = false;

      this._mount();
    }

    _mount() {
      const fontUrl=window.chrome?.runtime?.getURL?.('assets/PretendardVariable.woff2') || '../assets/PretendardVariable.woff2';
      const face=new FontFace('ZQ Pretendard','url("'+fontUrl+'")',{weight:'100 900',display:'swap'});
      document.fonts.add(face);
      face.load().catch(()=>document.fonts.delete(face));
      const existing = document.getElementById('zeta-quest-root');
      if (existing) existing.remove();

      this.host = document.createElement('div');
      this.host.id = 'zeta-quest-root';
      this.shadow = this.host.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = STYLES;

      this.themeRoot = document.createElement('div');
      this.themeRoot.className = 'theme-root';
      this.themeRoot.setAttribute('data-theme', 'tsundere');

      this.glowEl = document.createElement('div');
      this.glowEl.className = 'ambient-glow';

      this.anchorEl = document.createElement('div');
      this.anchorEl.className = 'hud-anchor';

      this.toastWrapEl = document.createElement('div');
      this.toastWrapEl.className = 'toast-wrap';

      this.themeRoot.append(this.glowEl, this.anchorEl, this.toastWrapEl);
      this.shadow.append(styleEl, this.themeRoot);
      document.documentElement.appendChild(this.host);
    }

    render(snapshot, eventType = '') {
      const wasWaiting = this.snapshot?.waiting;
      if (this.snapshot?.roomId !== snapshot.roomId) {
        this.isOpen = !snapshot.waiting;
        this.view = 'main';
      } else if (wasWaiting && !snapshot.waiting) {
        this.isOpen = true;
      }
      this.snapshot = snapshot;
      const theme = visualTheme(snapshot);
      this.themeRoot.setAttribute('data-theme', theme);

      if (eventType === 'turn_processed' || eventType === 'quest_cleared') {
        this.pulsePending = true;
      }
      if (eventType === 'quest_changed' || eventType === 'room_changed') {
        this.copiedFlag = false;
      }

      this._updateGlow();
      if(['sync','ai'].includes(this.view) && snapshot.room.status==='active' && this.anchorEl.querySelector('#zq-sync'))return;
      const focusAction=eventType==='story_turn'&&this.anchorEl?.getRootNode?.().activeElement?.dataset?.action;
      const update=snapshot.room.goalUpdate;
      this._renderAnchor();
      if(focusAction)this.anchorEl.querySelector('[data-action="'+CSS.escape(focusAction)+'"]')?.focus({preventScroll:true});
      if(eventType==='story_turn'&&update&&this.isOpen&&snapshot.room.arc?.status==='active'){
        this._showGoalTransition(update);
      }

      if (['quest_changed','chapter_started','quest_cleared','quest_failed','quest_extended'].includes(eventType)) {
        this.toastWrapEl.replaceChildren();
      }

      this.pulsePending = false;
    }

    showChange(snapshot, delta, preview) {
      clearTimeout(this.changeTimer);
      this.changeEl?.remove();
      const row = document.createElement('div');
      row.className = 'live-change';
      row.setAttribute('role','status');
      const label = document.createElement('strong');
      label.textContent = preview ? '내 말 · 예상' : '답변 반영';
      row.append(label);
      for (const [key,name] of [['progress',snapshot.quest.id==='tsundere'?'진행':snapshot.quest.secondaryLabel || '진행'],['affection','호감'],['tension','긴장']]) {
        const value = key==='progress' && snapshot.quest.beats ? delta[key]*snapshot.quest.beats.length/100 : delta[key];
        const stat = document.createElement('span');
        stat.textContent = name + ' ' + (value>0 ? '+' : value===0 ? '±' : '') + value;
        if (value) stat.style.color = value>0 ? '#ffb1cc' : '#9ccaff';
        row.append(stat);
      }
      if (!preview && !this.isOpen && snapshot.room.status==='active' && snapshot.room.suggestion) {
        const tip = document.createElement('button');
        tip.className = 'reply-hint';
        tip.textContent = snapshot.room.suggestion;
        tip.title = '눌러서 제안 문구 복사';
        tip.onclick = async () => {
          try {
            await navigator.clipboard.writeText(snapshot.room.suggestion);
            tip.textContent = '복사했어요. 원하는 대로 고쳐 보내세요.';
          } catch { tip.style.userSelect='text'; }
        };
        row.append(tip);
      }
      this.anchorEl.firstElementChild.after(row);
      this.changeEl = row;
      this.changeTimer = setTimeout(()=>row.remove(),preview ? 6000 : snapshot.room.suggestion ? 8800 : 3600);
    }

    _updateGlow() {
      const { room, settings, climax } = this.snapshot;
      const meta = MOOD_META[room.mood] || MOOD_META.neutral;
      if (!settings.glowEnabled) {
        this.glowEl.classList.add('off');
        this.glowEl.classList.remove('climax');
        return;
      }
      this.glowEl.classList.remove('off');
      this.glowEl.classList.toggle('climax', Boolean(climax));
      const spread = climax ? 140 : 96;
      const inner = climax ? 44 : 26;
      this.glowEl.style.boxShadow = `inset 0 0 ${spread}px ${meta.glow}, inset 0 0 ${inner}px ${meta.glow}`;
    }

    _showOrnament(){
      const image=this.anchorEl.querySelector('.ornament-preview');
      clearInterval(this.ornamentTimer);
      if(!image || !ZQ.createRelic || this.host.style.display==='none')return;
      const {id,finish,palette}=this.snapshot.ornament;
      const key=id+'-'+finish;
      try{
        const changed=this.ornamentKey!==key;
        if(!this.mini)this.mini=ZQ.createRelic(id,false,palette,192);
        else if(changed)this.mini.swap(id,false,palette);
        if(!this.mini)return;
        const canvas=this.mini.canvas;
        canvas.className=image.className;
        if (image.classList.contains('ambient-ornament')) {
          canvas.setAttribute('aria-hidden','true');
          canvas.removeAttribute('role');
          canvas.removeAttribute('aria-label');
        } else {
          canvas.removeAttribute('aria-hidden');
          canvas.setAttribute('role','img');
          canvas.setAttribute('aria-label',ZQ.ornaments[id] || id);
        }
        const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(changed){
          this.ornamentKey=key;
          this.ornamentEpoch=performance.now();
        }
        const paint=()=>{
          if(document.hidden || !canvas.isConnected || this.host.style.display==='none')return;
          const t=reduced?0:(performance.now()-this.ornamentEpoch)/1000;
          const jewel=['tsundere','obsession','moon','butterfly'].includes(id);
          this.mini.draw(t,reduced?0:jewel?-.12*Math.sin(t*.91)-.09:Math.sin(t*.91)*.36+(canvas.classList.contains('ambient-ornament')?0:Math.max(0,1-t/.7)**3*1.7));
        };
        image.replaceWith(canvas);
        paint();
        if(!reduced){
          if(changed && !canvas.classList.contains('ambient-ornament'))canvas.animate([{opacity:0,transform:'scale(.65)'},{opacity:1,transform:'scale(1)'}],{duration:380,easing:'ease-out'});
          this.ornamentTimer=setInterval(paint,66);
        }
      }catch{
        this.mini?.canvas.replaceWith(image);
        this.mini?.dispose();
        this.mini=null;
      }
    }

    _chapterLog(room){
      const c=room.arc;
      const labels={active:'진행 중',review:'선택 대기',failed:'미달성',paused:'보류',stopped:'중단',cleared:'완결'};
      const button=(op,label,id=c.id)=>`<button data-action="chapter" data-op="${op}" data-id="${Number(id)}">${label}</button>`;
      const records=arc=>(arc.goals||[]).map(g=>'<blockquote><b><small>'+Number(g.turn)+'턴</small>'+escapeHtml(g.label)+' · '+escapeHtml(g.title)+'</b>'+escapeHtml(g.reason)+'</blockquote>').join('')+arc.marks.map(m=>`<blockquote><b><small>${m.turn}턴</small>${escapeHtml(m.label)}</b>${m.action?'<i>나　'+escapeHtml(m.action)+'</i>':''}“${escapeHtml(m.quote)}”</blockquote>`).join('');
      const history=(room.history||[]).map(h=>`<details><summary>${labels[h.status]} · ${escapeHtml(h.title)}</summary>${records(h)}${['paused','stopped'].includes(h.status)?button('restore','다시 열기',h.id):h.status==='cleared'?button('watch','기념품 보기',h.id):''}</details>`).join('');
      const moon='<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#c9b4ff" d="M11 2a10 10 0 1 0 11 12A9 9 0 0 1 11 2Z"/><path fill="#ffe6a6" d="m17 1 1.3 4L22 6.5l-3.7 1.2L17 12l-1.4-4.3L12 6.5 15.6 5Z"/></svg>';
      const bookmark='<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#eeaec2" d="M5 5q0-3 3-3h8q3 0 3 3v17l-7-5-7 5Z"/><path fill="#fff0dc" d="M12 13C2 6 11 5 12 8c1-3 10-2 0 5"/></svg>';
      const stop=`<div class="chapter-actions">
        ${c.status==='active'?button('pause',moon+'잠시 쉬기'):''}
        <button data-action="check-stop" aria-controls="stop-check" aria-expanded="false">${bookmark}챕터 중단</button>
      </div>
      <div class="stop-check" id="stop-check" hidden>
        <strong>이 챕터를 중단할까요?</strong>
        ${c.status==='review'?'검토 중인 선택은 취소돼요. ':''}자동 판정이 멈춰요. 지금까지의 기록은 남고 나중에 이어갈 수 있어요.
        <div class="chapter-actions"><button data-action="cancel-stop">취소</button>${button('stop','중단 확정')}</div>
      </div>`;
      const summary='<summary>'+(c.status==='active'?'챕터 기록':'이야기 기록')+' <span>'+(c.marks.length+(c.goals?.length||0))+'개</span></summary>';
      let body='';
      if(c.status==='active'){
        body='<details open>'+summary+(records(c)||'<p>새로운 사실이 드러나면 이곳에 남아요.</p>')+stop+'</details>';
      }else if(c.status==='review'){
        const loss=c.candidate.type==='loss';
        body='<details open><summary>이번 장면</summary><blockquote>“'+escapeHtml(c.candidate.quote)+'”</blockquote></details>'+
          (loss?button('confirm','이대로 마무리'):button('move','기존 이야기 보류하고 이동'))+button('continue','계속 이야기하기')+stop;
      }else{
        body=c.marks.length?'<details '+(c.status==='failed'?'open':'')+'>'+summary+records(c)+'</details>':'';
        if(c.status==='cleared')body+=button('watch','기념품 보기');
        if(['paused','stopped'].includes(c.status)){
          body+='<div class="resume-row">'+button('resume','이어가기')+button('next','새 이야기 시작')+'</div>';
          if(c.status==='paused')body+=stop;
        }else body+=button('next','새 이야기 시작');
      }
      return '<div class="chapter-log">'+body+(history?'<details><summary>지난 이야기</summary>'+history+'</details>':'')+'</div>';
    }

    _renderAnchor() {
      const wasVisible = Boolean(this.anchorEl.querySelector('.card'));
      const oldMeter = this.anchorEl.querySelector('.progress-block:not(.earned)');
      const lastGoal = this.anchorEl.querySelector('.current h2')?.textContent;
      const previousFills = Array.from(oldMeter?.querySelectorAll('.segments i') || [], bar => bar.style.width);
      const { room, quest, turnsLeft, urgent, climax, settings } = this.snapshot;
      const themeMeta = THEME_META[visualTheme(this.snapshot)] || THEME_META.custom;
      const pillClasses = ['pill'];
      const compactGoal = !this.isOpen && room.story && (!room.arc || room.arc.status === 'active') && !this.snapshot.waiting;
      if (compactGoal) pillClasses.push('goal-pill');
      if (this.isOpen) pillClasses.push('open');
      if (urgent) pillClasses.push('urgent');
      if (climax) pillClasses.push('climax');
      if (this.pulsePending) pillClasses.push('pulse');

      const statusLabel = this.snapshot.judging?'결과 확인 중':this.snapshot.pending?'이야기 진행 중':this.snapshot.waiting?'연결 대기':room.fromIntro?'작품 소개':compactGoal&&room.goalUpdate?room.goalUpdate.label:room.story?room.turnsUsed+'턴 진행':
        room.status === 'cleared'
          ? 'CLEAR'
          : room.status === 'failed'
          ? '목표 미달'
          : climax
          ? `🔥 한 마디만 더! (${turnsLeft}턴)`
          : `${turnsLeft}턴 남음`;

      const eqHtml = settings.bgmEnabled
        ? '<span class="eq" title="Ambient BGM ON"><span></span><span></span><span></span></span>'
        : '';

      const prefs=this.anchorEl.querySelector('.preferences');
      const section=prefs?.querySelector('details[open]')?.id;
      const focused=prefs?.querySelector(':focus');
      const prefsScroll=prefs?.scrollTop;
      this.anchorEl.innerHTML = `
        <button class="${pillClasses.join(' ')}" data-action="toggle-card" aria-expanded="${this.isOpen}" aria-label="Zeta Quest ${compactGoal?escapeHtml(quest.title)+' · ':''}${this.isOpen ? '접기' : '펼치기'}">
          <span class="pill-icon">${themeMeta.icon}</span>
          <span class="turn-count">${statusLabel}</span>
          <span class="pill-sep">·</span>
          <span class="pill-title">${this.snapshot.waiting?"대화 확인 중":escapeHtml(compactGoal ? quest.title : room.story&&room.arc?room.arc.title:room.fromIntro && this.handlers.onProfile?.()?room.worldGenre||"작품 분석":quest.title)}</span>
          <span class="pill-sep">·</span>
          <span class="pill-metric">${this.snapshot.waiting?"…":room.story&&room.arc?({paused:'보류',review:'선택 대기',failed:'미달성',cleared:'완결',stopped:'중단'}[room.arc.status]||'기록 '+room.arc.marks.length):room.story?"달성 "+(room.completed||0):quest.beats ? room.beats.filter(Boolean).length + "/" + quest.beats.length : room.progress+"%"}</span>
          ${eqHtml}
          <span class="pill-chevron">▾</span>
        </button>
        ${this.isOpen ? this._renderCardHtml() : ''}
      `;
      const nextPrefs=this.anchorEl.querySelector('.preferences');
      if(prefs && nextPrefs){
        if(section) nextPrefs.querySelector('#'+section).open=true;
        if(focused){
          const key=el=>JSON.stringify([el.tagName,el.closest('details')?.id,el.dataset]);
          [...nextPrefs.querySelectorAll('button,select,summary')].find(el=>key(el)===key(focused))?.focus({preventScroll:true});
        }
        nextPrefs.scrollTop=prefsScroll;
      }
      if (!wasVisible && this.isOpen) this.anchorEl.querySelector('.card')?.classList.add('enter');

      if (previousFills.length && lastGoal === quest.title && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.anchorEl.querySelectorAll('.progress-block .segments i').forEach((bar,index) => {
          if (previousFills[index] && previousFills[index] !== bar.style.width) {
            bar.animate([{width:previousFills[index]}, {width:bar.style.width}], {duration:420,easing:'ease-out'});
          }
        });
      }
      this._showOrnament();
      const picker=this.anchorEl.querySelector('[data-ornament]');
      if(picker)picker.onchange=()=>this.handlers.onOrnament('model',picker.value);
      this._bindAnchorEvents();
      const bar = this.anchorEl.querySelector('.bar-prog');
      if (bar && this.lastWidth && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        bar.animate([{width:this.lastWidth},{width:bar.style.width}],{duration:380,easing:'ease-out'});
      }
      this.lastWidth = bar?.style.width;
    }

    _renderCardHtml() {
      if(this.view==='sync'||this.view==='ai'){
        const ai=this.view==='ai';
        const n=this.snapshot.room.observations?.length||0;
        return `<section class="card dashboard connect">
          <div class="connect-head"><div><div class="genre">${ai?'GEMINI  ·  선택 기능':this.snapshot.pending?'상대 답변 대기':n?'최근 답변 '+n+'개 확인':'수동 입력'}</div>
          <h2>${ai?'AI 퀘스트 추천':'대화 연결'}</h2></div>
          <button class="close-connect" data-action="view-main" aria-label="닫기"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 3l10 10M3 13L13 3"/></svg></button></div>
          <form id="zq-sync" autocomplete="off">
            <label for="zq-reply">${ai?'Google에 보낼 내용':'캐릭터의 최근 답변'}</label>
            <textarea id="zq-reply" name="reply" required maxlength="${ai?2400:12000}" placeholder="${ai?'개인정보를 뺀 가상 장면만 입력하세요.':'마지막 대사나 지문을 붙여 넣으세요.'}">${ai?escapeHtml(this.handlers.getContext()):''}</textarea>
            ${ai?'<p>이 칸의 내용만 Google에 전송해요. 무료 등급은 제품 개선에 사용될 수 있어요. 개인·민감 정보는 지워 주세요.</p>':`<details><summary>내 말 추가 <small>선택</small></summary>
            <textarea name="user" maxlength="4000" aria-label="내 말" placeholder="답변 직전에 보낸 말을 입력하세요."></textarea></details>`}
            <div class="connect-note" role="status"></div>
            <button type="submit" disabled></button>
          </form></section>`;
      }
      if (this.view === 'quests') return this._renderQuestsView();
      if (this.view === 'custom') return this._renderCustomView();
      if (this.view === 'settings') return this._renderSettingsView();
      return this._renderMainView();
    }

    _segments(fills, labels) {
      const bars = fills.map(value => `<span><i style="width:${value}%"></i></span>`).join('');
      const captions = labels.map((text,i) => `<span class="${fills[i]===100?'filled':''}">${escapeHtml(text)}</span>`).join('');
      return `<div class="segments" aria-hidden="true">${bars}</div><div class="segment-labels">${captions}</div>`;
    }

    _goalMeter(prog) {
      const {room,pending,judging}=this.snapshot;
      if(room.challenge?.source==='waiting')return '<p>이야기가 더 이어지면 새 목표를 찾아볼게요.</p>';
      const phase=pending?(judging?'결과 확인 중':'이야기가 이어지는 중…'):'퀘스트 진행도';
      const percent=Number.isFinite(prog)?Math.round(prog):0;
      return '<div class="goal-progress">'+phase+'<strong>'+percent+'%</strong></div>'+
        '<div class="quest-meter" role="progressbar" aria-label="현재 퀘스트 진행도" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'">'+
        this._segments([percent],[])+'</div>';
    }

    _showGoalTransition(update) {
      const card=this.anchorEl.querySelector('.current');
      if(!card)return;
      const reveal=()=>{
        if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        for(const node of card.querySelectorAll('.scene h2,.suggestion,.progress-block')){
          node.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'ease-out'});
        }
      };
      if(update.result!=='solved')return reveal();
      const heading=card.querySelector('.scene h2'), meter=card.querySelector('.progress-block');
      const next=heading.textContent;
      const content=document.createDocumentFragment();
      content.append(...meter.childNodes);
      card.classList.add('won');
      heading.textContent=update.title;
      meter.innerHTML='<div class="win-banner"><b>✓</b>퀘스트 달성<small>'+Number(update.turn)+'턴</small></div><div class="win-track"></div>';
      if(update.reason){
        const reason=document.createElement('p');
        reason.textContent=update.reason;
        meter.append(reason);
      }
      setTimeout(()=>{
        if(!card.isConnected)return;
        card.classList.remove('won');
        heading.textContent=next;
        meter.replaceChildren(content);
        reveal();
      },2200);
    }

    showGoalComplete(previous) {
      const meter = this.anchorEl.querySelector('.current .progress-block');
      if (!meter || !previous?.quest?.title) return;
      const paired = previous.room.aiCriteria?.length === 2;
      const next = document.createDocumentFragment();
      next.append(...meter.childNodes);
      meter.classList.add('earned');
      meter.innerHTML = `<div class="goal-progress">이전 목표 달성<strong>${paired?'2 / 2':'100%'}</strong></div>
        ${this._segments(paired?[100,100]:[100],[])}<p>${escapeHtml(previous.quest.title)}</p>`;
      setTimeout(() => {
        if (!meter.isConnected) return;
        meter.classList.remove('earned');
        meter.replaceChildren(next);
      }, 1800);
    }

    _activeChapter({title, chapterIcon, log, status, prog, vitalsList, errNote}) {
      const {room, quest, pending, trophyCount} = this.snapshot;
      const arc = room.arc;
      const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
      const shuffle = icon('M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c1.8 0 3.1-1.6 4.4-3.6M14 9c1.4-2 2.5-3 4-3h3m-3-3 3 3-3 3');
      const charm = art => `<svg aria-hidden="true" viewBox="0 0 24 24">${art}</svg>`;
      const lens = charm(`<path d="m15 15 5 5" stroke="#dfa067" stroke-width="4"/><circle cx="10" cy="10" r="7.5" fill="#584367" stroke="#ffcf82"/><path d="M10 4.5Q11 9 15 10Q11 11 10 15Q9 11 5 10Q9 9 10 4.5" fill="#ffedab" stroke="none"/><path d="M20 3v4m-2-2h4" stroke="#ffe8b5"/>`);
      const challenge=room.challenge;
      const hint=challenge?.source==='waiting'?'':challenge?.pattern?room.aiHint:prog<50?quest.hints?.[0]:'';
      const level=challenge?.level==='심화'?'★★★ 심화':'★★☆ 도전';
      const objective=room.aiCriteria?.[0];
      const clues=(objective&&objective!==title?'<p class="outcome">'+escapeHtml(objective)+'</p>':'')+
        (hint&&hint!==title&&hint!==objective?'<p>'+escapeHtml(hint)+'</p>':'')+
        (challenge?.stalled>=2&&challenge.extra?'<details class="clues"><summary>추가 단서 보기</summary><p>'+escapeHtml(challenge.extra)+'</p></details>':'');
      const book=charm(`<rect x="4" y="3" width="16" height="18" rx="3" fill="#8765b6" stroke="#dfc4ff"/><path d="M19 17H7q-4 0-2 3h14" fill="#fff2df" stroke="#dfc4ff"/><path d="M8 4v12" stroke="#c6a2ef"/><path d="M14 14C6 9 12 6 14 9C16 6 22 9 14 14M14 18h3v5l-1.5-1.5L14 23Z" fill="#ffbfda" stroke="none"/>`);
      const sliders=charm(`<path d="M3 7h18M3 17h18" stroke="#a6dfed" stroke-width="2"/><path d="M4 7V3l3 1.7h2L12 3v4a4 4 0 0 1-8 0Z" fill="#97daea" stroke="#cff8ff"/><path d="M6.6 7v.6m2.8-.6v.6" stroke="#334062"/><circle cx="16" cy="17" r="3.5" fill="#ffacc3" stroke="#ffdae6"/>`);
      const count=arc ? arc.marks.length+(arc.goals?.length||0) : room.completed||0;
      const previous = !pending && (room.goalUpdate || /^(이전 목표|목표 변경)/.test(status));
      const shortQuote=!pending&&!room.aiReason&&room.aiChosen&&room.aiAnchor&&room.aiAnchor.trim().length<7;
      const reason=shortQuote ? (prog>0?'목표에 한 걸음 가까워졌어요. 다음 반응을 살펴보세요.':'다음 대화에서 어떤 반응이 나오는지 살펴보세요.')
        : (!arc || pending || room.aiReason || room.aiAnchor || room.attempts)
        ? status : '다음 답변에서 목표 행동과 상대의 반응을 확인해요.';
      const chapter = arc?.marks.length ? arc.title : '새로운 이야기';
      return `<div class="card dashboard story chapter current" data-phase="active">
        <div class="goal-head">
          <span>${arc?'CH. '+String(arc.id).padStart(2,'0')+'　'+escapeHtml(chapter):room.fromIntro?'첫 장면 준비 중':'장면 퀘스트'}</span>
          <button data-action="reroll" ${pending?'disabled':''}>${shuffle}다른 목표</button>
        </div>
        <header class="scene">${chapterIcon}${challenge?.pattern?`<div class="challenge-line"><span>${level}</span>${escapeHtml(challenge.pattern)}</div>`:''}<h2>${escapeHtml(title)}</h2></header>
        <div class="progress-block" role="status">${this._goalMeter(prog)}</div>
        <section class="turn-note" aria-label="이번 대화">
          <h3>${icon('M20 11a8 8 0 0 1-8 8H9l-5 2 1-6a8 8 0 1 1 15-4ZM9 11h.1m3 0h.1m3 0h.1')}이번 대화</h3>
          <div class="vitals" aria-label="관계 수치">${vitalsList}</div>
          <p>${escapeHtml(previous ? '새 목표에 대한 첫 반응을 기다려요.' : reason)}</p>
        </section>
        ${errNote?'<div class="story-note">'+escapeHtml(errNote)+'</div>':''}
        <div class="quest-tools">
          ${clues?`<button data-action="quest-clues" aria-expanded="false" aria-controls="quest-clues" title="목표와 단서">${lens}힌트 살짝</button>`:''}
          <button data-action="quest-records" aria-expanded="false" aria-controls="quest-records" title="이야기 기록과 이전 목표 결과">${book}이야기책 <small>${count}</small></button>
          <button data-action="view-settings" title="음악 · 효과음 · AI 설정">${sliders}내 설정</button>
        </div>
        <div class="quest-extra clues" id="quest-clues" hidden>${clues}</div>
        <div class="quest-extra" id="quest-records" hidden>
        ${previous?`<section class="feedback" aria-label="이전 목표 결과">
          <h3 class="${room.goalUpdate?.result==='solved'?'win-label':''}">${room.goalUpdate?escapeHtml((room.goalUpdate.result==='solved'?'✓ 달성':room.goalUpdate.label)+' · '+room.goalUpdate.title):'이전 목표 결과'}</h3>
          <p>${escapeHtml(room.goalUpdate?.reason||reason)}</p>
        </section>`:''}
        ${log||'<p>지금까지 달성한 목표 '+count+'개</p>'}
        ${trophyCount?'<button data-action="shelf">전시실</button>':''}
        </div>
      </div>`;
    }

    _renderMainView() {
      const { room, quest, climax, activeHint, settings } = this.snapshot;
      const moodMeta = MOOD_META[room.mood] || MOOD_META.neutral;
      const active = room.status === 'active';
      const score = key => room.known?.[key] ? room[key] : '—';
      const canExtend = room.status === 'failed' && !room.extended;
      if(room.status==='failed' && this.snapshot.nextQuest){
        const follow=this.snapshot.nextQuest;
        const achieved=quest.beats?.filter((_,i)=>room.beats[i]).map(([name])=>name);
        const summary=achieved?.length ? '완료한 목표 · '+achieved.join(' · ') :
          quest.beats ? '정해진 턴 안에 목표를 달성하지 못했어요.' : '목표까지 '+(quest.clearThreshold-room.progress)+'%p 남았어요.';
        return `<div class="card dashboard missed">
          <div role="status"><div class="genre">퀘스트 실패 · ${room.turnsUsed}턴 종료</div>
          <h2>${escapeHtml(quest.title)}</h2><div class="objective">${escapeHtml(summary)}</div></div>
          <div class="guide"><strong>다음 제안 · ${follow.maxTurns}턴 · ${escapeHtml(follow.title)}</strong>${escapeHtml(follow.hints[0])}</div>
          <footer><button data-action="${canExtend?'extend':'retry'}">${canExtend?'+2턴 연장':'다시 도전'}</button>
          <button class="play" data-action="next-chapter">다음 목표 시작</button></footer>
          <div class="quest-links"><button data-action="preview-failure">실패 연출 보기</button><button data-action="toggle-card">대화만 계속</button></div>
        </div>`;
      }
      const prompts = {
        obsession: '“지금은 나가야 해. 문을 열어 주겠어?”',
        tsundere: '“아까 내 우산, 네가 챙겨 준 거지?”',
        ropan: '“검을 내릴게요. 제안을 하나 해도 될까요?”'
      };
      const theme = Object.hasOwn(THEME_META, quest.theme) ? quest.theme : 'custom';
      const path = 'assets/' + (this.snapshot.ornament?.id || theme) + '.webp';
      const artwork = window.chrome?.runtime?.getURL?.(path) || '../' + path;
      if(active && room.fromIntro && this.handlers.onProfile?.()){
        return `<div class="card dashboard"><header class="scene"><img class="ornament-preview" src="${artwork}" alt="">
        <div class="genre">작품 소개 · 세계관</div><h2>${escapeHtml(room.worldGenre||'자유 대화')}</h2>
        <div class="objective">대화를 시작하면 첫 장면에 맞는 퀘스트가 열려요.</div></header></div>`;
      }
      if(active && (room.story || this.snapshot.waiting)){
        const waiting=this.snapshot.waiting && !this.snapshot.pending;
        const arc=room.arc;
        const blocked=arc&&arc.status!=='active';
        const title=waiting?'대화 확인 중':blocked?arc.title:quest.title;
        const log=arc?this._chapterLog(room):'';
        const phase=arc?.status;
        const stateText={paused:'잠시 쉬는 중',review:'선택 대기',failed:'미달성',stopped:'중단한 이야기',cleared:'챕터 완결'};
        const message=blocked?arc.notice||({
          paused:'이어가기를 누르면 다음 대화부터 기록해요.',
          stopped:'지금까지의 기록은 남아 있어요.',
          review:arc.candidate?.type==='loss'?'여기서 이야기를 마무리할까요?':'다른 이야기로 옮길까요?',
          failed:'마지막 순간을 기록으로 남겼어요.',
          cleared:'“'+arc.marks.at(-1)?.quote+'”'
        })[phase]:'';
        const emblem=({paused:'moon',stopped:'hourglass',review:'compass',failed:'nocturne',cleared:this.snapshot.chapterArt||this.snapshot.ornament.id})[phase]||'star';
        const prop = phase === 'active' ? ZQ.storyManager.chapterProp(arc) : null;
        const art = prop?.id || (blocked ? emblem : null);
        const emblemPath = art && 'assets/' + art + '.webp';
        const chapterIcon = art ? '<img class="emblem" src="'+(window.chrome?.runtime?.getURL?.(emblemPath)||'../'+emblemPath)+'" alt="">' : '';
        const meter=this.handlers?.getMeter?.()||{};
        const ext=Boolean(window.chrome?.runtime?.id);
        const errNote=ext&&settings.autoAI&&!this.snapshot.pending&&meter.lastError?({offline:'로컬 AI 서버 미연결 (node scripts/gemini.cjs)',limit:'AI 호출 한도 초과 · 로컬 판정 중',config:'Gemini 키 설정 확인 필요',service:'AI 요청 처리 실패',timeout:'AI 응답 시간 초과',format:'AI 응답 형식 오류',evidence:'판정 근거를 원문에서 확인하지 못했어요.'}[meter.lastError]):'';
        const prog = Math.max(0, Math.min(100, room.progress ?? 0));
        const status=waiting?'최근 답변을 아직 읽지 못했어요.':this.snapshot.judging?'이번 선택으로 달라진 점을 살펴보고 있어요.':this.snapshot.pending?'내 선택에 어떤 반응이 돌아올까요?':room.fromIntro?'첫 장면이 보이면 목표를 맞춰요.':room.aiReason?room.aiReason:room.aiChosen&&room.aiAnchor?'“'+room.aiAnchor+'”':room.lastCommentary?.startsWith('세 번의 답변')?'단서가 없어 새 목표를 추천했어요.':quest.goal;
        const objective = message || status;
        const vitalsList=room.aiStats?.length
          ? room.aiStats.map(s=>{
            const delta=!this.snapshot.pending&&room.goalUpdate?.result==='solved'&&room.statDeltas?.find(d=>d.label===s.label)?.delta;
            const gain=Number.isFinite(delta)&&delta>0?'<i class="gain">+'+delta+'</i>':'';
            return '<span>'+escapeHtml(s.label)+' <b>'+escapeHtml(s.value)+'</b>'+gain+'</span>';
          }).join('')
          : (THEME_META[visualTheme(this.snapshot)]?.stats||[['호감','affection'],['긴장','tension']]).map(([label,key])=>`<span>${escapeHtml(label)} <b>${score(key)}</b></span>`).join('');
        if (!blocked && !waiting) {
          const decoration = chapterIcon || '<img class="emblem ornament-preview ambient-ornament" src="'+artwork+'" alt="">';
          return this._activeChapter({title, chapterIcon:decoration, log, status, prog, vitalsList, errNote});
        }
        return `<div class="card dashboard story chapter" data-phase="${escapeHtml(phase||'waiting')}">
          <header class="scene">${chapterIcon}
            <div class="genre">${arc?'CH. '+String(arc.id).padStart(2,'0')+' · '+stateText[phase]:'장면 준비 중'}</div>
            <h2>${escapeHtml(title)}</h2><div class="objective">${escapeHtml(objective)}</div>
          </header>
          ${log}
          <footer><button data-action="view-settings">내 설정</button></footer>
        </div>`;
      }
      const suggestion = activeHint || (quest.beats && quest.hints[0]) || prompts[quest.baseTheme || theme] || quest.hints?.[0] || quest.goal;
      const guide = this.snapshot.pending ? '답변을 기다리는 중이에요.' : room.turnsUsed ? room.lastCommentary : suggestion;
      const label = this.snapshot.pending ? '내 말 반영 중' : room.turnsUsed ? '이번 반응' : '첫마디 추천';
      const progress = Math.min(100, 100 * room.progress / quest.clearThreshold);
      const next = quest.beats ? '다음 행동' : climax ? '클리어까지 ' + (quest.clearThreshold-room.progress) + '점' : '이렇게 말해볼까요?';
      return `
        <div class="card dashboard">
          <header class="scene">
            <img class="ornament-preview" src="${artwork}" alt="">
            <div class="genre">${room.autoRecommended?'자동 · ':''}${escapeHtml(quest.genre)}</div>
            <h2>${escapeHtml(quest.title)}</h2>
            ${quest.beats ? '' : '<div class="objective">'+escapeHtml(quest.goal.replace(/^\d+턴 안에 /,''))+'</div>'}
          </header>
          <div class="meter">
            <div class="reading"><span>${escapeHtml(quest.beats?'달성 조건':quest.secondaryLabel || '진행도')}</span>
              ${quest.beats ? "<b>"+room.beats.filter(Boolean).length+" / "+quest.beats.length+"</b>" : "<b>"+room.progress+"</b><small>/ "+quest.clearThreshold+"점</small>"}</div>
            ${quest.beats ? this._segments(quest.beats.map((_,i)=>room.beats[i]?100:0),quest.beats.map(([name])=>name)) : `<div class="bar-track"><div class="bar-fill bar-prog" style="width:${progress}%"></div></div>`}
            <div class="vitals"><span><i style="background:${moodMeta.dot}"></i>${moodMeta.label}</span>
              <span>호감 <b>${score('affection')}</b></span><span>긴장 <b>${score('tension')}</b></span>
            </div>
          </div>
          <div class="estimates"><span>설렘 ${score('flutter')}</span><span>${room.observations?.length ? '최근 답변 '+room.observations.length+'개 기반 추정' : '대화 단서 기다리는 중'}</span></div>
          <div class="guide"><strong>${label}</strong>${escapeHtml(guide)}
            ${active && !this.snapshot.pending && (activeHint || climax) && room.turnsUsed ? '<div><strong>'+next+'</strong>'+escapeHtml(activeHint || quest.hints?.[room.turnsUsed % quest.hints.length] || suggestion)+'</div>' : ''}
            ${!active ? '<div><strong>'+(room.status==='cleared' ? room.turnsUsed+'턴 만에 성공' : quest.beats ? '남은 목표 '+(quest.beats.length-room.beats.filter(Boolean).length)+'개' : '목표까지 '+(quest.clearThreshold-room.progress)+'점 부족')+'</strong></div>' : ''}
          </div>
          ${this.snapshot.nextQuest ? '<button data-action="next-chapter">다음 퀘스트 · '+escapeHtml(this.snapshot.nextQuest.title)+'</button>' : ""}
          <nav aria-label="장면 연출과 퀘스트">
            <button data-action="preview-success">◇ 성공 연출</button>
            <button data-action="preview-failure">◇ 실패 연출</button>
            <button data-action="view-quests">퀘스트 변경</button>
          </nav>
          <footer>
            <button class="sound-switch" data-action="toggle-bgm" aria-pressed="${settings.bgmEnabled}"><span>♫ 음악</span><b>${settings.bgmEnabled?'ON':'OFF'}</b></button>
            <button class="sound-switch" data-action="toggle-sfx" aria-pressed="${settings.sfxEnabled}"><span>♬ 효과음</span><b>${settings.sfxEnabled?'ON':'OFF'}</b></button>
            <button data-action="view-settings">설정</button>
            <button class="play" data-action="${active?'demo-turn':canExtend?'extend':'retry'}">${active?'▶ 데모 1턴':canExtend?'+2턴 연장':'다시 도전'}</button>
          </footer>
        </div>
      `;
    }

    _renderQuestsView() {
      const { allQuests, quest, achievements } = this.snapshot;
      const achMap = new Map(achievements.map((a) => [a.questId, a]));

      const itemsHtml = allQuests
        .map((q) => {
          const ach = achMap.get(q.id);
          const tMeta = THEME_META[q.id] || THEME_META[q.theme] || THEME_META.custom;
          const badge = ach
            ? `<span style="color:#34D399;font-size:10.5px;">🏆 ${ach.bestTurns}턴 클리어</span>`
            : `<span style="color:#9CA3AF;font-size:10.5px;">${tMeta.label} · ${q.maxTurns}턴</span>`;
          return `
            <button class="quest-item ${q.id === quest.id ? 'selected' : ''}" data-action="select-quest" data-quest-id="${escapeHtml(q.id)}">
              <div class="quest-item-title">
                <span><span class="swatch" style="background:${tMeta.swatch}"></span>[${escapeHtml(q.genre)}] ${escapeHtml(q.title)}</span>
                ${badge}
              </div>
              <div class="quest-item-goal">${escapeHtml(q.goal)}</div>
            </button>
          `;
        })
        .join('');

      return `
        <div class="card">
          <div class="sub-head">
            <span>장르 테마 & 업적 (${achievements.length}개 클리어)</span>
            <button class="btn" data-action="view-main">닫기</button>
          </div>
          <button class="btn" data-action="story-mode">장면 선택으로 전환 · 턴 제한 없음</button>
          <button class="btn" data-action="auto-quest">현재 대화로 다시 추천 · 변경 시 턴 초기화</button>
          <div class="quest-list">${itemsHtml}</div>
        </div>
      `;
    }

    _renderCustomView() {
      return `
        <div class="card">
          <div class="sub-head">
            <span>커스텀 퀘스트 추가</span>
            <button class="btn" data-action="view-main">취소</button>
          </div>
          <form class="form" id="zq-custom-form">
            <div class="field">
              <label>퀘스트 제목</label>
              <input name="title" placeholder="예: 소꿉친구 고백 끌어내기" required />
            </div>
            <div class="field">
              <label>목표 설명 (1줄)</label>
              <input name="goal" placeholder="예: 5턴 안에 진심 고백 듣기" />
            </div>
            <div class="field">
              <label>핵심 감지 키워드 (쉼표로 구분)</label>
              <input name="keywords" placeholder="예: 좋아해, 진심, 처음부터, 고백" />
            </div>
            <div class="field">
              <label>제한 턴 수 (2~15턴)</label>
              <input name="maxTurns" type="number" min="2" max="15" value="5" />
            </div>
            <button type="submit" class="btn primary">커스텀 퀘스트 시작</button>
          </form>
        </div>
      `;
    }

    _renderSettingsView() {
      const { settings } = this.snapshot;
      const meter=this.handlers?.getMeter?.();
      const cost=(i,o)=>((i*.30+o*2.50)*1400/1e6).toFixed(2);
      const toggle=(action,label,symbol,on,note='')=>`
        <button class="pref-switch" role="switch" aria-checked="${!!on}" data-action="toggle-${action}">
          <b aria-hidden="true">${symbol}</b>${label}${note?'<small>'+note+'</small>':''}<i aria-hidden="true"></i>
        </button>`;
      const {design,ornament}=this.snapshot;
      const themeOptions=[['auto','자동',this.snapshot.quest.baseTheme],['tsundere','로켓'],['obsession','하트'],['ropan','왕관'],['custom','프리즘'],['lantern','등불'],['compass','나침반'],...Object.entries(THEME_META).filter(([key])=>ZQ.themes.artwork({quest:{id:key}})).map(([key,meta])=>[key,meta.label.split(' · ')[0]])];
      const themeName=themeOptions.find(([id])=>id===design)?.[1];
      return `
        <div class="card preferences">
          <div class="sub-head">
            <span>내 설정</span>
            <button class="btn" data-action="view-main">닫기</button>
          </div>
          <div class="pref-group">
            ${toggle('bgm','배경 음악','♫',settings.bgmEnabled,'새로 열면 켜져요')}
            ${toggle('sfx','효과음','♪',settings.sfxEnabled)}
            ${toggle('glow','화면 가장자리 빛','✧',settings.glowEnabled)}
          </div>
          ${window.chrome?.runtime?.id?`<div class="pref-group">
            <div>
              ${toggle('ai','자동 AI 판정','✦',settings.autoAI)}
              <p class="pref-note">켜면 입장과 답변 완료 시 소개 또는 요약과 최근 대화 일부를 Google에 보내요. 요금이 발생할 수 있고 무료 등급에서는 제품 개선에 쓰일 수 있어요.</p>
            </div>
            <details name="prefs" id="pref-usage"><summary>AI 사용량<small>이 탭 · ${meter.requests}회 측정</small></summary>
              <div class="guide">연결에 실패하면 로컬로 진행해요.<br>이 탭 · 측정 ${meter.requests}회 · 재사용 ${meter.reused}회 · 미확인 ${meter.unknown}회<br>입력 ${meter.input} / 출력 ${meter.output} (추론 ${meter.thinking} 포함)<br>유료 환산 약 ${cost(meter.input,meter.output)}원 · $1 = 1,400원<br>속도 · 첫 표시 ${meter.timings?.firstReadyMs!=null?meter.timings.firstReadyMs+'ms':'—'} · AI 입장 ${meter.timings?.openingAiMs!=null?meter.timings.openingAiMs+'ms':'—'} · AI 턴 ${meter.timings?.turnAiMs!=null?meter.timings.turnAiMs+'ms':'—'} · 전체 턴 ${meter.timings?.lastTurnMs!=null?meter.timings.lastTurnMs+'ms':'—'}
          <div class="usage-list">최근 요청별 사용량<br>${meter.history.map(r=>r.kind+(r.ms!=null?' ('+r.ms+'ms)':'')+' · '+(r.cached?'재사용 · 0원':r.known?'입력 '+r.input+' / 출력 '+r.output+' (추론 '+(r.thinking??'미확인')+') · '+cost(r.input,r.output)+'원':'미확인')).join('<br>')||'아직 요청이 없어요.'}</div></div>
            </details>
          </div>`:''}
          <div class="pref-group">
            <details name="prefs" id="pref-theme" class="design-choice">
              <summary>장면 테마<small>${escapeHtml(themeName || '자동')}</small></summary>
              <div>화면과 배경 음악이 함께 바뀌어요.</div>
            <div class="design-grid">
              ${themeOptions.map(([id,label,base])=>{
                const meta=THEME_META[base||id] || THEME_META.custom;
                const selected=(this.snapshot.design || 'auto')===id;
                return `<button class="btn" data-action="design" data-design="${id}" aria-pressed="${selected}" style="--pick:${meta.swatch}"><span>${meta.icon}</span>${label}</button>`;
              }).join('')}
            </div>
            </details>
            <details name="prefs" id="pref-item" class="design-choice">
              <summary>소품과 색상<small>${escapeHtml(ZQ.ornaments[ornament.model] || '자동')}</small></summary>
            <div class="ornament-editor">
              <img class="ornament-preview" alt="" src="${window.chrome?.runtime?.getURL?.('assets/'+this.snapshot.ornament.id+'.webp') || '../assets/'+this.snapshot.ornament.id+'.webp'}">
              <label>3D 소품<select data-ornament="model">
                ${Object.entries({auto:'자동',...ZQ.ornaments}).map(([id,name])=>`<option value="${id}" ${this.snapshot.ornament.model===id?'selected':''}>${name}</option>`).join('')}
              </select></label>
              <div class="finishes" role="group" aria-label="소품 색상">
                ${Object.entries({auto:['원색'],...ZQ.finishes}).map(([id,[name,metal,gem]])=>`<button title="${name}" aria-label="${name}" aria-pressed="${this.snapshot.ornament.finish===id}" data-action="finish" data-finish="${id}" style="background:${metal?'linear-gradient(135deg,#'+metal.toString(16).padStart(6,'0')+' 38%,#'+gem.toString(16).padStart(6,'0')+' 40%)':'#302e3b'}">${metal?'':'↺'}</button>`).join('')}
              </div>
            </div>
            <div class="design-grid jewel-grid" role="group" aria-label="보석 소품 빠른 선택">
              ${['tsundere','obsession','moon','butterfly'].map(id=>`<button class="btn" data-action="jewel" data-model="${id}" aria-pressed="${this.snapshot.ornament.model===id}"><img alt="" src="${window.chrome?.runtime?.getURL?.('assets/'+id+'.webp') || '../assets/'+id+'.webp'}">${ZQ.ornaments[id]}</button>`).join('')}
            </div>
            <div>소품과 색은 음악에 영향을 주지 않아요. 공유 영상은 기본색으로 저장돼요.</div>
            </details>
            <details name="prefs" id="pref-more">
              <summary>더 보기<small>엔딩 음악 · 퀘스트</small></summary>
          <div class="genre">엔딩 음악 미리 듣기 · ${this.handlers?.getEndingLabel?.() || '현재 장면'}</div>
          <div class="quest-links"><button class="btn" data-action="listen" data-track="cleared">▷ 성공</button><button class="btn" data-action="listen" data-track="failed">▷ 실패</button><button class="btn" data-action="listen" data-track="stop">정지</button></div>
          <div class="quest-links">
          <button class="btn" data-action="view-quests">퀘스트 변경</button>
          ${this.snapshot.trophyCount?'<button class="btn" data-action="shelf">트로피 전시실 열기</button>':''}
          </div>
            </details>
          </div>
        </div>
      `;
    }

    _showToast(type) {
      if (this.toastTimer) clearTimeout(this.toastTimer);
      const { quest, room } = this.snapshot;

      if (type === 'clear') {
        const mvp = room.mvpTurn
          ? `결정적 한 마디: "${escapeHtml(room.mvpTurn.userText)}"`
          : '완벽한 롤플레이였습니다!';
        this.toastWrapEl.innerHTML = `
          <div class="toast">
            <div>
              <div class="toast-title">🏆 QUEST CLEAR · "${escapeHtml(quest.title)}" (${room.turnsUsed}턴)</div>
              <div class="toast-sub">${mvp}</div>
            </div>
            <div class="toast-btns">
              <button class="btn copy" data-toast-action="copy">#맛제타 복사</button>
              <button class="btn" data-toast-action="next">${this.snapshot.nextQuest ? "다음 · "+escapeHtml(this.snapshot.nextQuest.title) : "다른 테마"}</button>
            </div>
          </div>
        `;
      } else {
        this.toastWrapEl.innerHTML = `
          <div class="toast fail">
            <div>
              <div class="toast-title">⏳ TIME OVER — "${escapeHtml(quest.title)}"</div>
              <div class="toast-sub">다른 전략이나 *행동 지문*으로 다시 도전해 보세요.</div>
            </div>
            <div class="toast-btns">
              <button class="btn" data-toast-action="retry">재도전</button>
            </div>
          </div>
        `;
      }

      this.toastWrapEl.querySelectorAll('[data-toast-action]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const action = btn.getAttribute('data-toast-action');
          if (action === 'copy') {
            await copyToClipboard(this.snapshot.shareText);
            btn.textContent = '✓ 복사됨!';
            this.copiedFlag = true;
            this._renderAnchor();
            return;
          }
          this.toastWrapEl.innerHTML = '';
          if (action === 'retry') this.handlers.onRetry();
          if (action === 'next') {
            if (this.snapshot.nextQuest) return this.handlers.onNext();
            this.isOpen = true;
            this.view = 'quests';
            this._renderAnchor();
          }
        });
      });

      this.toastTimer = setTimeout(() => {
        this.toastWrapEl.innerHTML = '';
      }, 4500);
    }

    _bindAnchorEvents() {
      const sync=this.anchorEl.querySelector('#zq-sync');
      if(sync){
        const ai=this.view==='ai',btn=sync.querySelector('button'),note=sync.querySelector('[role=status]');
        const extra=sync.querySelector('details');
        const user=()=>extra?.open?sync.elements.user.value.trim():'';
        const update=()=>{
          btn.disabled=!sync.elements.reply.value.trim();
          btn.textContent=ai?'Google에 보내고 추천받기':user()?'1턴 기록하기':'장면 업데이트';
          note.textContent=ai?'로컬 연결 서버가 필요해요.':user()?'내 말과 답변을 한 턴으로 기록해요.':'기기에서만 분석해요. 턴 수는 그대로예요.';
        };
        sync.oninput=update;
        if(extra)extra.ontoggle=update;
        update();
        sync.onsubmit=async e=>{
          e.preventDefault();
          const reply=sync.elements.reply.value.trim();
          if(!reply||sync.dataset.busy)return;
          if(ai){
            sync.dataset.busy='1';btn.disabled=true;sync.elements.reply.readOnly=true;
            btn.textContent='추천을 받고 있어요…';
            const error=await this.handlers.onAI(reply,()=>sync.isConnected);
            if(!sync.isConnected)return;
            if(error){
              delete sync.dataset.busy;sync.elements.reply.readOnly=false;update();
              note.textContent=error;return;
            }
            this.view='main';this._renderAnchor();return;
          }
          this.view='main';
          this.handlers.onManual(reply,user());
        };
      }
      this.anchorEl.querySelectorAll('[data-action]').forEach((el) => {
        el.addEventListener('click', async (e) => {
          const action = el.getAttribute('data-action');
          if(action==='quest-clues'||action==='quest-records'){
            const expand=el.getAttribute('aria-expanded')!=='true';
            for(const button of this.anchorEl.querySelectorAll('.quest-tools [aria-controls]')){
              const open=button===el&&expand;
              button.setAttribute('aria-expanded',String(open));
              this.anchorEl.querySelector('#'+button.getAttribute('aria-controls')).hidden=!open;
            }
          } else if(action==='check-stop'||action==='cancel-stop'){
            const check=this.anchorEl.querySelector('#stop-check');
            const trigger=this.anchorEl.querySelector('[data-action=check-stop]');
            const open=action==='check-stop' && check.hidden;
            check.hidden=!open;
            trigger.setAttribute('aria-expanded',String(open));
            (open?check.querySelector('[data-action=cancel-stop]'):trigger).focus({preventScroll:true});
            (open?check:trigger).scrollIntoView({block:'nearest'});
          } else if (action === 'chapter') {
            this.handlers.onChapter(el.dataset.op,Number(el.dataset.id));
          } else if (action === 'toggle-card') {
            this.isOpen = !this.isOpen;
            if (!this.isOpen) this.view = 'main';
            this._renderAnchor();
          } else if (action === 'view-main') {
            this.view = 'main';
            this._renderAnchor();
          } else if (action === 'view-quests') {
            this.view = 'quests';
            this._renderAnchor();
          } else if (action === 'view-custom') {
            this.view = 'custom';
            this._renderAnchor();
          } else if (action === 'view-settings') {
            this.view = 'settings';
            this._renderAnchor();
          } else if (action === 'jewel') {
            this.handlers.onOrnament('model',el.dataset.model);
          } else if (action === 'finish') {
            this.handlers.onOrnament('finish',el.dataset.finish);
          } else if (action === 'design') {
            this.handlers.onDesign(el.dataset.design);
          } else if(action==='goal'){
            this.handlers.onGoal(el.dataset.goal);
          } else if(action==='story-mode'){
            this.view='main';
            this.handlers.onStory();
           } else if(action==='reroll'){
            this.handlers.onReroll();
          } else if(action==='shelf'){
            this.handlers.onShelf();
          } else if(action==='toggle-ai'){
            this.handlers.onToggleAI();
          } else if(action==='listen'){
            this.handlers.onListen(el.dataset.track);
          } else if(action==='ask-ai'){
            this.view='ai';this._renderAnchor();
          } else if(action==='sync-chat'){
            this.view='sync';
            this._renderAnchor();
          } else if (action === 'auto-quest') {
            this.view='main';
            this.handlers.onAuto();
          } else if (action === 'select-quest') {
            const id = el.getAttribute('data-quest-id');
            this.view = 'main';
            this.handlers.onSelectQuest(id);
          } else if (action === 'preview-success' || action === 'preview-failure') {
            this.handlers.onOpenStudio(true, action === 'preview-success' ? 'cleared' : 'failed');
          } else if (action === 'open-studio') {
            this.handlers.onOpenStudio(true);
          } else if (action === 'open-studio-preview') {
            this.handlers.onOpenStudio(false);
          } else if (action === 'copy-matzeta') {
            await copyToClipboard(this.snapshot.shareText);
            this.copiedFlag = true;
            this._renderAnchor();
          } else if (action === 'next-chapter') {
            this.handlers.onNext();
          } else if (action === 'extend') {
            this.handlers.onExtend();
          } else if (action === 'retry') {
            this.handlers.onRetry();
          } else if (action === 'demo-turn') {
            this.handlers.onDemoTurn();
          } else if (action === 'toggle-bgm') {
            this.handlers.onToggleBgm();
          } else if (action === 'toggle-sfx') {
            this.handlers.onToggleSfx();
          } else if (action === 'toggle-glow') {
            this.handlers.onToggleGlow();
          }
          e.stopPropagation();
        });
      });

      const customForm = this.anchorEl.querySelector('#zq-custom-form');
      if (customForm) {
        customForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(customForm);
          this.view = 'main';
          this.handlers.onAddCustomQuest({
            title: fd.get('title'),
            goal: fd.get('goal'),
            keywords: fd.get('keywords'),
            maxTurns: fd.get('maxTurns')
          });
        });
      }


    }
  }

  ZQ.HudUI = HudUI;
})(typeof window !== 'undefined' ? window : globalThis);
