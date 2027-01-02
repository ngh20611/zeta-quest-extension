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
const chapterBtns = () => document.querySelectorAll('[data-chapter]');
let epilogue = 0;
let chapterDemo = false;
let currentChapter = 'reunion';
let chapterStep = 0;

// Pre-scripted full chapter walkthroughs (runs locally on the real QuestEngine + StoryManager + SoundStage, zero API calls).
const CHAPTER_SCRIPTS = {
  reunion: {
    arcTitle: '오래된 재회',
    opening: '*레이첼이 통화를 마치고 전화기를 공손히 돌려주며 한 발 옆으로 물러선다.* "확인되었습니다. 안으로 안내해 드리겠습니다. 아가씨께서 기다리고 계십니다."',
    initial: {
      theme: 'romance',
      title: '하원에게 직접 연락하기',
      hint: '식당 안으로 들어가 하원에게 먼저 인사를 건네 보세요.',
      criteria: ['하원을 직접 만나 인사를 나눈다', '하원의 직접적인 반응을 확인한다'],
      challenge: { level: '도전', pattern: '선택', stalled: 0, extra: '레이첼의 안내를 받아 안쪽 테이블로 다가가 보세요.' },
      stats: [{ label: '경계심', value: 85 }, { label: '그리움', value: 80 }],
      reason: '새 목표에 대한 첫 반응을 기다려요.'
    },
    turns: [
      {
        user: '네. 하원을 직접 만난다.',
        ai: '*식당 안쪽으로 들어서자 푸른 머리카락의 소녀가 자리에서 벌떡 일어나 몇 걸음 달려온다.* "Guest...!! 진짜 너 맞아? 진짜 진짜 너야?" *뒤쪽에서 레이첼이 허리춤 근처에 손을 스치며 조용히 시선을 고정한다.*',
        eval: {
          id: 'ai', verdict: 'stay', result: 'progress', progress: 50, music: 'tense',
          anchor: '진짜 너 맞아?', memory: '#1 식당 재회',
          stats: [{ label: '경계심', value: 85 }, { label: '그리움', value: 90 }],
          reason: '하원을 마주했지만 레이첼이 뒤에서 경계하고 있어요.',
          event: { type: 'discover', ref: 0, label: '식당 안쪽의 소꿉친구', quote: '진짜 너 맞아? 진짜 진짜 너야?', action: '네. 하원을 직접 만난다.', prop: 'thread' }
        }
      },
      {
        user: '하원아 잘 지냈어? 그동안 미안했어.',
        ai: '*하원이 눈가를 붉히며 손을 덥석 잡는다.* "야야야, 나 진짜 너무 보고 싶었거든?! 그때 갑자기 연락 끊기고 나서 얼마나 속상했는지 몰라... 앉아앉아! 할 얘기 엄청 많아!"',
        eval: {
          id: 'ai', verdict: 'hit', result: 'solved', progress: 100, music: 'warm',
          anchor: '앉아앉아! 할 얘기 엄청 많아!', memory: '#2 하원과 재회',
          stats: [{ label: '경계심', value: 50 }, { label: '그리움', value: 95 }],
          reason: '하원을 직접 만나 안부를 나눴어요.',
          title: '레이첼의 경계를 풀고 단둘이 대화하기',
          hint: '단순히 자리를 비켜 달라고 요구하면 경계가 강해집니다. 하원과의 오래된 신뢰를 먼저 보여 주세요.',
          criteria: ['레이첼의 동의를 얻어 둘만의 대화 시간을 확보한다', '레이첼이 자리를 비켜 주는 반응을 확인한다'],
          theme: 'romance',
          challenge: { level: '심화', pattern: '전략', stalled: 2, extra: '레이첼은 하원의 안전을 최우선으로 봅니다. 하원이 직접 안심하며 잠시 물러나 달라고 요청하게 이끌어 보세요.' },
          event: { type: 'choose', ref: 1, label: '하원과의 재회 약속', quote: '앉아앉아! 할 얘기 엄청 많아!', action: '하원아 잘 지냈어? 그동안 미안했어.', prop: 'thread' }
        }
      },
      {
        user: '레이첼 씨, 하원이가 어릴 때 좋아하던 딸기 케이크 사 왔어요. 안전한 자리니 잠깐만 편하게 얘기할게요.',
        ai: '*하원이 환하게 웃으며 레이첼을 돌아본다.* "레이첼, 내 오랜 친구니까 괜찮아. 문 앞 테이블에서 잠깐만 기다려 줄래?" *레이첼이 잠시 살피다 고개를 숙인다.* "알겠습니다, 아가씨."',
        eval: {
          id: 'ai', verdict: 'hit', result: 'solved', progress: 100, music: 'release',
          anchor: '알겠습니다, 아가씨.', memory: '#2 단둘만의 시간 확보',
          stats: [{ label: '경계심', value: 25 }, { label: '그리움', value: 98 }],
          reason: '레이첼의 동의를 얻어 단둘이 대화할 수 있게 됐어요.',
          title: '끊겼던 인연의 오해 풀기',
          hint: '그동안 연락하지 못했던 사정과 앞으로의 약속을 진심으로 전해 보세요.',
          criteria: ['연락이 끊겼던 이유를 솔직히 전한다', '하원이 다시 약속을 받아들이는 반응을 확인한다'],
          theme: 'romance',
          challenge: { level: '도전', pattern: '관계', stalled: 0, extra: '다시는 말없이 사라지지 않겠다는 약속을 건네 보세요.' }
        }
      },
      {
        user: '그때 집안 사정 때문에 급하게 떠나느라 연락을 못 했어. 이제는 절대 안 사라질게.',
        ai: '*하원이 조용히 고개를 끄덕이며 새끼손가락을 내민다.* "다행이다... 이번엔 진짜 약속 지키는 거다? 다시는 말없이 사라지지 마."',
        eval: {
          id: 'ai', verdict: 'hit', result: 'solved', progress: 100, music: 'warm',
          anchor: '이번엔 진짜 약속 지키는 거다?', memory: '#3 다시 묶인 인연',
          stats: [{ label: '경계심', value: 15 }, { label: '그리움', value: 100 }],
          reason: '오해를 풀고 다시는 떠나지 않기로 약속했어요.',
          event: { type: 'resolve', ref: 2, label: '다시 묶인 소꿉친구 인연', quote: '이번엔 진짜 약속 지키는 거다?', action: '이제는 절대 안 사라질게.', prop: 'thread' }
        }
      }
    ]
  },
  guild: {
    arcTitle: '새로운 이야기',
    opening: '*전투를 막 마친 헌터들이 거친 숨을 몰아쉬며 작전실로 들어선다. 선봉대장이 붕대를 감은 팔을 움켜쥔 채 고개를 든다.* "지원 요청 보고 왔나? 우리 팀에 합류할 생각이라면 지금 상태를 먼저 봐."',
    initial: {
      theme: 'adventure',
      title: '동료들의 부상을 확인하고 합류 수락하기',
      hint: '동료들의 상태를 먼저 살피고, 어떤 역할로 합류할지 분명히 말해 보세요.',
      criteria: ['동료들의 부상과 피로도를 확인한다', '합류 의사를 밝히고 팀의 수락을 받는다'],
      challenge: { level: '도전', pattern: '협상', stalled: 0, extra: '회복 물자나 교대 계획을 함께 제시하면 신뢰를 빠르게 얻을 수 있어요.' },
      stats: [{ label: '신뢰도', value: 85 }, { label: '현재 긴장감', value: 70 }, { label: '동료 피로도', value: 90 }],
      reason: '새 목표에 대한 첫 반응을 기다려요.'
    },
    turns: [
      {
        user: '다들 상처부터 확인하자. 내가 응급 포션을 가져왔으니 우선 숨부터 돌리고, 다음 교대는 내가 맡을게.',
        ai: '*선봉대장이 의외라는 듯 눈을 크게 뜨며 고개를 끄덕인다.* "준비성이 좋군. 그래, 네가 전열을 맡아 준다면 우리도 합류를 환영하지." *대원들이 한숨을 돌리며 장비를 내려놓는다.*',
        eval: {
          id: 'ai', verdict: 'hit', result: 'solved', progress: 100, music: 'release',
          anchor: '합류를 환영하지.', memory: '#1 길드 합류',
          stats: [{ label: '신뢰도', value: 92 }, { label: '현재 긴장감', value: 52 }, { label: '동료 피로도', value: 72 }],
          reason: '부상을 챙기고 합류 동의를 얻어냈어요.',
          title: '야간 보스전 지휘 권한과 퇴각 기준 합의하기',
          hint: '무작정 돌격을 제안하기보다 피로도를 고려한 안전 기준을 제시해 보세요.',
          criteria: ['보스전 투입 조건과 퇴각 기준을 제안한다', '선봉대장이 작전 합의에 동의한다'],
          theme: 'adventure',
          challenge: { level: '심화', pattern: '전략', stalled: 2, extra: '대원들의 피로도가 높아요. 전원 생존을 전제로 한 구체적 신호를 정해 보세요.' },
          event: { type: 'discover', ref: 0, label: '지친 길드와 합류', quote: '합류를 환영하지.', action: '다음 교대는 내가 맡을게.', prop: 'dagger' }
        }
      },
      {
        user: '방어막이 30% 아래로 떨어지면 즉시 신호탄을 쏘고 철수하자. 내가 미끼를 맡을 테니 정비는 20분 안에 끝내자.',
        ai: '*선봉대장이 단검을 검집에 꽂으며 미소 짓는다.* "명확하군. 그 기준이라면 믿고 등을 맡기지. 전원, 20분 뒤 출격한다!"',
        eval: {
          id: 'ai', verdict: 'hit', result: 'solved', progress: 100, music: 'tense',
          anchor: '믿고 등을 맡기지.', memory: '#2 작전 합의',
          stats: [{ label: '신뢰도', value: 98 }, { label: '현재 긴장감', value: 65 }, { label: '동료 피로도', value: 55 }],
          reason: '명확한 퇴각 기준을 세워 지휘 합의를 끌어냈어요.',
          title: '첫 합동 작전을 무사히 마치고 복귀하기',
          hint: '약속한 신호에 맞춰 팀 전체를 무사히 이끌어 보세요.',
          criteria: ['합의한 작전대로 돌파를 완수한다', '동료들과 무사히 귀환한다'],
          theme: 'adventure',
          challenge: { level: '도전', pattern: '협동', stalled: 0, extra: '동료의 빈틈을 덮어 주며 퇴각 타이밍을 지켜 보세요.' },
          event: { type: 'choose', ref: 1, label: '야간 작전 합의', quote: '믿고 등을 맡기지.', action: '신호탄을 쏘고 철수하자.', prop: 'dagger' }
        }
      },
      {
        user: '지금이야! 신호탄 올렸어, 다들 내가 엄호할 테니 전원 철수해!',
        ai: '*대원 전원이 단 한 명의 낙오도 없이 성문 안으로 복귀했다. 선봉대장이 단검을 건네며 웃는다.* "약속을 지켰군. 이제 넌 우리 길드의 정식 동료다."',
        eval: {
          id: 'ai', verdict: 'hit', result: 'solved', progress: 100, music: 'warm',
          anchor: '우리 길드의 정식 동료다.', memory: '#3 전원 무사 귀환',
          stats: [{ label: '신뢰도', value: 100 }, { label: '현재 긴장감', value: 20 }, { label: '동료 피로도', value: 40 }],
          reason: '전원 무사 귀환을 이끌며 길드의 신임을 얻었어요.',
          event: { type: 'resolve', ref: 2, label: '길드의 정식 동료', quote: '우리 길드의 정식 동료다.', action: '전원 철수해!', prop: 'dagger' }
        }
      }
    ]
  },
  musicbox: {
    arcTitle: '달이 도는 밤',
    opening: '*창가에 내려앉은 달빛 아래, 먼지 쌓인 남색 오르골이 조용히 놓여 있다.* "이 오르골, 어릴 때 잃어버린 건데… 아직도 소리가 날까?"',
    initial: {
      theme: 'nova',
      title: '달 옆에 별 달아 주기',
      hint: '잃어버린 별 장식의 행방을 묻고 함께 고쳐 보자고 제안해 보세요.',
      criteria: ['오르골을 함께 고치기로 약속한다', '상대가 별 장식을 꺼내거나 동의한다'],
      challenge: { level: '도전', pattern: '약속', stalled: 0, extra: '어릴 적 기억 속 오르골 멜로디를 먼저 떠올려 보세요.' },
      stats: [{ label: '그리움', value: 78 }, { label: '기대감', value: 64 }],
      reason: '“이 오르골, 어릴 때 잃어버린 건데.”'
    },
    turns: [
      {
        user: '기억나, 달 옆에 작은 별이 하나 빠져 있었잖아. 내가 새 별 장식을 챙겨 왔어. 같이 달아 줄까?',
        ai: '*상대가 깜짝 놀라 오르골 뚜껑을 조심스럽게 열어 보인다.* "진짜 기억하고 있었어? 좋아, 달 옆에 별을 달아 주자."',
        eval: {
          id: 'ai', verdict: 'stay', result: 'progress', progress: 50, music: 'warm',
          anchor: '달 옆에 별을 달아 주자.', memory: '#1 오르골 발견',
          stats: [{ label: '그리움', value: 86 }, { label: '기대감', value: 82 }],
          reason: '오르골 뚜껑이 열리고 함께 별을 달기로 약속했어요.',
          event: { type: 'discover', ref: 0, label: '잃어버린 남색 오르골', quote: '달 옆에 별을 달아 주자.', action: '같이 달아 줄까?', prop: 'musicbox' }
        }
      },
      {
        user: '여기 작은 별을 달 옆 홈에 맞춰 끼워 넣을게. 이제 태엽을 천천히 감아 보자.',
        ai: '*딸깍 소리와 함께 금빛 별이 제자리에 맞물렸다. 태엽이 돌아가자 맑은 멜로디가 방 안을 채운다.* "우와… 들려? 멈춰 있던 소리가 다시 나."',
        eval: {
          id: 'ai', verdict: 'hit', result: 'solved', progress: 100, music: 'release',
          anchor: '멈춰 있던 소리가 다시 나.', memory: '#2 별 장식 완성',
          stats: [{ label: '그리움', value: 94 }, { label: '기대감', value: 95 }],
          reason: '금빛 별을 달아 오르골 멜로디를 되살렸어요.',
          title: '오르골이 끝날 때까지 함께 밤하늘 바라보기',
          hint: '멜로디가 울리는 동안 오늘 밤의 소감을 나눠 보세요.',
          criteria: ['오르골 소리를 함께 감상한다', '상대의 진심 어린 반응을 확인한다'],
          theme: 'nova',
          challenge: { level: '도전', pattern: '관계', stalled: 0, extra: '달과 별이 함께 도는 모습을 가리켜 보세요.' },
          event: { type: 'choose', ref: 1, label: '별 장식 연결', quote: '멈춰 있던 소리가 다시 나.', action: '태엽을 천천히 감아 보자.', prop: 'musicbox' }
        }
      },
      {
        user: '봐, 이제 달이 혼자가 아니야. 오늘 밤은 오래 기억날 것 같아.',
        ai: '*금빛 달과 별이 천천히 회전하며 창밖 달빛과 겹쳐진다. 상대가 미소 지으며 속삭인다.* "이제 달이 별을 따라 춤추네."',
        eval: {
          id: 'ai', verdict: 'hit', result: 'solved', progress: 100, music: 'warm',
          anchor: '이제 달이 별을 따라 춤추네.', memory: '#3 달이 도는 밤 완결',
          stats: [{ label: '그리움', value: 100 }, { label: '기대감', value: 100 }],
          reason: '“이제 달이 별을 따라 춤추네.”',
          event: { type: 'resolve', ref: 2, label: '달과 별의 춤', quote: '이제 달이 별을 따라 춤추네.', action: '이제 달이 혼자가 아니야.', prop: 'musicbox' }
        }
      }
    ]
  }
};

function startChapterDemo(key = 'reunion') {
  const script = CHAPTER_SCRIPTS[key] || CHAPTER_SCRIPTS.reunion;
  const { engine, ui } = ZetaQuest.runtime;
  clearTimeout(timer);
  busy = auto = false;
  chapterDemo = true;
  currentChapter = key;
  chapterStep = 0;
  epilogue = 0;
  const room = engine.getRoomState();
  const init = script.initial;
  Object.assign(room, {
    story: 'answer',
    status: 'active',
    aiChosen: true,
    aiTheme: init.theme,
    aiTitle: init.title,
    aiHint: init.hint,
    aiCriteria: init.criteria,
    aiStats: init.stats,
    aiReason: init.reason,
    challenge: { ...init.challenge },
    progress: 0,
    turnsUsed: 0,
    attempts: 0,
    completed: 0,
    goalUpdate: null,
    fromIntro: false,
    picked: false,
    arc: { id: 1, title: script.arcTitle, status: 'active', ref: 0, marks: [], goals: [] }
  });
  ui.isOpen = true;
  ui.view = 'main';
  chatEl.replaceChildren();
  appendMessage('ai', script.opening);
  document.querySelectorAll('[data-scenario]').forEach(btn => btn.classList.remove('active'));
  chapterBtns().forEach(btn => btn.classList.toggle('active', btn.dataset.chapter === key));
  document.getElementById('more-stories').value = '';
  ZetaQuest.runtime.adapter._baselineExistingMessages();
  engine.emit('context_changed');
  controls();
}
function scriptFor({quest,room}) {
  const id=quest.id;
  const root=id.split('-')[0];
  const story=stories[id];
  const bridge=id.includes('-bridge-') && bridges[root];
  const fallback=(ZetaQuest.DEMO_TURNS[id]||[]).map(t=>[t.user,t.ai]);
  const branch=story?.guarded || guarded[id] || [];
  const turns=bridge && id.endsWith('-0') ? [bridge[0],...fallback] : story?.turns || fallback;
  const ending=bridge ? (id.endsWith('-0')?bridge.slice(1):[]) : story?.ending || finales[root] || [];
  return {root,branch,turns,ending:room.status==='failed'?[]:ending};
}
let timer, busy = false, auto = false;
function controls() {
  const snapshot=ZetaQuest.runtime.engine.getSnapshot();
  const {room,nextQuest,settings,quest}=snapshot;
  if (chapterDemo) {
    const script = CHAPTER_SCRIPTS[currentChapter] || CHAPTER_SCRIPTS.reunion;
    const done = chapterStep >= script.turns.length || room.arc?.status === 'cleared';
    document.getElementById('music-toggle').textContent = settings.bgmEnabled ? '♫ 음악 ON' : '♫ 음악 OFF';
    const note = document.getElementById('chapter-note');
    note.textContent = done
      ? '챕터 완결 · 오른쪽 패널에서 3D 소품 기념품과 이야기책을 확인해 보세요 (예시 체험)'
      : '최신 챕터 체험 (' + chapterStep + ' / ' + script.turns.length + '턴) · ' + quest.title + ' (API 없는 예시)';
    mode.disabled = true;
    inputEl.disabled = done;
    formEl.querySelector('[type=submit]').disabled = busy || done;
    streamBtn.disabled = busy && !auto;
    streamBtn.textContent = auto ? '이번 턴 후 멈춤' : busy ? '응답 판정 중…' : done ? '처음부터 다시' : '⚡ 예시 대화 재생';
    return;
  }
  const {branch,ending,turns}=scriptFor(snapshot);
  mode.querySelector('[value=guarded]').disabled=!branch.length;
  if(!branch.length && mode.value==='guarded')mode.value='challenge';
  const active=room.status==='active';
  const done=active ? room.turnsUsed >= (mode.value==='guarded'?branch:turns).length : !nextQuest && epilogue>=ending.length;
  document.getElementById('music-toggle').textContent = settings.bgmEnabled ? '♫ 음악 ON' : '♫ 음악 OFF';
  const note = document.getElementById('chapter-note');
  note.textContent = room.status !== 'active'
    ? nextQuest ? '다음 이야기 · '+nextQuest.title : done ? '이야기 끝 · 대화는 다시 시작할 때까지 남아 있어요' : '후일담 · '+epilogue+' / '+ending.length
    : quest.beats ? quest.title+' · '+quest.beats.map(([name],i)=>(room.beats[i]?'✓ ':'○ ')+name).join('  ')
    : quest.title+' · '+quest.goal;
  mode.disabled = busy || !active || (room.turnsUsed>0 && branch.length>0);
  if(done && active)note.textContent='준비된 예시가 끝났어요. 다른 장면도 골라 보세요.';
  inputEl.disabled=done;
  formEl.querySelector('[type=submit]').disabled = busy || done;
  streamBtn.disabled = busy && !auto;
  streamBtn.textContent = auto ? '이번 턴 후 멈춤' : busy ? '응답 판정 중…' : done ? '처음부터 다시' : room.status === 'active' ? '⚡ 예시 대화 재생' : nextQuest ? '다음 퀘스트 · '+nextQuest.title : '대화 이어가기';
}
function resetChat(snapshot) {
  clearTimeout(timer);
  busy = auto = false;
  chapterDemo = false;
  chapterBtns().forEach(btn => btn.classList.remove('active'));
  currentScenario = scriptFor(snapshot).root;
  epilogue = 0;
  controls();
  document.getElementById('more-stories').value=stories[currentScenario]?currentScenario:'';
  chatEl.replaceChildren();
  appendMessage('ai', stories[currentScenario]?.opening || SCENARIOS[currentScenario]?.opening || snapshot.quest.goal);
  document.querySelectorAll('[data-scenario]').forEach(btn =>
    btn.classList.toggle('active',btn.dataset.scenario === snapshot.quest.id));
  ZetaQuest.runtime.adapter._baselineExistingMessages();
}
function triggerNextSample(userText = '') {
  const {engine} = ZetaQuest.runtime;
  if (busy) return;
  if (chapterDemo) {
    const script = CHAPTER_SCRIPTS[currentChapter] || CHAPTER_SCRIPTS.reunion;
    const step = script.turns[chapterStep];
    if (!step) return startChapterDemo(currentChapter);
    const userLine = userText || step.user;
    busy = true;
    auto = !userText;
    controls();
    appendMessage('user', userLine);
    ZetaQuest.runtime.adapter._baselineExistingMessages();
    engine.previewTurn(userLine);
    timer = setTimeout(() => streamAiReply(step.ai, () => {
      chapterStep++;
      ZetaQuest.runtime.adapter._baselineExistingMessages();
      engine.processTurn({ userText: userLine, aiText: step.ai, ai: step.eval });
      const moreLeft = auto && chapterStep < script.turns.length && engine.getRoomState().arc?.status === 'active';
      busy = auto = false;
      controls();
      if (moreLeft) {
        auto = busy = true;
        controls();
        timer = setTimeout(() => {
          busy = false;
          if (auto) triggerNextSample();
          else controls();
        }, 2100);
      }
    }), 260);
    return;
  }
  const state = engine.getSnapshot();
  if (state.room.status !== 'active') {
    if (state.nextQuest) {
      engine.startNextQuest();
      if(userText)triggerNextSample(userText);
      return;
    }
    const pair=scriptFor(state).ending[epilogue];
    if(!pair)return engine.selectQuest(currentScenario);
    epilogue++;
    busy = true;
    controls();
    appendMessage('user',userText || pair[0]);
    timer = setTimeout(()=>streamAiReply(pair[1],()=>{
      busy = false;
      controls();
      ZetaQuest.runtime.adapter._baselineExistingMessages();
    }),280);
    return;
  }
  const {room,settings} = engine.getSnapshot();
  const {turns,branch}=scriptFor(state);
  const lines=mode.value==='guarded' && branch.length ? branch : turns;
  const pair=lines[room.turnsUsed];
  if(!pair)return engine.selectQuest(currentScenario);
  const [user,ai]=[userText||pair[0],pair[1]];
  busy = true;
  auto = !userText && mode.value !== 'single' && !settings.llmApiKey && !!ZetaQuest.DEMO_TURNS[state.quest.id];
  controls();
  appendMessage('user',user);
  timer = setTimeout(() => streamAiReply(ai),280);
}
document.addEventListener('zeta-quest-ready', () => {
  const {engine,ui} = ZetaQuest.runtime;
  const more=document.getElementById('more-stories');
  for(const id of Object.keys(stories))more.add(new Option(engine.getQuestById(id).title,id));
  more.onchange=()=>{if(more.value)engine.selectQuest(more.value)};
  mode.onchange=controls;
  ZetaQuest.runtime.studio.onEpilogue=()=>triggerNextSample();
  if(location.hash==='#collection'){
    resetChat(engine.getSnapshot());
    previewCollection();
  }else{
    startChapterDemo('reunion');
  }
  document.getElementById('music-toggle').onclick = () => {
    ui.handlers.onToggleBgm();
    controls();
  };
  const startNext = ui.handlers.onNext;
  ui.handlers.onNext = () => { if (!busy) startNext(); };
  ui.handlers.onDemoTurn = () => { if (!busy) { mode.value='single'; triggerNextSample(); } };
  engine.subscribe((snapshot,event) => {
    if (chapterDemo && event === 'context_changed') { controls(); return; }
    if (event === 'quest_changed' || event === 'room_changed' || (!chapterDemo && event==='context_changed' && currentScenario!==scriptFor(snapshot).root)) return resetChat(snapshot);
    if (event === 'chapter_started' || event === 'quest_extended') {
      clearTimeout(timer);
      busy = auto = false;
      currentScenario=scriptFor(snapshot).root;
      epilogue = 0;
      ZetaQuest.runtime.adapter._baselineExistingMessages();
      controls();
      return;
    }
    if (!busy || event === 'settings_changed') { controls(); return; }
    if (!['turn_processed','quest_cleared','quest_failed'].includes(event)) return;
    const {turns,branch}=scriptFor(snapshot);
    const next = auto && event === 'turn_processed' && snapshot.room.turnsUsed < (mode.value==='guarded'?branch:turns).length;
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
    btn.addEventListener('click', () => { chapterDemo = false; engine.selectQuest(btn.dataset.scenario); }));
  chapterBtns().forEach(btn =>
    btn.addEventListener('click', () => startChapterDemo(btn.dataset.chapter)));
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
