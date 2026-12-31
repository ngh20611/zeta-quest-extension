// Shared visual theme definitions used by the HUD and result cards.
(function(root){
'use strict';
  const THEME_META = {
    voyage:{icon:'✈',swatch:'#67dbc8',label:'설레는 여행',stats:[['설렘','flutter'],['여유','affection']]},
    nova:{icon:'✦',swatch:'#90b9ff',label:'성간 · SF',stats:[['안정','trust'],['위험','tension']]},
    stage:{icon:'♫',swatch:'#f29acb',label:'무대 위 스포트라이트',stats:[['몰입','flutter'],['호응','affection']]},
    nocturne:{icon:'☾',swatch:'#b9a0e9',label:'심야 괴담',stats:[['침착','trust'],['공포','tension']]},
    adventure:{icon:'⚔',swatch:'#74dcc6',label:'판타지 · 모험',stats:[['신뢰','trust'],['사기','affection'],['위기','tension']]},
    mystery:{icon:'⌕',swatch:'#87b8bb',label:'비밀 · 미스터리',stats:[['단서','trust'],['의심','flutter'],['위험','tension']]},
    friends:{icon:'✦',swatch:'#c5abfa',label:'청춘 · 소동극',stats:[['친밀','affection'],['분위기','flutter']]},
    rival:{icon:'◆',swatch:'#65dfca',label:'라이벌 · 승부욕',stats:[['승부욕','tension'],['인정','trust']]},
    repair:{icon:'✧',swatch:'#df9ea8',label:'엇갈린 재회',stats:[['진심','affection'],['거리감','tension']]},
    romance:{icon:'♥',swatch:'#f6a8ad',label:'설레는 로맨스',stats:[['호감','affection'],['설렘','flutter']]},
    work:{icon:'▤',swatch:'#9acbff',label:'오피스 드라마',stats:[['신뢰','trust'],['압박','tension']]},
    family:{icon:'☼',swatch:'#f0c289',label:'따뜻한 일상',stats:[['온기','affection'],['안도','trust']]},
    tsundere: { icon: '♥', swatch: '#F472B6', label: '혐관 · 티키타카', stats:[['호감','affection'],['설렘','flutter'],['긴장','tension']] },
    obsession: { icon: '❖', swatch: '#F43F5E', label: '위험한 집착', stats:[['집착','flutter'],['경계','tension']] },
    ropan: { icon: '♛', swatch: '#FACC15', label: '황실 · 로판', stats:[['신뢰','trust'],['주도권','affection'],['긴장','tension']] },
    lantern:{icon:'☼',swatch:'#ffbf68',label:'밤의 위로',stats:[['온기','affection'],['안도','trust']]},
    compass:{icon:'✥',swatch:'#50e6d1',label:'미지의 여정',stats:[['단서','trust'],['위험','tension']]},
    custom: { icon: '✦', swatch: '#8B5CF6', label: '자유 서사', stats:[['호감','affection'],['긴장','tension']] }
  };

  function visualTheme(snapshot) {
    if (snapshot.design && snapshot.design !== 'auto') return snapshot.design;
    const q=snapshot.quest;
    const id=q.sceneScore || q.origin || q.id;
    return Object.hasOwn(THEME_META,id) ? id : q.theme || 'custom';
  }


  const css = "    .theme-root[data-theme=\"work\"] {--zq-accent:#9acbff;--zq-accent-2:#b8e8db;--zq-surface:#111e2b;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#448aa060,transparent 72%);--zq-border:#9acbff44;--zq-shadow-tint:#65ccf528}\n    .theme-root[data-theme=\"voyage\"] {--zq-accent:#67dbc8;--zq-accent-2:#e6bc81;--zq-surface:#102329;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#239a9460,transparent 72%);--zq-border:#67dbc844;--zq-shadow-tint:#37c3ad28}\n    .theme-root[data-theme=\"nova\"] {--zq-accent:#90b9ff;--zq-accent-2:#b6a5ff;--zq-surface:#10172b;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#4161bb66,transparent 72%);--zq-border:#90b9ff44;--zq-shadow-tint:#729cff28}\n    .theme-root[data-theme=\"stage\"] {--zq-accent:#f29acb;--zq-accent-2:#efd29b;--zq-surface:#271526;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#b5448766,transparent 72%);--zq-border:#f29acb44;--zq-shadow-tint:#eb65ae28}\n    .theme-root[data-theme=\"nocturne\"] {--zq-accent:#b9a0e9;--zq-accent-2:#e0aa74;--zq-surface:#1a1525;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#51427066,transparent 72%);--zq-border:#b9a0e944;--zq-shadow-tint:#9978c928}\n    .theme-root[data-theme=\"adventure\"] {--zq-accent:#74dcc6;--zq-accent-2:#edc77b;--zq-surface:#122321;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#288d8066,transparent 72%);--zq-border:#74dcc644;--zq-shadow-tint:#54baab28}\n    .theme-root[data-theme=\"mystery\"] {--zq-accent:#87b8bb;--zq-accent-2:#d6c39d;--zq-surface:#161e23;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#42677466,transparent 72%);--zq-border:#87b8bb44;--zq-shadow-tint:#719caa28}\n    .theme-root[data-theme=\"friends\"] {--zq-accent:#c5abfa;--zq-accent-2:#f1d2bc;--zq-surface:#211b30;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#8060ae66,transparent 72%);--zq-border:#c5abfa44;--zq-shadow-tint:#ad87ed28}\n    .theme-root[data-theme=\"rival\"] {--zq-accent:#65dfca;--zq-accent-2:#e8c978;--zq-surface:#14241f;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#258b7866,transparent 72%);--zq-border:#65dfca44;--zq-shadow-tint:#43c9aa28}\n    .theme-root[data-theme=\"repair\"] {--zq-accent:#df9ea8;--zq-accent-2:#c5a1d4;--zq-surface:#291c25;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#96586966,transparent 72%);--zq-border:#df9ea844;--zq-shadow-tint:#c47f9128}\n    .theme-root[data-theme=\"romance\"] {--zq-accent:#f6a8ad;--zq-accent-2:#f5d3b5;--zq-surface:#2a1c27;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#b5657866,transparent 72%);--zq-border:#f6a8ad44;--zq-shadow-tint:#eb92a228}\n    .theme-root[data-theme=\"family\"] {--zq-accent:#f0c289;--zq-accent-2:#d8a48b;--zq-surface:#28201c;--zq-surface-sheen:radial-gradient(110% 75% at 90% 0%,#a7764d66,transparent 72%);--zq-border:#f0c28944;--zq-shadow-tint:#dfa96b28}\n";
  function artwork(snapshot) {
    const id=visualTheme(snapshot), meta=THEME_META[id] || THEME_META.custom;
    const line=css.split('\n').find(x=>x.includes('[data-theme="'+id+'"]'));
    if(!line)return null;
    const get=name=>line.match(new RegExp('--zq-'+name+':([^;}]+)'))?.[1];
    return {icon:meta.icon,accent:get('accent')||meta.swatch,accent2:get('accent-2')||meta.swatch,bgTop:get('surface')||'#191623',bgMid:'#12121b',bgBot:'#090b12',accentSoft:(get('accent')||meta.swatch)+'33',particleType:'star'};
  }
  (root.ZetaQuest ||= {}).themes={meta:THEME_META,resolve:visualTheme,css,artwork};
})(typeof window!=='undefined'?window:globalThis);
