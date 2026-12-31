// Shared visual theme definitions used by the HUD and result cards.
(function(root){
'use strict';
  const THEME_META = {
    voyage:{icon:'✈',swatch:'#67dbc8',label:'여행 · 이동'},nova:{icon:'✦',swatch:'#90b9ff',label:'우주 · SF'},
    stage:{icon:'♫',swatch:'#f29acb',label:'공연 · 음악'},nocturne:{icon:'☾',swatch:'#b9a0e9',label:'괴담 · 공포'},
    adventure:{icon:'⚔',swatch:'#74dcc6',label:'모험 · 판타지'},mystery:{icon:'⌕',swatch:'#87b8bb',label:'추리 · 미스터리'},
    friends:{icon:'✦',swatch:'#c5abfa',label:'우정 · 학원'},rival:{icon:'◆',swatch:'#65dfca',label:'경쟁 · 성장'},
    repair:{icon:'✧',swatch:'#df9ea8',label:'오해 · 화해'},romance:{icon:'♥',swatch:'#f6a8ad',label:'연애 · 일상'},
    work:{icon:'▤',swatch:'#9acbff',label:'직장 · 협업'},family:{icon:'☼',swatch:'#f0c289',label:'가족 · 일상'},
    tsundere: { icon: '♥', swatch: '#F472B6', label: '로즈 틴트' },
    obsession: { icon: '❖', swatch: '#F43F5E', label: '크림슨 다크' },
    ropan: { icon: '♛', swatch: '#FACC15', label: '로열 골드' },
    lantern:{icon:'☼',swatch:'#ffbf68',label:'등불'},compass:{icon:'✥',swatch:'#50e6d1',label:'나침반'},
    custom: { icon: '✦', swatch: '#8B5CF6', label: '제타 바이올렛' }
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
