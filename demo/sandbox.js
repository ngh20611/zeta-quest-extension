const chatEl = document.getElementById('chat');
const formEl = document.getElementById('chat-form');
const inputEl = document.getElementById('user-input');
const streamBtn = document.getElementById('stream-btn');

// Fictional snapshots stay outside the quest engine and its persistent shelves.
function previewCollection(selected=0) {
  const examples=[
    ['ropan','ropan','로판 · 생존','대공의 맹세','검을 거두세요. 제게 필요한 건 증인이에요.','그가 한쪽 무릎을 꿇었다. “오늘 밤의 일은 내가 증언하지.”'],
    ['voyage','voyage','여행 · 이동','창가 자리 사수','갈 때는 네가, 돌아올 때는 내가 창가. 어때?','“좋아. 대신 구름이 예쁘면 꼭 깨워 줘.”'],
    ['friends','star','우정 · 학원','옥상의 비밀','별똥별 쏟아진대. 옥상 열쇠 아직 있어?','친구가 웃으며 주머니에서 작은 열쇠를 꺼냈다.'],
    ['adventure','sword','모험 · 판타지','선봉 정하기','다리가 무너지기 전에 누가 먼저 건너지?','“내가 갈게.” 기사가 밧줄을 허리에 동여맸다.'],
    ['mystery','compass','추리 · 미스터리','사라진 단서','시계가 멈춘 시각을 다시 확인해 봐요.','“열한 시 십 분. 기차가 떠나기 전이군요.”'],
    ['romance','ring','연애 · 일상','다음 약속','오늘 못 본 영화, 다음 주에 같이 볼래?','“토요일 두 시. 이번엔 내가 먼저 와 있을게.”']
  ];
  const cards=examples.map(([id,model,genre,title,userText,aiExcerpt])=>({
    quest:{id,genre,title,theme:id==='ropan'?id:'custom'},ornament:{id:model},
    room:{status:'cleared',progress:100,mvpTurn:{userText,aiExcerpt},turnsUsed:2},
    shareText:'[미리보기] '+title+' · Zeta Quest',archive:true,preview:true
  }));
  ZetaQuest.showShelf(cards,(card,index)=>ZetaQuest.runtime.studio.openStudio(card,{
    playCutscene:false,afterClose:()=>previewCollection(index)
  }),{sample:true,selected});
}
document.getElementById('collection-preview').onclick=()=>previewCollection();


const SCENARIOS = {
  tsundere: {
    opening: '*창밖을 바라보며 차갑게 턱을 괸다.* "할 말 없으면 그냥 가. 너랑 잡담할 시간 없거든."'
  },
  obsession: {
    opening: '*서류에서 눈을 떼지 않은 채 낮게 말한다.* "내 허락 없이 이 방을 나가지 마. 무슨 뜻인지 알지?"'
  },
  ropan: {
    opening: '*서늘한 눈빛으로 검 자루에 손을 올린다.* "악녀 영애께서 여기까지 무슨 일이시지? 또 헛된 수작인가."'
  }
};

let currentScenario = 'tsundere';

function formatRoleplay(text) {
  return text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replace(/\*([^*]+)\*/g, '<em>*$1*</em>');
}

function appendMessage(role, text) {
  const div = document.createElement('div');
  div.className = 'msg';
  div.setAttribute('data-zq-role', role);
  div.innerHTML = formatRoleplay(text);
  chatEl.appendChild(div);
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  return div;
}

/**
 * 제타 웹의 토큰 스트리밍을 그대로 재현해
 * DomAdapter의 1000ms 디바운스가 중복 카운트 없이 1턴만 감지하는지 검증한다.
 */
function streamAiReply(fullText, onDone) {
  const div = appendMessage('ai', '');
  let cursor = 0;
  timer = setInterval(() => {
    cursor += 4;
    const slice = fullText.slice(0, cursor);
    div.innerHTML = formatRoleplay(slice);
    if (cursor >= fullText.length) {
      clearInterval(timer);
      onDone?.();
    }
  }, 45);
}

for (const [id,outcome] of [['ending-preview','cleared'],['failure-preview','failed']]) {
  document.getElementById(id).onclick = () => {
    const {engine,studio} = ZetaQuest.runtime;
    studio.openStudio(engine.getSnapshot(), {outcome,preview:true});
  };
}

// Each pair goes through the same observer and judge as a manually sent message.
const guarded = {
  tsundere: [
    ['우산 하나뿐인데 같이 갈래?', '*가방을 닫는다.* "난 도서관에 들를 거야."'],
    ['그럼 도서관까지 씌워 줄게.', '*학생증을 꺼낸다.* "연결 통로로 가면 비 안 맞아."'],
    ['시험 공부 중이야?', '*책을 펼친다.* "오늘까지 반납할 책이 있어서."'],
    ['다 읽으면 나도 빌려 볼까?', '*책등을 가리킨다.* "이 번호로 검색하면 돼."'],
    ['내일도 여기서 볼까?', '*대출증을 챙긴다.* "내일은 다른 반이 쓰는 날이야. 먼저 가."']
  ],
  obsession: [
    ['선배가 아래에서 기다려요.', '*서류를 넘긴다.* "보고서부터 제출하세요."'],
    ['저녁을 먹기로 했거든요.', '*결재란을 짚는다.* "일정은 비서실에 알리세요."'],
    ['누군지 안 궁금하세요?', '*펜을 든다.* "사적인 일까지 보고받진 않습니다."'],
    ['지난번 출장도 같이 간 분이에요.', '*서명을 마친다.* "출장비는 정산했나요?"'],
    ['네. 차도 그분이 가져왔어요.', '*주차권을 건넨다.* "입구에서 이걸 보여 주세요."'],
    ['그럼 오늘은 이만 갈게요.', '*다음 서류를 펼친다.* "수고했습니다. 문 닫고 가세요."']
  ],
  ropan: [
    ['연회에 초대받아 왔습니다.', '*검을 겨눈다.* "초대장을 내놓아라."'],
    ['마차에 두고 내렸습니다.', '*기사에게 신호한다.* "마차를 수색해라."'],
    ['마부가 이미 돌아갔습니다.', '*눈을 가늘게 뜬다.* "그 말을 증명해 보아라."'],
    ['제 가문의 문양을 보십시오.', '*반지를 살핀다.* "위조된 인장이군."'],
    ['아버지가 주신 물건입니다.', '*차가운 눈으로 내려다본다.* "공작가의 문장은 매가 아니다."'],
    ['잠시만 시간을 주십시오.', '*성문이 닫힌다.* "심문은 지하 감옥에서 계속하지."']
  ]
};
const mode = document.getElementById('stream-mode');
let epilogue = 0;
let timer, busy = false, auto = false;
function controls() {
  const {room,nextQuest,settings,quest} = ZetaQuest.runtime.engine.getSnapshot();
  document.getElementById('music-toggle').textContent = settings.bgmEnabled ? '♫ 음악 ON' : '♫ 음악 OFF';
  const note = document.getElementById('chapter-note');
  note.textContent = room.status !== 'active'
    ? '자유 대화 · '+(nextQuest ? '다음 이야기 — '+nextQuest.title : '이야기를 계속할 수 있어요')
    : quest.beats ? quest.title+' · '+quest.beats.map(([name],i)=>(room.beats[i]?'✓ ':'○ ')+name).join('  ')
    : quest.title+' · '+quest.goal;
  mode.disabled = busy || room.status !== 'active';
  formEl.querySelector('[type=submit]').disabled = busy;
  streamBtn.disabled = busy && !auto;
  streamBtn.textContent = auto ? '이번 턴 후 멈춤' : busy ? '응답 판정 중…' : room.status === 'active' ? '⚡ 예시 대화 재생' : nextQuest ? '다음 퀘스트 · '+nextQuest.title : '대화 이어가기';
}
function resetChat(snapshot) {
  clearTimeout(timer);
  busy = auto = false;
  controls();
  currentScenario = snapshot.quest.baseTheme || snapshot.quest.theme;
  epilogue = 0;
  chatEl.replaceChildren();
  appendMessage('ai', SCENARIOS[snapshot.quest.id]?.opening || '이야기를 시작해 볼까요?');
  document.querySelectorAll('[data-scenario]').forEach(btn =>
    btn.classList.toggle('active',btn.dataset.scenario === snapshot.quest.id));
  ZetaQuest.runtime.adapter._baselineExistingMessages();
}
function triggerNextSample(userText = '') {
  const {engine} = ZetaQuest.runtime;
  if (busy) return;
  const state = engine.getSnapshot();
  if (state.room.status !== 'active') {
    if (!userText && state.nextQuest) {
      engine.startNextQuest();
      return;
    }
    const after = {
      tsundere:['*우산을 살짝 기울인다.* "조금만 더 걸을까?"','*발걸음을 맞춘다.* "응. 네 얘기 더 듣고 싶어."'],
      obsession:['*문 앞에서 한 발 비켜선다.* "네 생각은 어때?"','*조용히 고개를 끄덕인다.* "천천히 말해도 돼."'],
      ropan:['*대공이 창가로 시선을 돌린다.* "눈이 오는군. 잠시 쉬었다 갈까?"','*따뜻한 찻잔을 내민다.* "계속 듣고 있소."']
    };
    const lines = state.room.status === 'failed' ? ['*잠시 침묵이 흐른다.* "아직 할 말이 남았어?"','*조용히 대답을 기다린다.* "말해 봐."'] : after[currentScenario] || after.obsession;
    busy = true;
    controls();
    appendMessage('user',userText || '잠깐만, 아직 할 이야기가 있어.');
    timer = setTimeout(()=>streamAiReply(lines[epilogue++ % lines.length],()=>{
      busy = false;
      controls();
      ZetaQuest.runtime.adapter._baselineExistingMessages();
    }),280);
    return;
  }
  const {room,settings} = engine.getSnapshot();
  const samples = ZetaQuest.DEMO_TURNS[state.quest.id] || ZetaQuest.DEMO_TURNS.tsundere;
  const lines = guarded[currentScenario] || guarded.tsundere;
  const sample = samples[room.turnsUsed % samples.length];
  const [user,ai] = !userText && mode.value === 'guarded'
    ? lines[room.turnsUsed % lines.length] : [userText || sample.user,sample.ai];
  busy = true;
  auto = !userText && mode.value !== 'single' && !settings.llmApiKey && !!ZetaQuest.DEMO_TURNS[state.quest.id];
  controls();
  appendMessage('user',user);
  timer = setTimeout(() => streamAiReply(ai),280);
}
document.addEventListener('zeta-quest-ready', () => {
  const {engine,ui} = ZetaQuest.runtime;
  resetChat(engine.getSnapshot());
  if(location.hash==='#collection')previewCollection();
  document.getElementById('music-toggle').onclick = () => {
    ui.handlers.onToggleBgm();
    controls();
  };
  const startNext = ui.handlers.onNext;
  ui.handlers.onNext = () => { if (!busy) startNext(); };
  ui.handlers.onDemoTurn = () => { if (!busy) engine.runDemoTurn(); };
  engine.subscribe((snapshot,event) => {
    if (event === 'quest_changed' || event === 'room_changed') return resetChat(snapshot);
    if (event === 'chapter_started' || event === 'quest_extended') {
      clearTimeout(timer);
      busy = auto = false;
      epilogue = 0;
      ZetaQuest.runtime.adapter._baselineExistingMessages();
      controls();
      return;
    }
    if (!busy || event === 'settings_changed') { controls(); return; }
    if (!['turn_processed','quest_cleared','quest_failed'].includes(event)) return;
    const next = auto && event === 'turn_processed';
    busy = auto = false;
    controls();
    if (next) {
      auto = busy = true;
      controls();
      const branch = ZetaQuest.runtime.studio.ribbonLayer.matches('.branch:has(.ribbon)');
      timer = setTimeout(() => {
        busy = false;
        if (auto) triggerNextSample();
        else controls();
      },branch ? 1900 : 480);
    }
  });
  document.querySelectorAll('[data-scenario]').forEach(btn =>
    btn.addEventListener('click', () => engine.selectQuest(btn.dataset.scenario)));
  formEl.addEventListener('submit', e => {
    e.preventDefault();
    if (busy || !inputEl.value.trim()) return;
    triggerNextSample(inputEl.value.trim());
    inputEl.value = '';
  });
  streamBtn.addEventListener('click', () => {
    if (auto) { auto = false; controls(); }
    else triggerNextSample();
  });
}, {once:true});

// 초기 시나리오 세팅
appendMessage('ai', SCENARIOS.tsundere.opening);
