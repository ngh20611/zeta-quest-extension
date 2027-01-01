/**
 * quest-engine.js
 * Zeta Quest 핵심 상태 머신 & 2-모드 판정 엔진 (Strategy 패턴).
 *
 * - 제타 실제 랭킹 Top 3 서사 프리셋 (혐관·츤데레 / 집착·피폐·질투 / 로판·빙의·생존) + 커스텀
 * - 채팅방별(roomId) 독립 상태 및 업적 저장 (chrome.storage.local + localStorage 폴백)
 * - Strategy 패턴:
 *   1) LocalRuleJudge (기본, 외부 API 호출 0건, 요금 0원, 0.01초 즉시 판정)
 * - 2턴 이하 임박 시 장르별 공략 힌트 + 클리어 시 '#맛제타' MVP 턴 1클릭 공유 텍스트 생성
 */
(function (root) {
  'use strict';

  const ZQ = (root.ZetaQuest = root.ZetaQuest || {});

  const STORAGE_KEY = 'zeta_quest_state_v2';

  // A quest selects an object, while theme, score and finish stay independent.
  const ornaments=ZQ.ornaments={
    tsundere:'꽃 로켓',obsession:'가넷 하트',moon:'별빛 초승달',butterfly:'비취 나비',
    ropan:'왕관',custom:'프리즘',lantern:'등불',compass:'나침반',
    voyage:'여행 가방',nova:'고리 행성',stage:'마이크',nocturne:'촛불',
    star:'별',hourglass:'모래시계',cup:'트로피',key:'열쇠',ring:'반지',sword:'검',home:'집'
  };
  const settings=[
    ['nova','성간 · SF',/우주선|우주[ ]?정거장|행성[ ]?궤도|성간[ ]?항해|우주[ ]?함대|우주복|함선|은하계/],
    ['nocturne','심야 괴담',/괴담|폐교|유령|귀신|흉가|좀비|아포칼립스|심령|강령술/],
    ['stage','무대 위 스포트라이트',/아이돌|오디션|연습생|안무|데뷔[ ]?무대|리허설|콘서트|공연장|무대[ ]?뒤/],
    ['voyage','설레는 여행',/수학여행|공항|비행기|체크인|탑승권|탑승구|여행[ ]?가방|여객기|배낭여행/]
  ];
  function setting(rows){
    for(const row of rows.slice(-6).reverse()){
      const match=settings.find(([, ,pattern])=>pattern.test(row));
      if(match)return match[0];
    }
  }
  const collections={
    voyage:['voyage','compass','star','hourglass'],nova:['nova','custom','star','compass'],
    stage:['stage','star','cup','hourglass'],nocturne:['nocturne','lantern','key','hourglass']
  };
  function rotate(room){
    if(!room.story||!room.target)return;
    const key=(room.sceneScore||room.questId)+'/'+room.target;
    if(room.artKey===key)return;
    const main=room.sceneScore||objects.get(room.questId)||room.questId;
    const kind=ZQ.sceneGoals.goals[room.target]?.kind;
    const pool=collections[main]||[Object.hasOwn(ornaments,main)?main:'custom',
      kind==='장소'?'compass':kind==='행동'?'key':'star','hourglass','lantern','custom'];
    const recent=room.artHistory||[];
    const id=pool.find(x=>!recent.includes(x))||pool.find(x=>x!==recent[0]);
    room.artHistory=[id,...recent].slice(0,3);
    room.artKey=key;
  }
  const finishes=ZQ.finishes={
    rose:['로즈골드',0xffc698,0xff498b],jade:['비취',0xffce71,0x00caa6],
    frost:['빙하',0xc2e8ff,0x398aff],violet:['자수정',0xe6d0ff,0x9655ff],
    amber:['호박',0xffcf66,0xff821f],ruby:['루비',0xffe2bf,0xc11639]
  };
  const objects=new Map(Object.entries({
    adventure:'sword',mystery:'compass',family:'home',comfort:'lantern',friends:'star',
    rival:'cup',work:'hourglass',repair:'key',romance:'ring',conversation:'custom',
    'tsundere-next':'hourglass','tsundere-next-next':'ring',
    'obsession-next':'key','obsession-next-next':'compass',
    'ropan-next':'key','ropan-next-next':'cup'
  }));
  function resolveOrnament(q,design,choice={}){
    const previous=q.origin && (objects.get(q.origin) || q.theme);
    const bridge=previous && (previous===q.theme ? (previous==='key'?'star':'key') : q.theme);
    const auto=objects.get(design) || design || q.sceneArt || q.sceneScore || bridge || objects.get(q.id) || q.theme;
    const model=Object.hasOwn(ornaments,choice.model)?choice.model:'auto';
    const finish=Object.hasOwn(finishes,choice.finish)?choice.finish:'auto';
    const id=model==='auto'?auto:model;
    return {id,model,finish,palette:finishes[finish]?.slice(1) || null};
  }

  const QUEST_PRESETS = [
    {
      id: 'tsundere',
      theme: 'tsundere',
      genre: '혐관 · 티키타카',
      title: '철벽 무너뜨리기',
      goal: '5턴 안에 차가운 캐릭터의 설렘·동요 반응 끌어내기',
      maxTurns: 5,
      targetMetric: 'affection',
      secondaryLabel: '설렘 온도',
      clearThreshold: 75,
      startAffection: 34,
      startTension: 28,
      keywords: [],
      hints: [
        '직접 고백보다 시선·거리감을 좁히는 *행동 지문*을 섞으면 방어선이 빨리 흔들립니다.',
        '캐릭터가 차갑게 말해도 *귀끝·시선 회피* 같은 동요 지문을 콕 집어 파고드세요.',
        '상대의 숨긴 진심이나 챙겨줬던 사소한 행동을 부드럽게 언급해 보세요.'
      ]
    },
    {
      id: 'obsession',
      theme: 'obsession',
      genre: '위험한 집착',
      title: '붙잡는 손에서 대화로',
      goal: '6턴 안에 상대가 손을 놓고 대화를 제안하게 하기',
      maxTurns: 6,
      targetMetric: 'obsession',
      secondaryLabel: '관계 회복',
      beats: [['자유롭게 놓아주기', /손(?:목)?을.{0,8}(놓|풀)|비켜선|길을 열/],['대화 제안', /얘기하자|이야기하자|네 얘기를 듣|듣고 싶|네 말을 들을/]],
      clearThreshold: 100,
      startAffection: 30,
      startTension: 52,
      keywords: [],
      hints: [
        '지금은 나가야 해. 문을 열어 주겠어?',
        '무슨 일이 있었는지 서로 차분히 얘기할까?'
      ]
    },
    {
      id: 'ropan',
      theme: 'ropan',
      genre: '황실 · 로판',
      title: '파멸 플래그 회피',
      goal: '8턴 안에 적대적 인물(공작·황제·기사단장)의 경계를 풀고 신뢰 얻기',
      maxTurns: 8,
      targetMetric: 'trust',
      secondaryLabel: '생존 신뢰도',
      clearThreshold: 75,
      startAffection: 22,
      startTension: 68,
      keywords: [],
      hints: [
        '원작의 악역처럼 굴지 말고 *무기를 내리거나 한 발 물러서는* 비적대 행동을 취하세요.',
        '감정 호소보다 상대에게 이익이 되는 구체적인 거래·계약 조건을 제시해 보세요.',
        '경계가 조금 누그러졌을 때 진심 어린 맹세나 공동의 목표를 제안하면 신뢰가 급상승합니다.'
      ]
    }
  ];

  // 제타 실제 플레이 감성을 그대로 담은 장르별 데모 턴 시나리오
  const DEMO_TURNS = {
    tsundere: [
      {
        user: '*교실 창가로 한 걸음 더 다가가며* 아까부터 왜 내 눈을 못 마주쳐?',
        ai: '*귀끝이 살짝 붉어지며 황급히 시선을 피한다.* "네가 올 줄 알고 기다렸어. 같이 갈래?"'
      },
      {
        user: '그럼 왜 내 우산 들고 교문 앞에서 한 시간이나 기다렸어?',
        ai: '*멈칫하더니 빨개진 얼굴을 우산 뒤로 숨긴다.* "바보야, 네가 비 맞고 갈까 봐 기다렸어. …내일도 같이 갈래?"'
      },
      {
        user: '*부드럽게 웃으며 손을 살짝 잡는다* 솔직하게 말해줘. 나 기다렸지?',
        ai: '*심장이 크게 두근거리는 소리가 들릴 듯 얼굴이 달아오른다.* "...어, 조금은 보고 싶었어. 고마워, 와줘서."'
      }
    ],
    obsession: [
      {
        user: '*시계를 보며 자리에서 일어난다* 늦었네. 아까 연락 온 선배 만나러 가봐야겠어.',
        ai: '*웃음이 멎으며 손목을 세게 잡는다. 눈빛이 어두워진다.* "어디 가려고. 내 허락 없이 그 놈을 만나겠다고?"'
      },
      {
        user: '손을 놓아 줘. 그다음에 이야기하자.',
        ai: '*잡고 있던 손목을 놓고 문에서 비켜선다.* "그래. 네가 가고 싶으면 가도 돼."'
      },
      {
        user: '고마워. 이제 무슨 일이 있었는지 말해 줄래?',
        ai: '*조심스럽게 의자를 내준다.* "우리 잠깐 얘기하자. 나도 네 얘기를 듣고 싶어."'
      }
    ],
    ropan: [
      {
        user: '*단검을 바닥에 내려놓고 두 손을 들어 보이며* 공작님, 오늘 밤 연회에서 은잔을 드시면 안 됩니다.',
        ai: '*차가운 눈으로 잠시 노려보더니 겨누던 검을 미세하게 내린다.* "흥, 흥미롭군. 함정이 아니라는 걸 어떻게 증명하지?"'
      },
      {
        user: '*봉인된 명령서를 내민다.* 황실의 인장입니다. 제 목숨을 살려주시면 독을 탄 시종을 찾아내죠.',
        ai: '*긴장이 풀린 듯 잔을 내려놓으며 고개를 끄덕인다.* "솔직히... 내가 오해했을지도 모르겠군. 그 거래, 받아들이지."'
      },
      {
        user: '*정중히 손을 내밀며* 시종이 자백했습니다. 이제 제 가족도 북부로 데려가 주시겠어요?',
        ai: '*눈빛이 부드러워지며 내민 손을 굳게 잡는다.* "이제 그대를 믿어. 내 이름을 걸고 맹세하지. 그대와 가족 모두 내가 지켜줄게."'
      }
    ]
  };

  // Each continuation looks for two story events in character replies.
  // Reuse the four art and audio themes across independent, event-based goals.
  // Allow more replies when success depends on another character changing their stance.
  const challengeTurns = {
    conversation:4, family:4, work:5, friends:6, romance:6,
    adventure:6, mystery:7, comfort:7, rival:8, repair:8
  };
  const sceneQuests = [
    ['adventure','판타지 · 모험','동료와 작전 세우기','compass',
      ['위험 파악',/위험|적은|약점|함정|괴물|적이|조심/,'앞에 어떤 위험이 있어?','저 앞에 함정이 있어. 조심해.'],
      ['협력 약속',/함께|같이|맡을게|도와줄|엄호|네 편/,'우리 역할을 나눌까?','좋아, 내가 앞을 맡을게. 같이 가자.']],
    ['mystery','비밀 · 미스터리','숨겨진 단서 찾기','compass',
      ['단서 발견',/단서|흔적|증거|목격|발자국|발견/,'처음 이상했던 게 뭐였어?','이상한 발자국을 발견했어.'],
      ['다음 조사 정하기',/조사하|확인하|찾아보|따라가|추적하|가 보자/,'다음엔 어디부터 살펴볼까?','흔적을 따라가 보자.']],
    ['friends','청춘 · 소동극','같이할 일 정하기','custom',
      ['활동 제안',/어때|가자|하자|해볼까|할래|갈래/,'다 같이 뭘 하면 재밌을까?','사진을 찍는 건 어때?'],
      ['참여 약속',/나도|같이|함께|참여|끼워|맡을게/,'너도 올 거지?','나도 같이 갈게.']],
    ['rival','라이벌 · 승부욕','라이벌의 인정 받기','ropan',
      ['도전 수락',/승부|덤벼|좋아|받아들|해 보자|붙자/,'한 번 겨뤄 볼래?','좋아, 승부를 받아들이지.'],
      ['실력 인정',/인정|잘했|제법|실력 있|대단|놀랍/,'어땠어? 솔직히 말해 줘.','네 실력은 인정할게.']],
    ['repair','엇갈린 재회','오해 풀기','obsession',
      ['속마음 확인',/서운|속상|질투|오해했|걱정했|화났/,'어떤 부분이 제일 마음에 걸렸어?','사실 많이 서운했어.'],
      ['화해 신호',/미안해|사과|풀자|화해|이해했|다시 시작/,'우리 차분하게 다시 얘기할까?','미안해. 이제 오해를 풀자.']],
    ['romance','설레는 로맨스','다음 만남 약속하기','tsundere',
      ['함께할 마음 확인',/같이|함께|보고 싶|데이트|만나자|좋아해/,'우리 둘이 시간을 보낼까?','나도 같이 있고 싶었어.'],
      ['일정 정하기',/내일|주말|모레|오늘 저녁|[0-9]+시|요일/,'언제가 편해?','이번 주말에 만나자.']],
    ['comfort','밤의 위로','마음을 나눌 시간','lantern',
      ['고민 듣기',/힘들|힘들었|지쳤|불안|외로|걱정|두려/,'괜찮다면 무슨 일인지 들려줄래?','조금 지쳤어.'],
      ['안도 확인',/고마워|편해졌|안심|괜찮아졌|나아졌/,'답을 찾지 않아도 돼. 곁에 있을게.','고마워. 한결 편해졌어.']],
    ['family','따뜻한 일상','서로의 하루 나누기','lantern',
      ['하루 이야기 듣기',/오늘|어제|아까|아침|저녁|하루/,'오늘은 어떤 하루였어?','오늘 아침부터 좀 바빴어.'],
      ['챙겨 주는 말 듣기',/밥 먹|밥은|쉬어|걱정|고맙|고마워|챙겨/,'나도 잠깐 쉬려고. 같이 있을까?','그래, 밥은 먹었어?']],
    ['work','오피스 드라마','한 팀으로 일하기','custom',
      ['할 일 확인',/업무|보고서|회의|마감|작업|일정|자료/,'오늘 제일 급한 일이 뭘까요?','보고서 마감이 내일이에요.'],
      ['역할 나누기',/맡을|맡아|나눠|도울|도와|부탁|같이/,'제가 맡으면 좋을 부분이 있나요?','자료 정리를 부탁해요.']],
    ['conversation','자유 서사','서로 알아가기','custom',
      ['취향이나 생각 듣기',/나는|내가|난 |좋아|원해|생각해|즐겨/,'요즘 제일 마음이 가는 게 뭐야?','난 요즘 산책을 즐겨.'],
      ['질문 돌려받기',/너는|넌 |그대는|당신은|어때|궁금해/,'나한테도 궁금한 게 있어?','너는 어떤 걸 좋아해?']]
  ].map(([id,genre,title,theme,...steps])=>{
    DEMO_TURNS[id]=steps.map(([, ,user,ai])=>({user,ai}));
    return {id,genre,title,theme,goal:steps.map(s=>s[0]).join(' · '),beats:steps.map(s=>s.slice(0,2)),
      hints:steps.map(s=>s[2]),maxTurns:challengeTurns[id],clearThreshold:100,secondaryLabel:'장면',
      targetMetric:'events',startAffection:50,startTension:20,keywords:[]};
  });

  const chapters = new Map();
  const sequels = new Map();
  function chapter(previous, title, beats, pairs) {
    const base = chapters.get(previous) || QUEST_PRESETS.find(q=>q.id===previous);
    const id = previous + '-next';
    const quest = {...base,id,title,beats,clearThreshold:100,maxTurns:5,
      secondaryLabel:'장면',goal:beats.map(([name])=>name).join(' · '),
      hints:pairs.map(([user])=>user)};
    chapters.set(id,quest);
    sequels.set(previous,quest);
    DEMO_TURNS[id] = pairs.map(([user,ai])=>({user,ai}));
    return id;
  }

  const date = chapter('tsundere','내일 약속 잡기',[
    ['시간 정하기',/(오전|오후|내일|저녁|아침).{0,9}(시|점심|정오)/],
    ['장소 정하기',/(정문|교문|도서관|버스 정류장|카페).{0,12}(보자|만나|기다릴)/]
  ],[
    ['내일은 몇 시에 갈까?', '*우산을 접으며 시간을 확인한다.* "내일 오후 네 시 어때?"'],
    ['어디로 가면 돼?', '*귀끝이 붉어진다.* "학교 정문 앞에서 기다릴게. 비가 안 와도 와."']
  ]);
  chapter(date,'먼저 고백 듣기',[
    ['둘만의 시간 갖기',/둘이서|둘만|너랑 단둘/],['좋아한다는 말 듣기',/좋아해|좋아했어|사랑해/]
  ],[
    ['*네 시에 정문에 도착한다.* 오늘은 어디 갈까?', '"오늘은 우리 둘이서 잠깐 걸을래? 할 말이 있어."'],
    ['응, 듣고 있어.', '*숨을 삼키고 눈을 마주친다.* "우산은 핑계였어. 나, 너 좋아해."']
  ]);
  const jealousy = chapter('obsession','질투의 이유',[
    ['질투 인정하기',/질투가 났|질투했|질투 나/],['불안의 이유 듣기',/잃을까|떠날까|버려질까/]
  ],[
    ['선배 이야기 때문이야?', '*고개를 떨군다.* "맞아. 질투가 났어."'],
    ['뭐가 그렇게 무서웠어?', '*시선을 내린다.* "네가 떠날까 봐. 결국 나만 남을까 봐."']
  ]);
  chapter(jealousy,'서로의 선 정하기',[
    ['사과 듣기',/미안해|잘못했|사과할/],['선택을 존중받기',/네 선택을 존중|네가 결정해|허락은 필요 없/]
  ],[
    ['불안해도 날 막아선 안 돼.', '"내가 잘못했어. 네가 불편했을 거란 생각도 못 했어."'],
    ['다음엔 내가 고르게 해 줄래?', '*문에서 비켜선다.* "그래. 네 선택을 존중할게."']
  ]);
  const witness = chapter('ropan','시종의 증언',[
    ['배후 알아내기',/배후는|지시한 (자|사람)은/],['증거 확보하기',/(밀서|장부|명령서).{0,10}(건넨|내민|확보|받아)/]
  ],[
    ['공작님, 시종은 누구의 명을 받았답니까?', '*대공이 진술서를 펼친다.* "시종이 지목한 배후는 황실의 재상이오."'],
    ['재상을 고발할 증거가 있나요?', '*시종이 품에 감춘 밀서를 내민다.* "재상의 친필입니다, 영애님."']
  ]);
  chapter(witness,'가문의 누명 벗기기',[
    ['황실에 증거 제출',/(황제|황실).{0,12}(바친|올린|제출|전달)/],['무죄 선고받기',/무죄를 선고|누명이 벗겨|결백을 인정/]
  ],[
    ['대공님, 이 밀서를 황제께 보여 주세요.', '*대공이 황제께 밀서를 바친다.* "폐하, 진범의 필적입니다."'],
    ['폐하, 저희 가문의 이름을 되돌려 주십시오.', '*황제가 옥새를 찍는다.* "영애와 그 가문에 무죄를 선고한다."']
  ]);

  const Storage = {
    async load() {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          return await new Promise((resolve) => {
            chrome.storage.local.get([STORAGE_KEY], (res) => resolve(res[STORAGE_KEY] || null));
          });
        }
      } catch (_) {}
      try {
        const raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    },
    async save(data) {
      data = {...data,settings:{...data.settings,bgmEnabled:true}};
      try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          await new Promise((resolve) => {
            chrome.storage.local.set({ [STORAGE_KEY]: data }, resolve);
          });
          return;
        }
      } catch (_) {}
      try {
        if (root.localStorage) {
          root.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        }
      } catch (_) {}
    }
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  /**
   * Strategy 1: LocalRuleJudge (기본 — 외부 API 0건, 요금 0원, 0.01초 판정)
   */
  // Count each intent once, regardless of repeated words in a message.
  function playerImpact(text, quest) {
    const line = String(text || '').replace(/\s/g,'');
    const cold = /싫어|그만해|저리가|떠날|떠나|거짓말|꺼져|죽여|죽이|배신|믿지않|못믿|안믿|좋아하지않|헤어지|미워/.test(line);
    const warm = !cold && /좋아해|고마|감사|보고싶|손을?잡|안아|사랑|곁에|챙겨|믿|미안|괜찮|지켜|웃으며|미소|쓰다듬|다정|가까이|다가가|함께|도울/.test(line);
    const rival = /다른사람|다른남자|다른여자|데리러|질투|소개팅|전남친|전여친/.test(line);
    const peace = !cold && /(?:칼|검|무기)을?(?:내|놓|거두|버리|버렸)|거래|제안|동맹|맹세|충성|약속|계약|해치지않|도와|살려|물러|무릎|증거/.test(line);
    const affection = cold ? -4 : warm ? 4 : peace ? 2 : 0;
    const tension = cold || rival ? 6 : peace ? -5 : warm ? -3 : 0;
    const progress = {
      affection, obsession: rival ? 5 : cold ? 2 : warm ? 1 : 0,
      trust: peace ? 5 : cold ? -4 : warm ? 3 : 0
    };
    return {progress:progress[quest.targetMetric] || 0, affection, tension};
  }

  // Local evidence only. Never award a character action written in the user's own turn.
  function readScene(quest, aiText) {
    const text = aiText.trim();
    const clauses = text.split(/[.!?。\n]|(?<=않고\s)(?=[^.!?。\n]{0,32}미안해)/).map(s=>s.trim()).filter(Boolean);
    const positive = clauses.filter(line=>!/(않|못\s*해|없|아니|싫|거절|안\s*(믿|좋|만나)|라면|다면|라고 했|척하|거짓)/.test(line));
    const refuse = /보고 싶.{0,8}(없|않)|싫어|그만해|하지 마|거절|저리 가|다가오지|좋아하지 않|믿어.{0,5}없|믿지 않|거두지 않/.test(text);
    const thirdParty = quest.theme==='ropan' && !quest.beats &&
      /(?:시종|하녀|호위병|기사|비서)(?:이|가|은|는|\s*[:：])/.test(text);
    const block = /가로막|손목을.{0,6}잡|도망칠 수 없|허락 없이/.test(text);
    const letGo = positive.some(s=>/손(?:목)?을.{0,8}(놓|풀)|비켜선|길을 열|막지 않을/.test(s));

    const admitted = positive.some(s=>/믿어|맹세|동맹|받아들이|지켜줄|약속하|고개를 끄덕/.test(s));
    const warm = positive.some(s=>/좋아해|보고 싶었|기다렸|같이 갈|사랑해|내일도|고마워/.test(s));
    const tense = block && !letGo;
    let hint = '';
    if (thirdParty) hint = '대공은 어떻게 생각하시는지 직접 듣고 싶습니다.';
    else if (tense) hint = /손목/.test(text) ? '손을 놓아 줘. 그다음에 이야기하자.' : '길을 열어 줘. 얘기를 계속할지는 내가 정할게.';
    else if (refuse) hint = quest.theme==='ropan' ? '한 발 물러서겠습니다. 필요한 증거만 남겨도 될까요?' : '알겠어. 여기서 멈출게.';
    else if (quest.theme==='obsession' && letGo) hint = '고마워. 이제 서로 무슨 일이 있었는지 얘기할까?';
    else if (quest.theme==='ropan' && /증명|함정|의심/.test(text)) hint = '어떤 증거라면 믿으실 수 있겠습니까?';
    else if (quest.theme==='ropan' && admitted) hint = '그럼 서로 무엇을 지킬지 정해 볼까요?';
    else if (quest.theme==='tsundere' && /우산/.test(text)) hint = '그날 우산 챙겨 줘서 고마워. 다음엔 같이 갈래?';
    else if (quest.theme==='tsundere' && /붉어|시선을 피/.test(text)) hint = '지금 대답하지 않아도 돼. 잠깐 같이 걸을까?';
    return {positive,refuse,thirdParty,tense,letGo,admitted,warm,hint};
  }

  class LocalRuleJudge {
    async evaluate({ quest, aiText, userText, currentProgress }) {
      const analysis = ZQ.RoleplayParser.analyzeResponse(aiText);

      let customBonus = 0;
      const customHits = [];
      if (Array.isArray(quest.keywords) && quest.keywords.length > 0) {
        for (const kw of quest.keywords) {
          const clean = kw.trim();
          if (clean && aiText.includes(clean)) {
            customBonus += 18;
            customHits.push(clean);
          }
        }
      }


      const responseDelta =
        quest.targetMetric === 'custom'
          ? Math.max(
              customBonus,
              analysis.deltas.affection,
              analysis.deltas.obsession,
              analysis.deltas.trust
            )
          : (analysis.deltas[quest.targetMetric] || 0) + customBonus;

      const scene = readScene(quest,aiText);
      const blocked = scene.refuse || scene.thirdParty || scene.tense;
      const metricDelta = quest.beats ? 0 : blocked ? (scene.refuse ? -5 : 0) : responseDelta;
      const signals = [...analysis.signals];
      if (customHits.length > 0) {
        signals.unshift({
          label: `목표 키워드: ${customHits[0]}`,
          delta: `+${customBonus}`,
          tone: 'trust'
        });
      }

      const nextProgress = clamp(currentProgress + metricDelta, 0, 100);
      const evidence = quest.targetMetric === 'affection' ? scene.warm
        : quest.targetMetric === 'trust' ? scene.admitted : !quest.keywords?.length || customHits.length > 0;
      const cleared = !blocked && evidence && nextProgress >= quest.clearThreshold;

      let commentary = '';
      if (analysis.flags.isTsundereGap) {
        commentary = '대사는 차갑지만 *지문*에서 강한 설렘·동요가 포착됐습니다!';
      } else if (analysis.flags.isObsessionSpike) {
        commentary = '거친 행동 지문과 독점 대사가 겹치며 집착 스위치가 켜졌습니다!';
      } else if (analysis.flags.isRopanShift) {
        commentary = '적대적 경계가 무너지며 신뢰·동맹 플래그가 열렸습니다!';
      } else if (customHits.length > 0) {
        commentary = `목표 키워드("${customHits[0]}")가 캐릭터 응답에서 확인됐습니다.`;
      } else if (metricDelta >= 12) {
        commentary = '강렬한 감정 반응이 터져 목표에 크게 가까워졌습니다.';
      } else if (metricDelta > 0) {
        commentary = '반응이 오고 있습니다. 한 번 더 과감한 *지문*으로 밀어붙여 보세요.';
      } else {
        commentary = '아직 큰 변화가 없습니다. 구체적인 상황이나 행동 *지문*을 섞어보세요.';
      }

      if (blocked) {
        signals.length=0;
        commentary = scene.thirdParty ? '조연의 행동은 대공의 신뢰에 반영하지 않았어요.'
          : scene.tense ? '상대가 길을 막았어요. 우선 거리를 확보하세요.' : '거절 의사를 확인했어요. 잠시 거리를 두세요.';
      } else if (!cleared && !quest.beats && nextProgress >= quest.clearThreshold) {
        commentary = '아직 상대의 분명한 의사 표현이 필요해요.';
      }
      return {
        mode: 'local',
        metricDelta: !cleared && !quest.beats ? Math.min(metricDelta,quest.clearThreshold-1-currentProgress) : metricDelta,
        affectionDelta: blocked ? (scene.refuse ? -4 : 0) : analysis.deltas.affection,
        obsessionDelta: analysis.deltas.obsession,
        tensionDelta: blocked ? Math.max(0,analysis.deltas.tension) : analysis.deltas.tension,
        signals: signals.slice(0, 2),
        mood: blocked ? 'neutral' : analysis.mood,
        cleared,
        commentary,
        userText
      };
    }
  }

  /**
   * 클리어 시 X(트위터)·커뮤니티에 바로 붙여넣을 수 있는 #맛제타 공유 카드 텍스트 생성
   */
  function buildMatZetaShareText(snapshot) {
    const { quest, room } = snapshot;
    const mvpUser = room.mvpTurn?.userText || '결정적 한 마디';
    const mvpAi = room.mvpTurn?.aiExcerpt || '';
    const lines = [
      `[Zeta Quest ${room.status === "failed" ? "BAD ENDING" : room.status === "cleared" ? "CLEAR" : "PREVIEW"}] ${quest.genre} · "${quest.title}" (${room.turnsUsed}턴)`,
      `💬 결정적 한 마디: "${mvpUser}"`
    ];
    if (mvpAi) {
      lines.push(`✨ 캐릭터 반응: ${mvpAi}`);
    }
    lines.push(room.status === 'failed' ? '#망제타 #제타 #ZetaQuest' : '#맛제타 #제타 #ZetaQuest');
    return lines.join('\n');
  }

  // A missed beat can become a short, independent goal without granting the original reward.
  const recoveries=new Map();
  for(const q of [...QUEST_PRESETS,...sceneQuests,...chapters.values()]){
    const candidates=q.beats || (q.id==='ropan'
      ? [['경계 풀기',/검을 거두|안심|경계를 풀|믿어 보/]]
      : [['대화 이어가기',/궁금|너는|넌 |같이|듣고 싶|얘기해/]]);
    const options=candidates.map(([title,pattern],i)=>{
      const id=q.id+'-bridge-'+i;
      const sample=q.beats ? DEMO_TURNS[q.id][q.id==='obsession'?i+1:i] : q.id==='ropan'
        ? {user:'한 걸음 물러설게요. 이제 괜찮으신가요?',ai:'*검을 거두며 고개를 끄덕인다.*'}
        : {user:'지금은 네가 편한 얘기부터 할까?',ai:'그래. 너는 오늘 어땠어?'};
      const hint=q.beats?q.hints[i]:sample.user;
      const goal={...q,id,origin:q.id,title,goal:'3턴 안에 상대의 반응 한 가지 확인하기',beats:[[title,pattern]],
        maxTurns:3,clearThreshold:100,secondaryLabel:'작은 목표',hints:[hint]};
      chapters.set(id,goal);
      DEMO_TURNS[id]=[sample];
      return goal;
    });
    recoveries.set(q.id,options);
  }

  function afterFailure(room){
    const choices=recoveries.get(room.questId);
    if(choices) return choices.find((_,i)=>!room.beats?.[i]);
    return sceneQuests.find(q=>q.id==='conversation');
  }

  function turnLimit(quest, room) {
    return quest.maxTurns + (room.extended ? 2 : 0);
  }

  class QuestEngine {
    constructor() {
      this.localJudge = new LocalRuleJudge();
      this.listeners = new Set();
      this.roomId = 'default';
      this.demoCursor = 0;

      this.data = {
        rooms: {}, shelves: {},
        customQuests: [],
        designs: {},
        ornaments: {},
        achievements: [],
        settings: {
          autoAI:false, sfxEnabled: true,
          bgmEnabled: true,
          glowEnabled: true,
        }
      };
    }

    async init(roomId = 'default', recentTexts = [], description = '') {
      const saved = await Storage.load();
      if (saved && typeof saved === 'object') {
        this.data = {
          ...this.data,
          ...saved,
          settings: { ...this.data.settings, ...(saved.settings || {}) }
        };
      }
      // Muting is local to this page session. A new page always starts with music enabled.
      delete this.data.settings.llmApiKey;
      delete this.data.settings.llmProvider;
      this.data.settings.bgmEnabled = true;
      delete this.data.settings.bgmPreferenceSet;
      this.setRoom(roomId, recentTexts, description);
      return this.getSnapshot();
    }

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    emit(eventType, detail = {}) {
      rotate(this.getRoomState());
      const snapshot = this.getSnapshot();
      for (const fn of this.listeners) {
        try {
          fn(snapshot, eventType, detail);
        } catch (err) {
          console.error('[ZetaQuest] listener error:', err);
        }
      }
    }

    getAllQuests() {
      return [...QUEST_PRESETS, ...sceneQuests, ...this.data.customQuests];
    }

    getQuestById(id) {
      return chapters.get(id) || this.getAllQuests().find((q) => q.id === id) || QUEST_PRESETS[0];
    }

    setRoom(roomId, recentTexts = [], description = '') {
      this.pending = null;
      this.roomId = roomId || 'default';
      const saved = this.data.rooms[this.roomId];
      const id = ZQ.RoleplayParser.recommendQuestId(recentTexts,description);
      if (!saved || (saved.autoRecommended && !saved.turnsUsed && !saved.arc && saved.status==='active')) {
        this.data.rooms[this.roomId] = this._createRoomState(id,true);
      } else if (saved.autoRecommended && saved.status==='active' && description && id!=='conversation') {
        saved.questId = id;
      }
      // Older automatically chained chapters were stored as manually selected quests.
      // Restore scene mode when reopening those chapters on a real chat page.
      if (this.liveChat && saved && chapters.has(saved.questId) && saved.status === 'active' && !saved.story) {
        saved.autoRecommended = true;
        saved.story = 'open';
        saved.storyPinned = false;
        saved.fromIntro = false;
        saved.target = null;
        this._seedGoals(saved, recentTexts);
      }
      this.refreshContext(recentTexts,description,false);
      const savedRoom = this.data.rooms[this.roomId];
      if (savedRoom.questId==='obsession' && !savedRoom.beats) {
        savedRoom.beats = savedRoom.status==='cleared' ? [true,true] : [];
        savedRoom.progress = savedRoom.status==='cleared' ? 100 : 0;
      }
      this.demoCursor = 0;
      this.emit('room_changed');
    }

    _readScene(room, replies){
      if(!room.autoRecommended || room.status!=='active')return;
      const cue=replies.slice(-3).reverse().map(ZQ.RoleplayParser.sceneCue).find(Boolean);
      if(cue)room.story=cue;
      else if(this.liveChat && !room.story){
        room.story=/[?？]/.test(replies.at(-1)||'')?'question':'open';
      }
    }

    _seedGoals(room,replies){
      if(!room.story)return;
      room.progress=room.progressDelta=0;
      room.goalUpdate=null;
      room.challenge=null;
      room.aiTitle=room.aiHint=room.aiReason=room.aiAnchor='';
      room.aiCriteria=[];
      room.sceneContext=null;
      room.target=null;
      room.aiChosen=false;
      room.picked=false;
      room.attempts=0;
      room.openDecision=null;
      room.decisionAge=0;
      room.contextTags=[];
      room.recentGoals=[];
      if(!replies.length)return;
      // Name labels and narrative fragments from group chats can occupy several rows.
      const rows=replies.slice(-16);
      for(let i=0;i<rows.length;i+=4)ZQ.sceneGoals.record(room,rows.slice(i,i+4).join('\n'));
      ZQ.sceneGoals.select(room);
    }

    applySuggestion(result){
      const room=this.getRoomState();
      if(ZQ.sceneGoals.profileSetup(result?.title))return false;
      if(this.chapterBlocked())return false;
      const hasGoal=Object.hasOwn(ZQ.sceneGoals.goals,result?.id);
      const hasTitle=typeof result?.title==='string'&&result.title.trim().length>=2;
      if(!room.story||this.pending||room.status!=='active'||(!hasGoal&&!hasTitle)||
        (hasGoal&&!hasTitle&&room.recentGoals?.includes(result.id)))return false;
      if(hasGoal)room.target=result.id;
      room.goalUpdate=null;
      room.challenge=result.challenge||null;
      room.aiTitle=hasTitle?result.title.trim():'';
      room.aiHint=typeof result?.hint==='string'?result.hint.trim():'';
      room.aiCriteria=Array.isArray(result?.criteria)?result.criteria.filter(Boolean).slice(0,3):[];
      if(Array.isArray(result?.stats)&&result.stats.length>=2&&!room.aiStats?.length){
        room.aiStats=result.stats.slice(0,3).map(s=>({label:String(s.label),value:clamp(Math.round(Number(s.value)||0),0,100)}));
      }
      room.sceneContext=ZQ.sceneContext?.read(result.context)||null;
      room.aiReason=result.corrected?'상황을 확인해 내 역할에 맞는 목표를 골랐어요.':'';
      if(result?.theme&&Object.hasOwn(ZQ.themes.meta,result.theme)){
        room.aiTheme=result.theme;
        room.worldGenre=ZQ.themes.meta[result.theme].label;
      }
      room.aiChosen=true;
      if(this.liveChat && this.data.settings.autoAI && hasTitle)this.ensureChapter();
      room.fromIntro=false;
      room.memory=result.memory||room.memory;
      room.musicCue=['warm','tense','release'].includes(result.music)?result.music:null;
      room.aiAnchor=result.anchor||'';
      room.picked=false;
      room.attempts=0;
      room.progress=0;
      room.progressDelta=0;
      room.lastCommentary='Gemini 추천';
      rotate(room);Storage.save(this.data);
      this.emit('context_changed');
      return true;
    }

    reroll(){
      const room=this.getRoomState();
      if(this.pending||this.chapterBlocked())return;
      const options=room.challenge?.alternatives?.filter(g=>!ZQ.sceneGoals.profileSetup(g.title));
      if(options?.length&&this.data.settings.autoAI){
        const [next,...rest]=options;
        const {alternatives:unused,...current}=room.challenge;
        const previous={title:room.aiTitle,hint:room.aiHint,criteria:room.aiCriteria,context:room.sceneContext,challenge:current};
        this.applySuggestion({...next,challenge:{...next.challenge,alternatives:[...rest,previous]}});
        return;
      }
      const alternatives=ZQ.sceneContext?.options(room.sceneContext);
      if(room.aiTitle&&this.data.settings.autoAI&&alternatives?.length){
        const index=alternatives.findIndex(g=>g.title===room.aiTitle);
        const goal=alternatives[(index+1)%alternatives.length];
        this.applySuggestion({...goal,context:{...room.sceneContext,aim:goal.aim}});
        return;
      }
      const pool=ZQ.sceneGoals.options(room);
      if(room.target)room.skipped=[room.target,...(room.skipped||[])].slice(0,3);
      const next=pool[(pool.indexOf(room.target)+1)%pool.length];
      if(next)this.switchGoal(next);
    }

    switchGoal(id){
      const room=this.getRoomState();
      if(!room.story || this.pending || !ZQ.sceneGoals.options(room).includes(id))return;
      room.aiChosen=false;
      room.goalUpdate=null;
      room.challenge=null;
      room.aiTitle='';
      room.aiHint='';
      room.aiCriteria=[];
      room.aiReason='';
      room.target=id;
      room.progress=room.progressDelta=0;
      rotate(room);
      room.lastCommentary="직접 고른 목표";
      room.sceneContext=null;
      room.picked=true;
      room.attempts=0;
      Storage.save(this.data);
      this.emit('context_changed');
    }

    syncStory(reply,user){
      this.pending=null;
      let room=this.getRoomState();
      if(room.status!=='active')return this.emit('context_changed');
      const {id,reason}=ZQ.RoleplayParser.recommendation([reply]);
      room.questId=id;
      room.autoRecommended=true;
      room.storyPinned=true;
      room.story=ZQ.RoleplayParser.sceneCue(reply)||(/[?？]/.test(reply)?'question':'open');
      room.reason='직접 연결 · '+reason;
      if(user)return this._storyTurn(room,user,reply);
      this._seedGoals(room,[reply]);
      this._measure(room,[ZQ.RoleplayParser.observeReply(reply)]);
      Storage.save(this.data);
      this.emit('context_changed');
    }

    followStory(){
      const room=this.getRoomState();
      if(room.status!=='active') return;
      room.autoRecommended=true;
      room.story=Object.hasOwn(ZQ.RoleplayParser.scenes,room.questId)?room.questId:'open';
      room.storyPinned=true;
      room.reason='직접 선택 · 턴 제한 없음';
      ZQ.sceneGoals.select(room);
      Storage.save(this.data);
      this.emit('context_changed');
    }

    ensureChapter(){
      const r=this.getRoomState();
      if(!r.arc){
        const high=Math.max(0,...(this.data.shelves[this.roomId]||[]).map(card=>card.chapterId||0));
        r.arc=ZQ.storyManager.create(high+1);
      }
      return r.arc;
    }

    chapterBlocked(){
      const r=this.data.rooms[this.roomId];
      return !!(r?.story && r.arc && r.arc.status!=='active');
    }

    chapterAction(op,id){
      const r=this.getRoomState(),m=ZQ.storyManager;
      if(!r.story||!m)return false;
      const c=r.arc;
      if(!c){
        if(op!=='begin')return false;
        this.ensureChapter();
      }else if(op==='next'||op==='move'||op==='restore'){
        if(op==='next'&&!['failed','cleared','stopped','paused'].includes(c.status))return false;
        if(op==='move'&&c.candidate?.type!=='detour')return false;
        const history=r.history??=[];
        const prior=history.find(x=>x.id===id);
        if(op==='restore'&&(!prior||!['paused','stopped'].includes(prior.status)))return false;
        const detour=op==='move'?c.candidate:null;
        if(c.status==='review')m.change(c,'continue');
        if(c.status==='active')m.change(c,'pause');
        if(['paused','stopped'].includes(c.status)){
          c.goal=Object.fromEntries(['target','sceneContext','challenge','aiTitle','aiHint','aiCriteria','aiReason','aiChosen','memory','picked','progress','progressDelta','attempts'].map(k=>[k,r[k]]));
        }
        if(op==='restore')history.splice(history.indexOf(prior),1);
        history.unshift(c);
        r.arc=op==='restore'?prior:m.create(Math.max(...history.map(x=>x.id))+1);
        if(op==='restore')m.change(prior,'resume');
        if(detour)m.advance(r.arc,{...detour,type:'discover',ref:0},detour.action,detour.quote,detour.turn);
        r.challenge=null;r.goalUpdate=null;
        r.aiTitle=r.aiReason=r.aiHint=r.aiAnchor=r.memory='';
        r.sceneContext=null;r.aiCriteria=[];r.aiChosen=r.picked=false;r.attempts=r.progress=r.progressDelta=0;
        if(prior?.goal&&op==='restore'){
          Object.assign(r,prior.goal);delete prior.goal;
        }else{
          r.target=null;ZQ.sceneGoals.select(r);
        }
      }else if(!m.change(c,op))return false;
      this.pending=null;
      Storage.save(this.data);
      this.emit('context_changed');
      return true;
    }

    _storyTurn(room,userText,aiText,ai){
      if(this.chapterBlocked())return this.getSnapshot();
      if(this.liveChat && ai && this.data.settings.autoAI && ZQ.storyManager)this.ensureChapter();
      const earned=this.getSnapshot();
      const {storyChoice,sceneCue,scenes,observeReply}=ZQ.RoleplayParser;
      const event=ZQ.sceneGoals;
      const previous=room.aiTitle?{id:room.target||'ai',title:room.aiTitle,hint:room.aiHint||''}:event.goals[room.target];
      room.musicCue=null;
      const incoming=setting([aiText]);
      if(incoming && (!room.sceneScore || incoming===room.nextScore))room.sceneScore=incoming;
      room.nextScore=incoming;
      room.fromIntro=false;
      room.skipped=[];
      // A generated title has no corresponding local evidence rule.
      if(room.picked&&ai?.verdict==='shift'&&ai.focus==='moved')ai={verdict:'stay',progress:room.progress,reason:'직접 고른 목표를 유지했어요.',memory:room.memory};
      room.goalUpdate=null;
      const unverified=!!room.aiTitle && !ai&&room.challenge?.source!=='local';
      const priorChallenge=room.challenge;
      const hit=previous && !unverified && (ai?ai.verdict==='hit':event.evidence(previous.id,aiText));
      const failed=previous && !unverified && !hit && (ai?ai.verdict==='fail':event.failed(previous.id,aiText));
      event.record(room,aiText);
      if(previous)room.attempts=(room.attempts||0)+1;
      if(failed){
        room.recentGoals=[previous.id,...room.recentGoals].slice(0,3);
        room.target=null;
      }
      if(hit){
        room.recentGoals=[previous.id,...room.recentGoals.filter(x=>x!==previous.id)].slice(0,3);
        room.completed=(room.completed||0)+1;
        room.lastGoal=previous.title;
        room.target=null;
      }
      const choice=storyChoice(userText);
      const cue=sceneCue(aiText);
      const prior=room.story;
      const neutral=Object.hasOwn(scenes,room.questId)?room.questId:'open';
      const next=cue==='boundary' ? cue : choice==='관계 끝내기' ? 'part'
        : choice==='판단 보류' ? 'pause' : cue || (/[?？]/.test(aiText)?'question':choice?neutral:prior);
      const valid=choice && (prior!=='boundary' || ['거리 두기','자리 떠나기'].includes(choice));
      this.pending=null;
      room.turnsUsed++;
      if(valid) room.choices=(room.choices||0)+1;
      room.decision=valid ? choice : '';

      room.story=next;
      const stalled=!ai && !unverified && !hit && !failed && room.attempts>=3 && !room.picked;
      room.aiChosen=false;
      const pool=event.options(room);
      const shifted=pool[0]!==room.target && (cue==='boundary' || (!room.picked &&
        (pool[0]===room.openDecision || next==='part' || next==='pause' || pool.indexOf(room.target)>2)));
      if(!ai && !unverified && shifted && !stalled)room.target=null;
      if(!ai && !unverified && (hit || stalled || shifted || !room.target || !pool.includes(room.target))){
        room.picked=false;
        room.aiChosen=false;
        event.select(room,stalled);
      }
      if(priorChallenge?.pattern&&(hit||failed||ai?.verdict==='shift')){
        const entry={pattern:priorChallenge.pattern,source:priorChallenge.source,turns:room.attempts,
          easy:!!(hit&&ai?.easy&&room.attempts===1),result:ai?.result||(hit?'solved':failed?'impossible':'moved')};
        room.challengeHistory=[...(room.challengeHistory||[]),entry].slice(-5);
      }
      if(ai){
        const stay=ai.verdict==='stay';
        if(!stay)room.challenge=ai.challenge||null;
        room.sceneContext=ZQ.sceneContext?.read(ai.context)||(stay?room.sceneContext:null);
        if(stay && previous){
          if(!room.aiTitle)room.target=previous.id;
        }else if(ai.title){
          if(previous?.title)room.recentGoals=[previous.title,...(room.recentGoals||[]).filter(x=>x!==previous.title)].slice(0,5);
          if(ai.challenge?.source==='local')room.target=ai.id;
          room.aiTitle=ai.title;
          room.aiHint=ai.hint||'';
          room.aiCriteria=Array.isArray(ai.criteria)?ai.criteria.filter(Boolean).slice(0,3):[];
        }else if(ai.id!==previous?.id && !room.recentGoals.includes(ai.id) && Object.hasOwn(event.goals,ai.id)){
          room.aiTitle='';room.aiHint='';room.aiCriteria=[];room.target=ai.id;
        }else{
          room.aiTitle='';room.aiHint='';room.aiCriteria=[];room.target=pool.find(id=>id!==previous?.id && !room.recentGoals.includes(id))||pool[0];
        }
        if(!stay){room.picked=false;room.attempts=0;}
        if(ai.theme && Object.hasOwn(ZQ.themes.meta,ai.theme) && !room.aiTheme){
          room.aiTheme=ai.theme;
          room.worldGenre=ZQ.themes.meta[ai.theme].label;
        }
        if(Array.isArray(ai.stats)&&ai.stats.length>=2){
          const prev=room.aiStats||[];
          room.aiStats=ai.stats.slice(0,3).map((s,i)=>({label:prev[i]?.label||String(s.label),value:clamp(Math.round(Number(s.value)||0),0,100)}));
          room.statDeltas=room.aiStats.map((s,i)=>({label:s.label,delta:prev[i]?s.value-prev[i].value:0})).filter(x=>x.delta!==0);
        }else room.statDeltas=[];
        room.aiReason=typeof ai.reason==='string'?ai.reason.trim():'';
        room.aiChosen=true;
        room.memory=ai.memory;
        room.aiAnchor=ai.anchor;
        room.musicCue=ai.music;
      }else if(unverified){
        room.aiReason='AI 판정을 받지 못해 현재 목표와 진행도를 유지했어요.';
      }else if(hit||failed||stalled||shifted){
        room.challenge=null;
        room.aiTitle='';room.aiHint='';room.aiCriteria=[];room.aiReason='';
      }
      room.lastCommentary=failed?'미달성 · '+previous.title:hit?'달성 · '+previous.title:stalled?'세 번의 답변에서 단서가 없어 목표를 바꿨어요.':previous?.id===room.target?'아직 장면이 확인되지 않았어요.':'새 장면에 맞춰 목표를 골랐어요.';
      room.reason='최근 장면 · '+scenes[next][0];
      room.suggestion=scenes[next][2];
      const obs=observeReply(aiText);
      const sameGoal=ai ? ai.verdict==='stay' : unverified || (!hit && !failed && previous?.id===room.target);
      const prevProg=sameGoal ? (room.progress??0) : 0;
      room.progress=sameGoal && Number.isFinite(ai?.progress) ? clamp(Math.round(ai.progress),0,95) : prevProg;
      room.progressDelta=room.progress-prevProg;
      if(sameGoal&&room.challenge&&ai&&ai.result!=='unknown')room.challenge.stalled=room.progressDelta>0?0:(room.challenge.stalled||0)+1;
      if(!sameGoal){
        if(ai?.result&&previous&&room.arc){
          const change={turn:room.turnsUsed,title:previous.title,result:ai.result,
            label:hit?'달성':failed?'미달성':ai.result==='unknown'?'확인 보류':'장면 전환',
            reason:ai.reason||''};
          room.goalUpdate=change;
          room.arc.goals=[...(room.arc.goals||[]),change].slice(-12);
        }
        room.attempts=0;
        const label=hit?'이전 목표 달성':failed?'이전 목표 미달성':'목표 변경';
        room.aiReason=ai?.corrected&&ai.verdict==='shift'?ai.reason:
          label+' · '+(ai?.reason?.trim() || previous?.title || '새 목표를 시작해요.');
      }else if(!ai && !unverified){
        room.aiReason='이번 답변에서 목표 행동을 확인하지 못했어요.';
      }
      room.beats=[];
      room.lastSignals=[];
      room.mvpTurn={turnNumber:room.turnsUsed,userText:userText.slice(0,76),aiExcerpt:aiText.slice(0,76)};
      if(hit)room.goalTurn=room.mvpTurn;
      if(!ai?.corrected)this._measure(room,[...(room.observations||[]).slice(-5),obs]);
      room.mood=room.tension>=45?'obsession':room.flutter>=35?'romantic':'neutral';
      if(room.arc){
        const c=room.arc;
        const result=ZQ.storyManager.advance(c,ai?.event,userText,aiText,room.turnsUsed);
        if(result==='resolve'){
          room.mvpTurn.aiExcerpt=c.marks.at(-1).quote;
          this._collect({...earned,room},c.title);
        }else if(!ai){
          room.aiReason='이번 결과는 확인하지 못했어요. 다음 장면에서 다시 확인해요.';
        }
      }else if(hit)this._collect({...earned,room},previous.title);
      rotate(room);
      Storage.save(this.data);
      this.emit('story_turn',{earned,hit:Boolean(hit),outcome:room.arc?null:hit?'cleared':failed?'failed':null,previous});
      return this.getSnapshot();
    }

    refreshContext(replies, description='', notify=true) {
      let room = this.getRoomState();
      if (room.status!=='active' || this.pending || room.storyPinned) return;
      if(room.arc?.status==='active' && ZQ.sceneGoals.profileSetup(room.aiTitle)){
        this._seedGoals(room,replies);
        const local=ZQ.sceneGoals.fallback(replies.slice(-3).join('\n'));
        if(local){
          room.target=local.id;room.aiTitle=local.title;room.aiHint=local.hint;
          room.aiCriteria=local.criteria;room.challenge=local.challenge;
        }else{
          room.aiTitle='다음 장면을 기다리는 중';room.challenge={source:'waiting'};
        }
        Storage.save(this.data);
        if(notify)this.emit('context_changed');
        return;
      }
      // Replace only an untouched, automatically supplied legacy schedule goal.
      if(room.arc){
        if(room.arc.status==='active'&&this.liveChat&&this.data.settings.autoAI&&!room.picked&&
           !room.challenge&&!room.progress&&replies.length&&
           (room.aiTitle==='다음 일정 듣기'||(!room.aiTitle&&room.target==='plan'))){
          const latest=replies.slice(-3).join('\n').slice(-900);
          const local=ZQ.sceneGoals.fallback(latest);
          if(local){
            room.target=local.id;room.aiTitle=local.title;room.aiHint=local.hint;
            room.aiCriteria=local.criteria;room.challenge={...local.challenge,reason:'legacy'};
            room.sceneContext=null;room.attempts=0;room.aiReason='현재 장면에 맞춰 목표를 골랐어요.';
            Storage.save(this.data);
            if(notify)this.emit('context_changed');
          }
        }
        return;
      }
      if (room.turnsUsed) {
        if (room.autoRecommended) {
          room.sceneScore = setting(replies) || setting([description]) || room.sceneScore;
          room.worldGenre = settings.find(([key]) => key === room.sceneScore)?.[1] || room.worldGenre;
          if (room.story && !room.target && replies.length) this._seedGoals(room,replies);
        }
        if (room.autoRecommended && !room.story){this._readScene(room,replies);this._seedGoals(room,replies);}
        if (!room.observations && replies.length) {
          this._measure(room,replies.slice(-6).map(ZQ.RoleplayParser.observeReply));
          if (notify) this.emit('context_changed');
        }
        return;
      }
      const {id,reason} = ZQ.RoleplayParser.recommendation(replies,description);
      if((room.aiChosen || room.picked) && !room.fromIntro && room.story && room.observations?.length)return;
      if (room.autoRecommended && id!==room.questId) {
        room = this.data.rooms[this.roomId] = this._createRoomState(id,true);
      }
      if(room.autoRecommended) room.reason=reason;
      this._readScene(room,replies);
      room.fromIntro=Boolean(this.liveChat && room.autoRecommended && !replies.length && description.trim() && !/^(제타|zeta|zeta-ai.io)$/i.test(description.trim()));
      if(room.autoRecommended){
        room.worldGoal=/길드|헌터|몬스터/.test(description)?'mission':/무인도|표류/.test(description)?'supplies':/오디션|등급심사/.test(description)?'qualification':null;
        room.sceneScore=setting(replies)||setting([description])||room.sceneScore;
        room.worldGenre=settings.find(([key])=>key===room.sceneScore)?.[1] ||
          (room.worldGoal==='mission'?'헌터 · 판타지':this.getQuestById(id).genre);
      }
      this._seedGoals(room,room.fromIntro?[description]:replies);
      this._measure(room,replies.slice(-6).map(ZQ.RoleplayParser.observeReply));
      if (notify) this.emit('context_changed');
    }

    _measure(room, observations) {
      const {affection,tension,flutter,trust,known}=ZQ.RoleplayParser.estimate(observations);
      Object.assign(room,{observations,known,affection,tension,flutter});
      if (!room.turnsUsed) {
        const q=this.getQuestById(room.questId);
        if(!room.story && !q.beats && room.autoRecommended && q.targetMetric!=='custom') room.progress=Math.min(q.clearThreshold-1,q.targetMetric==='trust'?(known.trust?trust:0):(known.flutter?flutter:0));
        room.mood = tension>=55?'obsession':flutter>=35?'romantic':trust>=40?'ropan':'neutral';
      }
    }

    _createRoomState(questId, isAutoRecommended = false) {
      const q = this.getQuestById(questId);
      const initialMood =
        q.theme === 'obsession'
          ? 'obsession'
          : q.theme === 'ropan'
          ? 'ropan'
          : q.theme === 'tsundere'
          ? 'romantic'
          : 'neutral';

      return {
        questId: q.id,
        autoRecommended: isAutoRecommended,
        status: 'active',
        turnsUsed: 0,
        beats: [],
        progress: q.beats ? 0 : q.targetMetric === 'affection' ? q.startAffection : 22,
        affection: q.startAffection,
        tension: q.startTension,
        mood: initialMood,
        lastSignals: [
          {
            label: isAutoRecommended ? '장면 맞춤 추천' : `${q.genre} 시작`,
            delta: 'READY',
            tone: 'neutral'
          }
        ],
        lastCommentary: q.goal,
        lastJudgeMode: 'local',
        mvpTurn: null
      };
    }

    getRoomState() {
      if (!this.data.rooms[this.roomId]) {
        this.data.rooms[this.roomId] = this._createRoomState('tsundere', false);
      }
      return this.data.rooms[this.roomId];
    }

    getSnapshot() {
      const room = this.getRoomState();
      let quest = this.getQuestById(room.questId);
      if(room.story){
        const [title,goal,hint]=ZQ.RoleplayParser.scenes[room.story];
        const target=ZQ.sceneGoals.goals[room.target];
        const effectiveScore=room.aiTheme || room.sceneScore;
        quest={...quest,theme:effectiveScore ? (Object.hasOwn(ZQ.themes.meta,effectiveScore)?effectiveScore:'compass') : quest.theme,sceneArt:room.artHistory?.[0],sceneScore:effectiveScore,title:room.aiTitle||target?.title||title,goal:room.aiTitle?'상대 답변에서 확인':target?target.kind+' · 상대 답변에서 확인':goal,hints:[room.aiHint||target?.hint||hint],genre:room.worldGenre||'장면 퀘스트',beats:null,secondaryLabel:'장면'};
      }
      const displayRoom = {...room};
      if (quest.beats) displayRoom.beats = room.beats || [];
      if (this.pending?.room === room) Object.assign(displayRoom, this.pending.values);
      const turnsLeft = room.story ? null : Math.max(0, turnLimit(quest, room) - room.turnsUsed);
      const urgent = room.status === 'active' && turnsLeft!==null && turnsLeft <= 2;
      const remaining=quest.beats?.filter((_,i)=>!room.beats?.[i]).length;
      const climax = !room.story && room.status === 'active' &&
        (quest.beats ? quest.beats.length>1 && remaining===1 : room.progress >= quest.clearThreshold - 20);

      let activeHint = room.story ? quest.hints[0] : room.suggestion || '';
      if (!activeHint && urgent && Array.isArray(quest.hints) && quest.hints.length > 0) {
        activeHint = quest.hints[room.turnsUsed % quest.hints.length];
      }

      const snapshot = {
        waiting: Boolean(this.liveChat && !room.aiChosen && !room.fromIntro && room.autoRecommended && !room.observations?.length && !room.turnsUsed),
        trophyCount:this.data.shelves[this.roomId]?.length||0,
        roomId: this.roomId,
        room: displayRoom,
        chapterArt:room.arc?.status==='cleared'?this.data.shelves[this.roomId]?.find(card=>card.chapterId===room.arc.id)?.ornament?.id:null,
        goals: room.story ? ZQ.sceneGoals.options(room).map(id=>ZQ.sceneGoals.goals[id]):[],
        pending: this.pending?.room === room,
        judging: this.pending?.room === room && !!this.pending.judging,
        ornament: resolveOrnament(quest,this.data.designs[this.roomId],this.data.ornaments[this.roomId]),
        design: this.data.designs[this.roomId] || 'auto',
        quest: {...quest,baseTheme:quest.theme,theme:this.data.designs[this.roomId] || quest.theme},
        turnsLeft,
        urgent,
        climax,
        activeHint,
        nextQuest: room.status === 'failed' ? afterFailure(room) : room.status === 'cleared' ? sequels.get(room.questId) : undefined,
        allQuests: this.getAllQuests(),
        achievements: [...this.data.achievements],
        settings: { ...this.data.settings }
      };
      snapshot.shareText = buildMatZetaShareText(snapshot);
      return snapshot;
    }

    setOrnament(field,value){
      if(field!=='model' && field!=='finish') return;
      if(value!=='auto' && !Object.hasOwn(field==='model'?ornaments:finishes,value)) return;
      this.data.ornaments[this.roomId]={...this.data.ornaments[this.roomId],[field]:value};
      Storage.save(this.data);
      this.emit('design_changed');
    }

    setDesign(design) {
      if (design!=='auto' && !Object.hasOwn(ZQ.themes.meta,design)) return;
      if (design==='auto') delete this.data.designs[this.roomId];
      else this.data.designs[this.roomId] = design;
      Storage.save(this.data);
      this.emit('design_changed');
    }

    autoSelect(replies,description) {
      this.pending = null;
      const backup=this.data.savedStories?.[this.roomId];
      if(backup){
        this.data.rooms[this.roomId]=backup;
        delete this.data.savedStories[this.roomId];
        Storage.save(this.data);
        return this.emit('context_changed');
      }
      if(this.getRoomState().arc)return this.emit('context_changed');
      const id = ZQ.RoleplayParser.recommendQuestId(replies,description);
      if(this.getRoomState().questId!==id) {
        this.data.rooms[this.roomId] = this._createRoomState(id,true);
        this.demoCursor = 0;
      }
      this.getRoomState().autoRecommended = true;
      delete this.getRoomState().storyPinned;
      this.refreshContext(replies,description,false);
      Storage.save(this.data);
      this.emit('context_changed');
    }

    selectQuest(questId) {
      this.pending = null;
      const previous = this.getRoomState();
      if(previous.arc)(this.data.savedStories??={})[this.roomId]=previous;
      this.data.rooms[this.roomId] = this._createRoomState(questId, false);
      if (previous.observations) this._measure(this.getRoomState(),previous.observations);
      this.demoCursor = 0;
      Storage.save(this.data);
      this.emit('quest_changed');
    }

    startNextQuest() {
      const previous = this.getRoomState();
      const next = previous.status==='failed' ? afterFailure(previous) : sequels.get(previous.questId);
      if (previous.status==='active' || !next) return;
      const {affection,tension,mood,known,observations,flutter} = previous;
      this.pending = null;
      this.demoCursor = 0;
      this.data.rooms[this.roomId] = {...this._createRoomState(next.id),affection,tension,mood,known,observations,flutter};
      Storage.save(this.data);
      this.emit('chapter_started');
    }

    extendQuest() {
      const room = this.getRoomState();
      if (room.status !== 'failed' || room.extended) return;
      room.extended = true;
      room.status = 'active';
      Storage.save(this.data);
      this.emit('quest_extended');
    }

    retryQuest() {
      const currentId = this.getRoomState().questId;
      this.selectQuest(currentId);
    }

    addCustomQuest({ title, goal, keywords, maxTurns }) {
      const id = `custom_${Date.now()}`;
      const keywordList = String(keywords || '')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const customQuest = {
        id,
        theme: 'custom',
        genre: '커스텀',
        title: (title || '나만의 퀘스트').trim(),
        goal: (goal || `${maxTurns}턴 안에 목표 반응 이끌어내기`).trim(),
        maxTurns: clamp(parseInt(maxTurns, 10) || 5, 2, 15),
        targetMetric: 'custom',
        secondaryLabel: '감정 온도',
        clearThreshold: 75,
        startAffection: 30,
        startTension: 30,
        keywords: keywordList,
        hints: [
          keywordList.length > 0
            ? `캐릭터가 "${keywordList[0]}" 관련 반응을 보이도록 유도해 보세요.`
            : '구체적인 상황과 *행동 지문*을 함께 써서 캐릭터의 반응을 끌어내세요.'
        ]
      };

      this.data.customQuests.push(customQuest);
      this.selectQuest(id);
      return customQuest;
    }

    updateSettings(partial) {
      this.data.settings = { ...this.data.settings, ...partial };
      Storage.save(this.data);
      this.emit('settings_changed');
    }

    previewTurn(text) {
      if(this.chapterBlocked())return;
      const room = this.getRoomState();
      if (room.status !== 'active') return;
      const quest = this.getQuestById(room.questId);
      const impact = playerImpact(text,quest);
      if (quest.beats || room.story) impact.progress = 0;
      const values = {};
      for (const key of Object.keys(impact)) {
        values[key] = clamp(room[key] + impact[key],0,100);
        impact[key] = values[key] - room[key];
      }
      this.pending = {room, values};
      this.emit('player_sent', impact);
    }

    async processTurn({ aiText, userText = '', ai }) {
      const room = this.getRoomState();
      if (room.status !== 'active') {
        return this.getSnapshot();
      }

      if(room.autoRecommended && (!room.story || room.story==='open' || room.story==='question')){
        const cue=ZQ.RoleplayParser.sceneCue(aiText);
        if(cue){
          room.questId=cue==='boundary'?'obsession':'repair';
          room.story=cue;
        }
      }
      if(room.story)return this._storyTurn(room,userText,aiText,ai);
      if (room.autoRecommended && !room.turnsUsed && room.questId==='conversation') {
        const id = ZQ.RoleplayParser.recommendQuestId([aiText]);
        if (id!=='conversation') {
          const observations = room.observations || [];
          Object.assign(room,this._createRoomState(id,true),{reason:ZQ.RoleplayParser.recommendation([aiText]).reason});
          this._measure(room,observations);
          this.pending = null;
        }
      }
      const quest = this.getQuestById(room.questId);
      const scene = readScene(quest,aiText);
      const result = await this.localJudge.evaluate({
            quest,
            aiText,
            userText,
            currentProgress: room.progress
          });

      if (room !== this.getRoomState() || room.status !== 'active') return this.getSnapshot();
      const blocked = scene.refuse || scene.thirdParty || scene.tense;
      if (quest.beats) {
        const done = quest.beats.map(([,pattern],i)=>Boolean(room.beats?.[i]) ||
          (!blocked && scene.positive.some(line=>pattern.test(line))));
        if (quest.id==='obsession' && (scene.tense || scene.refuse)) done.fill(false);
        const count = done.filter(Boolean).length;
        result.metricDelta = count*100/quest.beats.length-room.progress;
        result.cleared = count === quest.beats.length;
        result.signals = [];
        const remaining = quest.beats.find((_,i)=>!done[i]);
        if (!blocked) result.commentary = remaining ? '다음 목표 · '+remaining[0] : quest.title+' 완료';
        room.beats = done;
      }
      const missing = quest.beats?.findIndex((_,i)=>!room.beats[i]);
      room.suggestion = (blocked || !quest.beats ? scene.hint : '') ||
        (missing >= 0 ? quest.hints[missing] : '') || scene.hint;
      const before = {...room};
      this.pending = null;
      room.turnsUsed += 1;
      room.progress = clamp(room.progress + result.metricDelta, 0, 100);
      const observation = ZQ.RoleplayParser.observeReply(aiText);
      if (scene.thirdParty) observation.affection = observation.flutter = observation.trust = 0;
      this._measure(room,[...(room.observations || []).slice(-5),observation]);
      if (result.mood !== 'neutral') {
        room.mood = result.mood;
      }
      room.lastSignals = result.signals;
      room.lastCommentary = result.commentary;
      room.lastJudgeMode = result.mode;

      if (!room.mvpTurn || result.metricDelta >= room.mvpTurn.delta) {
        room.mvpTurn = {
          delta: result.metricDelta,
          turnNumber: room.turnsUsed,
          userText: (userText || '직전 유저 대사').slice(0, 76),
          aiExcerpt: String(aiText || '').slice(0, 76)
        };
      }

      let eventType = 'turn_processed';
      if (result.cleared) {
        room.status = 'cleared';
        room.progress = 100;
        eventType = 'quest_cleared';
        this._recordAchievement(quest, room);
      } else if (room.turnsUsed >= turnLimit(quest, room)) {
        room.status = 'failed';
        eventType = 'quest_failed';
      }

      await Storage.save(this.data);
      const change = {
        affection:room.affection-before.affection,
        tension:room.tension-before.tension,
        progress:room.progress-before.progress
      };
      if (room === this.getRoomState()) this.emit(eventType, { result, change });
      return this.getSnapshot();
    }

    _collect(shot,title){ ZQ.rewards.collect(this.data,this.roomId,shot,title,buildMatZetaShareText); }
    _recordAchievement(quest,room){ this._collect(this.getSnapshot(),quest.title); ZQ.rewards.record(this.data,quest,room); }

    async runDemoTurn() {
      const room = this.getRoomState();
      if (room.status !== 'active') {
        this.retryQuest();
      }
      const activeRoom = this.getRoomState();
      const samples = DEMO_TURNS[activeRoom.questId] || DEMO_TURNS.tsundere;
      const sample = samples[this.demoCursor % samples.length];
      this.demoCursor += 1;
      return this.processTurn({ aiText: sample.ai, userText: sample.user });
    }
  }

  ZQ.QUEST_PRESETS = QUEST_PRESETS;
  ZQ.DEMO_TURNS = DEMO_TURNS;
  ZQ.QuestEngine = QuestEngine;
  ZQ.LocalRuleJudge = LocalRuleJudge;
  ZQ.buildMatZetaShareText = buildMatZetaShareText;
})(typeof window !== 'undefined' ? window : globalThis);
