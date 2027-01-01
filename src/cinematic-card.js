/**
 * cinematic-card.js
 * Zeta Quest 시네마틱 연출 & '#맛제타' 3D 홀로그래픽 포토카드 + 장르별 엔딩 영상.
 *
 * 외부 API / 외부 영상 서버 / 유료 리소스 0개 — 100% 브라우저 내장 기술:
 * 1) Turn Impact Ribbon: 츤데레 갭·집착 스위치·파멸 플래그 완화 시 상단 중앙 비주얼노벨 스타일 임팩트 리본
 * 2) Full-Screen Cutscene: 실시간 3D 장식에서 포토카드로 연결
 * 3) Center 3D Holographic Photocard Modal: 마우스 3D 틸트 + 홀로그래픽 포일 반사 프리뷰
 * 4) 1-Click Export 3종: 고화질 PNG 저장 / 클립보드 이미지 복사 / 원본 MP4 저장 및 공유
 */
(function (root) {
  'use strict';

  const ZQ = (root.ZetaQuest = root.ZetaQuest || {});

  function outcomeArt(snapshot) {
    const {quest,room}=snapshot;
    const art=ZQ.themes.artwork(snapshot) || THEME_ART[quest.theme] || THEME_ART.custom;
    if (room.status === 'cleared') return quest.beats
      ? {...art,headline:'CHAPTER CLEAR',stamp:'COMPLETE',subline:quest.goal} : {...art,subline:quest.title+" 완료",headline:"QUEST CLEAR",stamp:"COMPLETE"};
    if (room.status === 'active') return {...art,headline:'IN PROGRESS',stamp:'PREVIEW',subline:'진행 중'};
    const ending={tsundere:'시들어 버린 마음',obsession:'닿지 못한 마음',ropan:'파멸의 예언'};
    return {...art,particleType:({ropan:'snow',tsundere:'rain',obsession:'coal'})[quest.theme] || 'ash',headline:'BAD ENDING',stamp:'BAD ENDING',subline:room.story?'이번 장면은 여기까지':quest.beats ? '다음 기회에 다시 도전' : ending[quest.baseTheme || quest.theme] || '시간 종료'};
  }

  const THEME_ART = {
    tsundere: {
      headline: 'HEARTBREAKER',
      subline: '철벽이 무너졌다',
      stamp: 'TSUNDERE CLEAR',
      icon: '♥',
      bgTop: '#241126',
      bgMid: '#150D1C',
      bgBot: '#0B0912',
      accent: '#F472B6',
      accent2: '#FB7185',
      accentSoft: 'rgba(244, 114, 182, 0.25)',
      particleType: 'petal'
    },
    obsession: {
      headline: 'OPEN HEART',
      subline: '대화를 시작했다',
      stamp: 'HEART OPEN',
      icon: '❖',
      bgTop: '#240B14',
      bgMid: '#140914',
      bgBot: '#09060C',
      accent: '#F43F5E',
      accent2: '#A855F7',
      accentSoft: 'rgba(244, 63, 94, 0.28)',
      particleType: 'ember'
    },
    ropan: {
      headline: 'FATE REWRITTEN',
      subline: '파멸 플래그 회피 완료',
      stamp: 'SURVIVED',
      icon: '♛',
      bgTop: '#101B2E',
      bgMid: '#0D1322',
      bgBot: '#080B14',
      accent: '#FACC15',
      accent2: '#34D399',
      accentSoft: 'rgba(250, 204, 21, 0.24)',
      particleType: 'star'
    },
    lantern: {icon:'☼',bgTop:'#392316',bgMid:'#1d1514',bgBot:'#100d11',accent:'#ffbf68',accent2:'#ff9355',accentSoft:'#ffb66433',particleType:'star'},
    compass: {icon:'✥',bgTop:'#103640',bgMid:'#0c1d29',bgBot:'#080d15',accent:'#5ef4d8',accent2:'#66bcff',accentSoft:'#42d9cc33',particleType:'star'},
    custom: {
      headline: 'QUEST CLEAR',
      subline: '목표를 완벽히 달성했다',
      stamp: 'CUSTOM CLEAR',
      icon: '✦',
      bgTop: '#1A1330',
      bgMid: '#121020',
      bgBot: '#0A0912',
      accent: '#8B5CF6',
      accent2: '#A78BFA',
      accentSoft: 'rgba(139, 92, 246, 0.26)',
      particleType: 'star'
    }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function wrapCanvasText(ctx, text, maxWidth, maxLines) {
    const lines = [];
    for (const paragraph of String(text).split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        const joined = line ? line + ' ' + word : word;
        if (ctx.measureText(joined).width <= maxWidth) {
          line = joined;
          continue;
        }
        if (line) lines.push(line);
        line = '';
        for (const char of word) {
          if (ctx.measureText(line + char).width > maxWidth) {
            lines.push(line);
            line = '';
          }
          line += char;
        }
      }
      lines.push(line);
    }
    if (lines.length > maxLines) {
      lines.length = maxLines;
      let last = lines.pop();
      while (last && ctx.measureText(last + '…').width > maxWidth) {
        last = Array.from(last).slice(0, -1).join('');
      }
      lines.push(last + '…');
    }
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /**
   * 900x1200 고해상도 '#맛제타' 포토카드 1프레임을 캔버스에 그린다.
   * 포토카드 화면과 PNG 저장에 사용할 이미지를 그린다.
   */
  function drawPhotocardFrame(ctx, W, H, snapshot, progress = 1, particles = []) {
    const { quest, room } = snapshot;
    const art = outcomeArt(snapshot);
    const ease = 1 - Math.pow(1 - Math.min(1, progress), 3);

    // 1. 배경 딥 그라데이션
    const bgGrad = ctx.createLinearGradient(0, 0, W * 0.4, H);
    bgGrad.addColorStop(0, art.bgTop);
    bgGrad.addColorStop(0.55, art.bgMid);
    bgGrad.addColorStop(1, art.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. 시네마틱 라디얼 오라 글로우
    const glow1 = ctx.createRadialGradient(W * 0.22, H * 0.16, 20, W * 0.22, H * 0.16, W * 0.68);
    glow1.addColorStop(0, art.accentSoft);
    glow1.addColorStop(1, 'transparent');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(W * 0.85, H * 0.84, 10, W * 0.85, H * 0.84, W * 0.55);
    glow2.addColorStop(0, art.accentSoft);
    glow2.addColorStop(1, 'transparent');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // 3. 장르별 파티클
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha * ease;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (art.particleType === 'petal') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (art.particleType === 'ember') {
        ctx.fillRect(-p.size * 0.4, -p.size * 1.6, p.size * 0.8, p.size * 3.2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. 외곽 프레임 (로판은 이중 골드 프레임, 집착은 샤프 엣지, 츤데레는 라운드)
    const pad = 42;
    const radius = quest.theme === 'obsession' ? 14 : quest.theme === 'ropan' ? 20 : 28;
    ctx.save();
    drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, radius);
    ctx.strokeStyle = art.accent;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (quest.theme === 'ropan') {
      drawRoundedRect(ctx, pad + 14, pad + 14, W - (pad + 14) * 2, H - (pad + 14) * 2, 12);
      ctx.strokeStyle = art.accent;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();

    // 5. 상단 장르 배지 & 클리어 턴 배지
    ctx.save();
    ctx.globalAlpha = Math.min(1, progress * 2.2);
    const topY = 104;

    drawRoundedRect(ctx, 84, topY, 240, 46, 23);
    ctx.fillStyle = art.accentSoft;
    ctx.fill();
    ctx.strokeStyle = art.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 21px Pretendard, sans-serif';
    ctx.fillText(`${art.icon}  ${quest.genre}`, 108, topY + 30);

    const turnBadge = snapshot.preview ? 'PREVIEW' : `${room.turnsUsed} ${room.turnsUsed === 1 ? 'TURN' : 'TURNS'}`;
    ctx.font = '700 20px Pretendard, sans-serif';
    const tbW = ctx.measureText(turnBadge).width + 44;
    drawRoundedRect(ctx, W - 84 - tbW, topY, tbW, 46, 23);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.fillStyle = art.accent;
    ctx.fillText(turnBadge, W - 84 - tbW + 22, topY + 30);
    ctx.restore();

    // 6. 시네마틱 메인 타이틀
    ctx.save();
    const titleY = 235 + (1 - ease) * 26;
    ctx.globalAlpha = ease;
    ctx.fillStyle = art.accent;
    ctx.font = '800 26px Pretendard, sans-serif';
    ctx.fillText(art.headline, 86, titleY);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 54px Pretendard, sans-serif';
    ctx.fillText(quest.title, 84, titleY + 68, 490);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 24px Pretendard, sans-serif';
    ctx.fillText(art.subline, 86, titleY + 114);
    ctx.restore();

    // 7. 구분선
    const divGrad = ctx.createLinearGradient(84, 0, W - 84, 0);
    divGrad.addColorStop(0, art.accent);
    divGrad.addColorStop(0.5, art.accent2);
    divGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = divGrad;
    ctx.fillRect(84, 386, (W - 168) * ease, 3);

    // 8. 결정적 한 마디 (유저 대사 카드)
    const cardAlpha = Math.max(0, Math.min(1, (progress - 0.18) * 2.2));
    ctx.save();
    ctx.globalAlpha = cardAlpha;
    const box1Y = 426 + (1 - cardAlpha) * 20;
    drawRoundedRect(ctx, 84, box1Y, W - 168, 226, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = art.accent;
    ctx.font = '700 20px Pretendard, sans-serif';
    ctx.fillText('💬  결정적 한 마디 (MVP TURN)', 116, box1Y + 46);

    const example = ZQ.DEMO_TURNS[quest.id]?.[0];
    const mvpUser = room.mvpTurn?.userText || example?.user || '내 대사가 여기에 기록됩니다.';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 29px Pretendard, sans-serif';
    const userLines = wrapCanvasText(ctx, `"${mvpUser}"`, W - 232, 3);
    userLines.forEach((line, i) => {
      ctx.fillText(line, 116, box1Y + 102 + i * 42);
    });
    ctx.restore();

    // 9. 캐릭터의 심쿵/집착/신뢰 반응 카드
    const card2Alpha = Math.max(0, Math.min(1, (progress - 0.34) * 2.2));
    ctx.save();
    ctx.globalAlpha = card2Alpha;
    const box2Y = 682 + (1 - card2Alpha) * 20;
    drawRoundedRect(ctx, 84, box2Y, W - 168, 246, 20);
    ctx.fillStyle = art.accentSoft;
    ctx.fill();
    ctx.strokeStyle = art.accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 20px Pretendard, sans-serif';
    ctx.fillText(`${art.icon}  캐릭터 반응 하이라이트`, 116, box2Y + 46);

    const mvpAi = room.mvpTurn?.aiExcerpt || example?.ai || '캐릭터의 반응이 여기에 기록됩니다.';
    ctx.fillStyle = '#F1F5F9';
    ctx.font = 'italic 500 27px Pretendard, sans-serif';
    const aiLines = wrapCanvasText(ctx, mvpAi, W - 232, 4);
    aiLines.forEach((line, i) => {
      ctx.fillText(line, 116, box2Y + 98 + i * 38);
    });
    ctx.restore();

    // 10. 하단 감정 스탯 바 & 스탬프 & #맛제타 워터마크
    const footAlpha = Math.max(0, Math.min(1, (progress - 0.45) * 2.2));
    ctx.save();
    ctx.globalAlpha = footAlpha;
    const statY = 974;

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 20px Pretendard, sans-serif';
    ctx.fillText(`호감 온도  ♥ ${room.known?.affection ? room.affection+"%" : "—"}`, 88, statY);
    ctx.fillText(`서사 긴장도  ⚡ ${room.known?.tension ? room.tension+"%" : "—"}`, 360, statY);

    drawRoundedRect(ctx, 88, statY + 18, 230, 10, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fill();
    drawRoundedRect(ctx, 88, statY + 18, (230 * (room.known?.affection ? room.affection : 0)) / 100, 10, 5);
    ctx.fillStyle = art.accent;
    ctx.fill();

    drawRoundedRect(ctx, 360, statY + 18, 230, 10, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fill();
    drawRoundedRect(ctx, 360, statY + 18, (230 * (room.known?.tension ? room.tension : 0)) / 100, 10, 5);
    ctx.fillStyle = art.accent2;
    ctx.fill();

    // 우하단 클리어 인장 스탬프
    ctx.save();
    ctx.translate(W - 178, statY + 14);
    ctx.rotate(-0.14);
    drawRoundedRect(ctx, -104, -30, 208, 60, 10);
    ctx.strokeStyle = art.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = art.accent;
    ctx.font = '800 18px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(art.stamp, 0, 7);
    ctx.restore();

    // 하단 워터마크
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.font = '700 22px Pretendard, sans-serif';
    ctx.fillText((room.status === 'failed' ? '#망제타' : '#맛제타') + '  #ZetaQuest  ·  zeta-ai.io', 88, H - 84);
    ctx.restore();

    // 홀로그래픽 광택 스윕 (영상/컷신 중 대각선 반사광)
    if (progress < 0.99) {
      const sweepX = -W * 0.4 + progress * W * 1.8;
      const sweep = ctx.createLinearGradient(sweepX, 0, sweepX + 260, H * 0.4);
      sweep.addColorStop(0, 'transparent');
      sweep.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
      sweep.addColorStop(1, 'transparent');
      ctx.fillStyle = sweep;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function createParticles(W, H, art, count = 42) {
    const list = [];
    for (let i = 0; i < count; i += 1) {
      list.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 1.2,
        vy: art.particleType === 'ember' ? -(1.2 + Math.random() * 2.2) : 0.7 + Math.random() * 1.6,
        size: 3 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.06,
        alpha: 0.28 + Math.random() * 0.58,
        color: i % 2 === 0 ? art.accent : art.accent2
      });
    }
    return list;
  }

  const STUDIO_STYLES = `
    :host {
      all: initial;
      font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #FFFFFF;
    }
    * { box-sizing: border-box; }

    /* 1. 턴 임팩트 리본 (중요 시그널 터질 때 화면 상단 중앙) */
    .ribbon-layer {
      position: fixed;
      top: 72px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 2147483646;
      pointer-events: none;
    }
    .ribbon {
      padding: 10px 26px;
      border-radius: 999px;
      background: rgba(14, 12, 22, 0.9);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1.5px solid var(--rb-accent, #F472B6);
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.65), 0 0 30px var(--rb-glow, rgba(244, 114, 182, 0.35));
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: -0.02em;
      animation: zqRibbonPop 1.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .ribbon-layer.branch {top:44%;width:min(274px,82vw)}
    .branch .ribbon {display:grid;gap:5px;width:100%;padding:13px 16px;border-radius:16px;box-sizing:border-box}
    .branch .ribbon-delta {font-size:12px;line-height:1.45;word-break:keep-all}
    @media(prefers-reduced-motion:reduce){.branch .ribbon {animation:none}}
    .ribbon-delta {
      color: var(--rb-accent, #F472B6);
      font-variant-numeric: tabular-nums;
    }
    @keyframes zqRibbonPop {
      0% { opacity: 0; transform: translateY(-12px) scale(0.88); }
      14% { opacity: 1; transform: translateY(0) scale(1.03); }
      22% { transform: scale(1); }
      82% { opacity: 1; transform: translateY(0) scale(1); }
      100% { opacity: 0; transform: translateY(-10px) scale(0.96); }
    }

    /* 2. 풀스크린 컷신 + 중앙 3D 홀로그래픽 포토카드 모달 */
    .overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      background: rgba(6, 6, 12, 0.78);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      animation: zqFadeIn 0.3s ease;
    }
    @keyframes zqFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .relic-landing .studio-shell {animation:none;overflow:visible;pointer-events:none}
    .relic-landing .holo-stage {animation:none;pointer-events:none}
    .relic-landing .studio-shell > :not(.holo-stage) {opacity:0}
    [data-studio=message] {font-size:12px;color:#eee;text-align:center;margin:8px auto}
    [data-studio=message]:empty {display:none}
    .cutscene-canvas {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
    }

    .cutscene-title {
      position: relative;
      z-index: 2;
      text-align: center;
      pointer-events: none;
      margin-top: 49vh;
      animation: zqCutsceneBurst 2.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .cutscene-kicker {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.28em;
      color: var(--cs-accent);
      margin-bottom: 10px;
      text-shadow: 0 0 24px var(--cs-accent);
    }
    .cutscene-main {
      font-size: clamp(32px, 5vw, 56px);
      font-weight: 900;
      letter-spacing: -0.03em;
      color: #FFFFFF;
      text-shadow: 0 10px 40px rgba(0, 0, 0, 0.8), 0 0 36px var(--cs-accent);
    }
    .cutscene-sub {
      margin-top: 10px;
      font-size: 16px;
      color: #E2E8F0;
      font-weight: 500;
    }
    @keyframes zqCutsceneBurst {
      0% { opacity: 0; transform: scale(1.25); filter: blur(8px); }
      20% { opacity: 1; transform: scale(1); filter: blur(0); }
      78% { opacity: 1; transform: scale(1); }
      100% { opacity: 0; transform: scale(0.95); }
    }

    /* 3D 홀로그래픽 포토카드 스테이지 */
    .studio-shell {
      position: relative;
      z-index: 3;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      max-width: 440px;
      max-height: 96dvh;
      overflow: auto;
      padding: 12px 0;
      width: 100%;
      animation: zqCardAppear 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes zqCardAppear {
      from { opacity: 0; transform: translateY(22px) scale(0.92); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    @media(prefers-reduced-motion:no-preference){
      .holo-stage {animation:drift 6s ease-in-out infinite}
      .holo-stage:hover {animation-play-state:paused}
    }
    @keyframes drift {
      0%,100% {transform:perspective(1100px) translateY(0) rotateY(0) rotateX(0)}
      25% {transform:perspective(1100px) translateY(4px) rotateY(-7deg) rotateX(3deg)}
      75% {transform:perspective(1100px) translateY(-5px) rotateY(7deg) rotateX(-3deg)}
    }
    .holo-stage {
      flex-shrink: 0;
      perspective: 1100px;
      width: min(338px, 82vw, max(160px, 75vh - 135px));
      aspect-ratio: 3 / 4;
    }
    .holo-card {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: 22px;
      overflow: hidden;
      transform-style: preserve-3d;
      transition: transform .78s cubic-bezier(.17,.72,.23,1);
      box-shadow: 0 30px 70px rgba(0, 0, 0, 0.78), 0 0 42px var(--cs-glow);
      border: 1px solid rgba(255, 255, 255, 0.18);
      cursor: grab;
    }
    .holo-card canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .holo-glare {
      position: absolute;
      inset: 0;
      pointer-events: none;
      mix-blend-mode: screen;
      opacity: 0;
      transition: opacity .62s ease-out;
      background: radial-gradient(
        circle at var(--mx, 50%) var(--my, 50%),
        rgba(255, 255, 255, 0.36) 0%,
        rgba(167, 139, 250, 0.18) 28%,
        transparent 62%
      );
    }
    .holo-card:hover{transition-duration:.12s}
    .holo-card:hover .holo-glare { opacity: 1;transition-duration:.15s }

    .studio-hint {
      font-size: 11.5px;
      color: #94A3B8;
    }

    .exports:not([hidden]) { display:grid;grid-template-columns:1fr 1fr;gap:6px;width:min(96%,340px) }
    .exports .s-btn {font-size:12px;padding:9px 4px}
    .studio-actions .s-btn {min-height:40px;white-space:nowrap}
    .studio-actions .primary {min-width:110px}
    .studio-actions [aria-expanded=true] {border-color:var(--cs-accent)}
    .studio-actions [data-studio=watch] {padding:0;width:40px;display:grid;place-items:center}
    .s-btn:focus-visible {outline:2px solid var(--cs-accent);outline-offset:2px}
    .studio-dismiss {position:fixed;right:20px;top:20px;z-index:8;width:40px;height:40px;padding:0;border-radius:50%;font-size:23px}
    .studio-actions [hidden] {display:none}
    .studio-actions [data-studio=next] {position:relative;overflow:hidden}
    .studio-actions [data-studio=next]::after {content:'';position:absolute;bottom:0;left:0;height:3px;background:#13101e66;width:var(--remaining,100%)}
    .studio-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      width: 100%;
    }
    .s-btn {
      appearance: none;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.08);
      color: #F8FAFC;
      border-radius: 10px;
      padding: 9px 13px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.14s ease, background 0.15s ease, border-color 0.15s ease;
    }
    .s-btn:hover {
      transform: translateY(-1px);
      background: rgba(255, 255, 255, 0.15);
      border-color: var(--cs-accent);
    }
    .s-btn.primary {
      background: linear-gradient(135deg, var(--cs-accent), var(--cs-accent2));
      border-color: transparent;
      color: #09090F;
      font-weight: 800;
    }
    .s-btn.studio-dismiss {padding:0;border-radius:50%;font-size:23px;background:#171421ed}
    .s-btn:disabled {
      opacity: 0.6;
      cursor: wait;
    }
  `;

  class CinematicStudio {
    constructor(onExtend) {
      this.onExtend = onExtend;
      this._mount();
      this.rafId = null;
      this.ribbonTimer = null;
    }

    _mount() {
      const existing = document.getElementById('zeta-quest-studio');
      if (existing) existing.remove();

      this.host = document.createElement('div');
      this.host.id = 'zeta-quest-studio';
      this.shadow = this.host.attachShadow({ mode: 'open' });

      const styleEl = document.createElement('style');
      styleEl.textContent = STUDIO_STYLES;

      this.ribbonLayer = document.createElement('div');
      this.ribbonLayer.className = 'ribbon-layer';
      this.ribbonLayer.setAttribute('role','status');

      this.modalMount = document.createElement('div');

      this.shadow.append(styleEl, this.ribbonLayer, this.modalMount);
      document.documentElement.appendChild(this.host);
    }

    /**
     * 턴 진행 중 강력한 시그널(츤데레 갭·집착 스위치·파멸 플래그 완화) 발생 시
     * 상단 중앙에 비주얼노벨 스타일 임팩트 리본을 1.9초간 띄운다.
     */
    showTurnImpact(signal, theme = 'tsundere') {
      if (!signal || signal.tone === 'neutral') return;
      const art = THEME_ART[theme] || THEME_ART.custom;
      if (this.ribbonTimer) clearTimeout(this.ribbonTimer);

      this.ribbonLayer.classList.toggle("branch",Boolean(signal.branch));
      this.ribbonLayer.innerHTML = `
        <div class="ribbon" style="--rb-accent:${art.accent};--rb-glow:${art.accentSoft};">
          <span>${art.icon} ${escapeHtml(signal.label)}</span>
          <span class="ribbon-delta">${escapeHtml(signal.delta)}</span>
        </div>
      `;
      this.ribbonTimer = setTimeout(() => {
        this.ribbonLayer.innerHTML = '';
      }, 1950);
    }

    /**
     * 실시간 모델을 카드 안으로 이동하고 접촉 프레임에 효과음을 재생한다.
     * playCutscene=false 면 포토카드 모달을 즉시 연다.
     */
    openStudio(snapshot, { playCutscene = true, outcome = snapshot.room.status, preview = false, afterClose = null } = {}) {
      this.close(false, !playCutscene);
      this.afterClose=afterClose;
      this.controller = new AbortController();
      if (preview) snapshot = {...snapshot,preview:true,room:{...snapshot.room,status:outcome}};
      const art = outcomeArt(snapshot);

      const overlay = document.createElement('div');
      overlay.className = 'overlay';
      overlay.style.setProperty('--cs-accent', art.accent);
      overlay.style.setProperty('--cs-accent2', art.accent2);
      overlay.style.setProperty('--cs-glow', art.accentSoft);

      const bgCanvas = document.createElement('canvas');
      bgCanvas.className = 'cutscene-canvas';
      overlay.appendChild(bgCanvas);
      this.modalMount.appendChild(overlay);

      const dismiss=()=>this.close(Boolean(snapshot.archive || snapshot.room.story));
      const exit=document.createElement('button');
      exit.className='s-btn studio-dismiss';
      exit.dataset.studio='close';
      exit.setAttribute('aria-label','닫기');
      exit.title='닫기';
      exit.textContent='×';
      exit.onclick=dismiss;
      overlay.append(exit);
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') dismiss();
      }, {signal:this.controller.signal});
      this._startBackdropParticles(overlay.querySelector('.cutscene-canvas'), art);

      // 바깥 배경 클릭 시 닫기
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) dismiss();
      });

      this._prepareRelic(snapshot.ornament?.id || snapshot.quest.theme, snapshot.room.status === 'failed',snapshot.ornament?.palette);
      if (playCutscene && outcome !== 'active' && this.relic &&
          !matchMedia('(prefers-reduced-motion: reduce)').matches) overlay.classList.add('relic-landing');
      if(playCutscene) this.onEnding?.(outcome, snapshot);
      this._renderPhotocardStage(overlay, snapshot, art, outcome);
    }

    _prepareRelic(theme, failed, palette) {
      if (this.relic || this.relicUnavailable) return;
      try {
        this.relic = ZQ.createRelic(theme, failed, palette);
        this.relic?.draw(0);
      } catch (error) {
        this.relic?.dispose();
        this.relic = null;
        console.warn('[ZetaQuest] 3D unavailable', error);
      }
      this.relicUnavailable = !this.relic;
    }

    _startBackdropParticles(canvas, art) {
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.scale(dpr, dpr);

      const W = window.innerWidth;
      const H = window.innerHeight;
      const particles = createParticles(W, H, art, 64);

      const weather = {
        coal:['#ff792e','#ffd598',-1], rain:['#a5c5ed','#788cae',2.8],
        snow:['#e6f3ff','#afc8ff',.7], ash:['#c5bcda','#8f91ad',-.36]
      }[art.particleType];
      const tick = (now) => {
        ctx.clearRect(0, 0, W, H);
        if (weather) {
          const [a,b,v] = weather;
          const rain = art.particleType === 'rain';
          const hot = art.particleType === 'coal';
          const time = now/1000;
          ctx.save();
          if (hot) {
            const glow=ctx.createLinearGradient(0,H*.6,0,H);
            glow.addColorStop(0,'transparent'); glow.addColorStop(1,'#ab320923');
            ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
          }
          for(const p of particles){
            const y = ((p.y+time*p.size*9*v)%(H+24)+H+24)%(H+24)-12;
            const x = p.x+(rain?-y*.06:Math.sin(p.rot+time*.75)*21);
            const r = p.size*.22;
            ctx.globalAlpha = p.alpha*(hot?.9:.56)*Math.sin(Math.PI*Math.max(0,Math.min(1,y/H)));
            ctx.fillStyle = p.rot<4?a:b;
            if(hot){ctx.shadowColor=a;ctx.shadowBlur=5+r*3}
            ctx.beginPath();
            ctx.ellipse(x,y,r*(rain?.35:.82),r*(rain?6:hot?1.5:1),rain?.06:p.rot,0,Math.PI*2);
            ctx.fill();
          }
          ctx.restore();
          if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.rafId=requestAnimationFrame(tick);
          return;
        }
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vrot;
          if (p.y > H + 20) p.y = -20;
          if (p.y < -20) p.y = H + 20;
          if (p.x > W + 20) p.x = -20;
          if (p.x < -20) p.x = W + 20;

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (art.particleType === 'petal') {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 1.5, p.size * 0.72, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (art.particleType === 'ember') {
            ctx.fillRect(-p.size * 0.35, -p.size * 1.7, p.size * 0.7, p.size * 3.4);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    // Animate in viewport coordinates until contact, then paint the same frame in card pixels.
    _flyToSocket(overlay, card, model, theme, failed) {
      const aura = document.createElement('div');
      aura.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle at center,var(--cs-glow),transparent 43%);z-index:1';
      overlay.append(aura);
      this.prepareSocketHit?.(theme,failed);
      const stage = card.closest('.holo-stage');
      const flight = document.createElement('canvas');
      flight.width = flight.height = model.width;
      flight.style.cssText = 'position:fixed;left:0;top:0;z-index:5;pointer-events:none;transform-origin:0 0';
      overlay.append(flight);
      const ctx = flight.getContext('2d');
      stage.style.opacity = 0;
      let contact;
      return (time, target) => {
        if (contact === undefined && time < 2.52) {
          const r = card.getBoundingClientRect();
          const p = Math.max(0,(time-1.83)/.69);
          aura.style.opacity = 1-p;
          const travel = failed ? p*p*(3-2*p) : p*p;
          const size = Math.min(innerWidth*.66,innerHeight*.44,368);
          const w = size + (r.width*target.size/card.width-size)*travel;
          const x = innerWidth/2 + (r.left+r.width*target.x/card.width-innerWidth/2)*travel;
          const y = innerHeight/2 + (r.top+r.height*target.y/card.height-innerHeight/2)*travel
            - Math.sin(p*Math.PI)*r.height*.085;
          ctx.clearRect(0,0,flight.width,flight.height);
          ctx.drawImage(model,0,0);
          if(!failed){
            ctx.save();
            ctx.fillStyle='#fff6dc';
            for(let i=0;i<10;i++){
              const a=time*.36+i*2.4, r=flight.width*(.38+.04*Math.sin(i*3));
              ctx.save();
              ctx.translate(flight.width/2+r*Math.cos(a),flight.width/2+r*Math.sin(a));
              ctx.globalAlpha=(1-p)*Math.pow(Math.max(0,Math.sin(i*7+time*4)),4);
              ctx.beginPath();
              for(let j=0;j<8;j++){
                const d=j%2?3:15;
                ctx.lineTo(Math.cos(j*Math.PI/4)*d,Math.sin(j*Math.PI/4)*d);
              }
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();
          }
          flight.style.transform = 'translate('+(x-w/2)+'px,'+(y-w/2)+'px) scale('+w/flight.width+')';
          flight.style.opacity = Math.min(1,.25+time/.2);
          stage.style.opacity = Math.max(0,Math.min(1,(time-1.56)/.56));
          return false;
        }
        if (contact === undefined) {
          contact = time;
          flight.remove();
          aura.remove();
          stage.style.opacity = '';
          stage.animate([
            {transform:'none'}, {transform:'translateY(5px) scale(.976)',offset:.18},
            {transform:'translateY(-2px) scale(1.008)',offset:.52}, {transform:'none'}
          ], {duration:290,easing:'ease-out'});
          this.onSocketHit?.();
        }
        const age = time-contact;
        if (age >= .36) {
          stage.parentElement.style.animation = 'none';
          overlay.classList.remove('relic-landing');
          return true;
        }
        const c = card.getContext('2d');
        c.save();
        c.translate(target.x,target.y);
        c.globalAlpha = (1-age/.36)**2;
        const glow = c.createRadialGradient(0,0,0,0,0,146);
        glow.addColorStop(0,'#fff');
        glow.addColorStop(.66,failed?'#aba2ca75':'#ffe6aeaa');
        glow.addColorStop(1,'transparent');
        c.fillStyle = glow;
        c.fillRect(-146,-146,292,292);
        c.strokeStyle = failed?'#b6a7c6':'#fff2d4';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0,0,82+age*185,0,2*Math.PI);
        for(let i=0;i<16;i++){
          c.rotate(Math.PI/8);
          const d = 92+age*(i%2?195:130);
          c.moveTo(d,0);
          c.lineTo(d+(i%2?22:10),0);
        }
        c.stroke();
        c.restore();
        return true;
      };
    }

    _renderPhotocardStage(overlay, snapshot, art, outcome = snapshot.room.status) {
      const shell = document.createElement('div');
      shell.className = 'studio-shell';
      shell.innerHTML = `
        <div class="holo-stage">
          <div class="holo-card" id="zq-holo-card">
            <canvas id="zq-card-canvas" width="900" height="1200"></canvas>
            <div class="holo-glare" id="zq-holo-glare"></div>
          </div>
        </div>
        <div class="studio-hint">zeta에서 만든 이야기 · zeta-ai.io</div>
        <div class="exports" id="exports" hidden>
          <button class="s-btn" data-studio="png">PNG 저장</button>
          <button class="s-btn" data-studio="copy-img">이미지 복사</button>
          <button class="s-btn" data-studio="video">영상 저장</button>
          <button class="s-btn" data-studio="share">영상 공유</button>
        </div>
        <div class="studio-actions">
          <button class="s-btn" data-studio="watch" aria-label="연출 다시 보기" title="연출 다시 보기"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8.3 8.3 0 1 1 1 7M4 4v6h6"/></svg></button>
          <button class="s-btn" data-studio="options" aria-controls="exports" aria-expanded="false">저장 · 공유</button>
          <button class="s-btn primary" data-studio="next" hidden>다음 →</button>
        </div>
      `;
      const status = document.createElement('div');
      status.dataset.studio = 'message';
      status.setAttribute('role', 'status');
      shell.append(status);
      if(snapshot.preview && snapshot.archive){shell.querySelector('.studio-hint').textContent='예시 포토카드 · 실제 수집 기록에는 저장되지 않아요.';}
      else if(snapshot.archive){shell.querySelector('.studio-hint').textContent='수집한 퀘스트 카드 · zeta-ai.io';}
      else if(this.afterClose && snapshot.room.story){
        shell.querySelector('.studio-hint').textContent='같은 대화에서 이어갈 수 있어요.';
      } else if (snapshot.preview) {
        shell.querySelector('.studio-hint').textContent = '엔딩 미리보기 · zeta-ai.io';
      } else if (snapshot.room.status === 'failed') {
        const {room,quest} = snapshot;
        const hint = shell.querySelector('.studio-hint');
        hint.style.cssText = 'max-width:340px;text-align:center;color:#f7e5ec;line-height:1.6;font-size:13px;word-break:keep-all';
        const tip = quest.hints?.[room.turnsUsed % quest.hints.length] || quest.goal;
        hint.textContent = quest.beats ? '남은 목표 · '+quest.beats.filter((_,i)=>!room.beats?.[i]).map(([label])=>label).join(' · ') : '목표 ' + quest.clearThreshold + '%까지 ' + (quest.clearThreshold - room.progress) + '%p 부족 · ' + tip;
        if (!room.extended && this.onExtend) {
          const extend = document.createElement('button');
          extend.className = 's-btn primary';
          extend.dataset.studio = 'extend';
          extend.textContent = quest.beats ? '이어서 2턴 더 도전' : room.progress + '% 유지하고 2턴 더 도전';
          extend.addEventListener('click', this.onExtend, {once:true});
          hint.after(extend);
        }
      }
      overlay.appendChild(shell);

      const cardCanvas = shell.querySelector('#zq-card-canvas');
      const cardCtx = cardCanvas.getContext('2d');
      const staticParticles = outcome === 'failed' ? [] : createParticles(900, 1200, art, 40);
      drawPhotocardFrame(cardCtx, 900, 1200, snapshot, 1, staticParticles);

      if (this.relic) {
        const base = document.createElement('canvas');
        base.width = 900;
        base.height = 1200;
        base.getContext('2d').drawImage(cardCanvas,0,0);
        let lastFrame = performance.now(), elapsed = 0;
        const landing = overlay.classList.contains('relic-landing');
        const socket = {x:702, y:266, size:224};
        let fly = landing && this._flyToSocket(overlay,cardCanvas,this.relic.canvas,snapshot.quest.theme,outcome === "failed");
        const animate = now => {
          // Keep the approach visible even if WebGL compilation stalls a frame.
          const dt = Math.max(0,(now-lastFrame)/1000);
          elapsed += fly ? Math.min(dt,.075) : dt;
          lastFrame = now;
          const spin = fly ? (snapshot.quest.theme==='tsundere' ? -.78 : -Math.PI*2)*Math.max(0,1-elapsed/2.28)**1.8 : 0;
          this.tilt=(this.tilt||0)+((this.targetTilt||0)-(this.tilt||0))*(1-Math.exp(-Math.min(.08,dt)/(this.targetTilt ? .055 : .175)));
          this.relic.draw(elapsed, spin + (this.tilt || 0),landing);
          cardCtx.drawImage(base,0,0);
          if (!fly || fly(elapsed,socket)) {
            const {x,y,size} = socket;
            cardCtx.drawImage(this.relic.canvas,x-size/2,y-size/2,size,size);
            if (!overlay.classList.contains('relic-landing')) fly = null;
          }
          const x = (elapsed*300)%2100 - 600;
          const sheen = cardCtx.createLinearGradient(x,0,x+440,180);
          sheen.addColorStop(0,'transparent');
          sheen.addColorStop(.45,'#ffb4e818');
          sheen.addColorStop(.52,'#beffff26');
          sheen.addColorStop(1,'transparent');
          cardCtx.fillStyle=sheen;
          cardCtx.fillRect(0,0,900,1200);
          this.modelFrame = requestAnimationFrame(animate);
        };
        animate(lastFrame);
      } else {
        const image = document.createElement('img');
        const path = 'assets/' + (snapshot.ornament?.id || snapshot.quest.theme) + '.webp';
        image.src = window.chrome?.runtime?.getURL?.(path) || '../' + path;
        image.alt = '';
        image.style.cssText = 'position:absolute;left:65.56%;top:12.83%;width:24.89%;pointer-events:none';
        cardCanvas.after(image);
      }



      // 3D 마우스 틸트 + 홀로그래픽 광택
      const holoCard = shell.querySelector('#zq-holo-card');
      const glare = shell.querySelector('#zq-holo-glare');
      holoCard.addEventListener('mousemove', (e) => {
        const rect = holoCard.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        this.targetTilt = (x-.5)*.94;
        const rotY = (x - 0.5) * 22;
        const rotX = (0.5 - y) * 20;
        holoCard.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg) scale(1.02)`;
        glare.style.setProperty('--mx', `${Math.round(x * 100)}%`);
        glare.style.setProperty('--my', `${Math.round(y * 100)}%`);
      });
      holoCard.addEventListener('mouseleave', () => {
        this.targetTilt = 0;
        holoCard.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
      });

      // 버튼 바인딩
      const pngBtn = shell.querySelector('[data-studio="png"]');
      const copyImgBtn = shell.querySelector('[data-studio="copy-img"]');

      const nextBtn = shell.querySelector('[data-studio="next"]');

      pngBtn.addEventListener('click', () => {
        const link = document.createElement('a');
        link.download = `${snapshot.room.status === 'failed' ? 'mangzeta' : 'matzeta'}-${snapshot.quest.id}-${Date.now()}.png`;
        link.href = cardCanvas.toDataURL('image/png');
        link.click();
        pngBtn.textContent = '✓ PNG 저장 완료!';
        setTimeout(() => { pngBtn.textContent = 'PNG 저장'; }, 2000);
      });

      copyImgBtn.addEventListener('click', async () => {
        try {
          const blob = await new Promise((resolve) => cardCanvas.toBlob(resolve, 'image/png'));
          if (navigator.clipboard && window.ClipboardItem && blob) {
            await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
            copyImgBtn.textContent = '✓ 이미지 복사됨 (Ctrl+V)';
          } else {
            await navigator.clipboard.writeText(snapshot.shareText);
            copyImgBtn.textContent = '✓ 텍스트 복사됨!';
          }
        } catch (_) {
          try {
            await navigator.clipboard.writeText(snapshot.shareText);
            copyImgBtn.textContent = '✓ 텍스트 복사됨!';
          } catch (_) {
            copyImgBtn.textContent = 'PNG 저장을 이용해 주세요';
          }
        }
        setTimeout(() => { copyImgBtn.textContent = '이미지 복사'; }, 2200);
      });

      const clip = ZQ.film.clipFor(snapshot, outcome);
      clip.label = '장식 영상';
      const watch = shell.querySelector('[data-studio=watch]');

      const options=shell.querySelector('[data-studio=options]');
      const panel=shell.querySelector('#exports');
      options.onclick=()=>{
        panel.hidden=!panel.hidden;
        options.setAttribute('aria-expanded',String(!panel.hidden));
        if(!panel.hidden){
          shell.scrollTop=shell.scrollHeight;
          pngBtn.focus({preventScroll:true});
        }else options.focus();
      };
      shell.addEventListener('keydown',e=>{
        if(e.key==='Escape' && !panel.hidden){
          e.stopPropagation();
          options.click();
        }
      });
      watch.onclick = () => this.openStudio(snapshot, {outcome, preview:!this.afterClose,afterClose:this.afterClose});
      if (!ZQ.chapterModels?.[snapshot.ornament?.id]) {
        ZQ.film.controls(shell, clip, this.controller.signal);
      } else {
        shell.querySelectorAll('[data-studio=video], [data-studio=share]').forEach(button => button.remove());
      }
      if(this.afterClose && !snapshot.archive && !snapshot.preview){
        nextBtn.hidden=false;
        nextBtn.onclick=()=>this.close(true);
        const hint=shell.querySelector('.studio-hint');
        if(!shell.querySelector('[data-studio=extend]'))hint.textContent='12초 뒤 대화로 돌아가요';
        let left=12000, last=performance.now(), hovering=false;
        shell.addEventListener('pointermove',e=>{hovering=e.pointerType==='mouse'});
        shell.addEventListener('pointerleave',()=>{hovering=false});
        const timer=setInterval(()=>{
          const now=performance.now(), elapsed=now-last;
          last=now;
          if(document.hidden || hovering || !panel.hidden || overlay.classList.contains('relic-landing') ||
            shell.querySelector(':focus-visible') || shell.querySelector(':active'))return;
          left-=Math.min(elapsed,250);
          nextBtn.style.setProperty('--remaining',Math.max(0,left/120)+'%');
          if(!shell.querySelector('[data-studio=extend]'))hint.textContent=Math.ceil(left/1000)+'초 뒤 대화로 돌아가요';
          if(left<=0){
            clearInterval(timer);
            const finish=()=>{if(overlay.isConnected)overlay.querySelector('[data-studio=close]').click()};
            if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
            else overlay.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'}).onfinish=finish;
          }
        },100);
        this.controller.signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
      }
    }

    close(advance=true, dismissSound=true) {
      const next=this.afterClose;
      this.afterClose=null;
      if(dismissSound) this.onDismiss?.();
      clearTimeout(this.ribbonTimer);
      this.ribbonLayer.replaceChildren();
      this.controller?.abort();
      cancelAnimationFrame(this.modelFrame);
      this.relic?.dispose();
      this.relic = null;
      this.relicUnavailable = false;
      this.tilt = this.targetTilt = 0;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.modalMount.innerHTML = '';
      if(advance)next?.();
    }
  }

  ZQ.CinematicStudio = CinematicStudio;
  ZQ.THEME_ART = THEME_ART;
})(typeof window !== 'undefined' ? window : globalThis);
