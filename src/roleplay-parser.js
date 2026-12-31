/**
 * roleplay-parser.js
 * 제타(zeta-ai.io) 롤플레이 문법 특화 파서.
 *
 * 제타 캐릭터 응답의 *행동/표정 지문*과 "대사"를 분리 파싱하여:
 * 1) 제타 인기 3대 서사 시그널 산출:
 *    - 혐관·츤데레 (affection + 겉과 속이 다른 츤데레 갭)
 *    - 집착·피폐·질투 (obsession + 독점/질투 스파이크)
 *    - 로판·빙의·생존 (trust + 파멸 플래그 완화)
 * 2) 현재 장면 무드(romantic / obsession / ropan / neutral) 분류 -> 테마 글로우 & BGM 연동
 */
(function (root) {
  'use strict';

  const ZQ = (root.ZetaQuest = root.ZetaQuest || {});

  const LEXICON = {
    // 1. 혐관·츤데레 (설렘/동요)
    affectionAction: [
      '붉어', '빨개', '시선을 피', '고개를 숙', '심장', '두근', '입술을 깨물',
      '얼굴이 달아', '귀끝', '귀가 빨개', '미소', '웃음', '손을 잡', '다가',
      '어깨에 기대', '눈을 마주', '숨을 삼', '멈칫', '동요', '떨리', '망설'
    ],
    affectionDialogue: [
      '설마', '바보', '진짜', '왜 그래', '그만', '좋아', '보고 싶', '기다렸',
      '괜찮아', '고마워', '너 때문', '신경 쓰', '몰라', '아니거든', '착각'
    ],
    coldDialogue: [
      '관심 없', '상관없', '신경 쓰지 마', '비켜', '됐어', '착각하지 마',
      '귀찮', '나가', '혼자 있', '필요 없', '쓸데없', '그만해', '시끄러'
    ],

    // 2. 집착·피폐·질투 (독점욕/소유욕/애증)
    obsessionAction: [
      '손목을', '세게 잡', '벽으로', '턱을 잡', '눈빛이 어두', '낮게 속삭',
      '숨결이 닿', '끌어안', '놓지 않', '가로막', '시선이 집요', '이를 악물',
      '웃음이 멎', '표정이 일그러', '거칠게', '목덜미', '그림자가 드리', '움찔'
    ],
    obsessionDialogue: [
      '어디 가', '내 옆에', '도망칠 수', '다른 놈', '누구야', '내 거야',
      '놓아줄 생각', '초기화', '잊지 마', '질투', '허락 없', '나만 봐',
      '감히', '가지 마', '끝까지', '벗어날 수', '미치겠'
    ],

    // 3. 로판·빙의·생존 (경계 완화/계약/신뢰)
    trustAction: [
      '검을 거두', '칼을 거두', '긴장이 풀', '경계를 풀', '어깨가 내려', '고개를 끄덕',
      '무기를 내려', '한숨을 내쉬', '손을 내밀', '무릎을 꿇', '눈빛이 부드러',
      '안도', '흥미롭다는 듯', '잔을 내려', '미소를 지'
    ],
    trustDialogue: [
      '믿어', '신뢰', '함께', '도와', '동맹', '네 편', '맡길게', '같이',
      '계약', '거래', '맹세', '솔직히', '흥미롭', '오해했', '지켜줄게', '약속', '살려'
    ],

    // 공통 긴장/적대
    tensionAction: [
      '칼을 뽑', '검을 겨누', '물러서', '노려보', '경계', '차가운 눈', '숨을 죽',
      '긴장', '위험', '째려보', '살기', '굳어'
    ],
    tensionDialogue: [
      '위험해', '조심해', '거짓', '배신', '끝이야', '죽', '증명해', '의심', '함정', '경고', '처형'
    ]
  };

  /**
   * 제타 메시지에서 *지문* / _지문_ / (지문) 과 "대사"를 분리한다.
   */
  function splitNarrationAndDialogue(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return { narration: '', dialogue: '', raw: '' };

    const narrationChunks = [];
    const narrationRegex = /\*([^*]+)\*|_([^_]+)_|\(([^)]+)\)/g;
    let match;
    while ((match = narrationRegex.exec(text)) !== null) {
      const chunk = (match[1] || match[2] || match[3] || '').trim();
      if (chunk) narrationChunks.push(chunk);
    }

    const dialogue = text
      .replace(narrationRegex, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      narration: narrationChunks.join(' '),
      dialogue,
      raw: text
    };
  }

  function matchKeywords(text, keywords) {
    if (!text) return [];
    const hits = [];
    for (const kw of keywords) {
      if (text.includes(kw)) hits.push(kw);
    }
    return hits;
  }

  /**
   * 단일 AI 응답 텍스트를 분석해 시그널, 점수 변화, 무드, 하이라이트 칩을 반환한다.
   */
  function analyzeResponse(rawText) {
    const { narration, dialogue, raw } = splitNarrationAndDialogue(rawText);

    const hasExplicitNarration = narration.length > 0;
    const actionTarget = hasExplicitNarration ? narration : raw;
    const dialogueTarget = dialogue || raw;

    const affActionHits = matchKeywords(actionTarget, LEXICON.affectionAction);
    const affDlgHits = matchKeywords(dialogueTarget, LEXICON.affectionDialogue);
    const coldDlgHits = matchKeywords(dialogueTarget, LEXICON.coldDialogue);

    const obsActionHits = matchKeywords(actionTarget, LEXICON.obsessionAction);
    const obsDlgHits = matchKeywords(dialogueTarget, LEXICON.obsessionDialogue);

    const trustActionHits = matchKeywords(actionTarget, LEXICON.trustAction);
    const trustDlgHits = matchKeywords(dialogueTarget, LEXICON.trustDialogue);

    const tensionActionHits = matchKeywords(actionTarget, LEXICON.tensionAction);
    const tensionDlgHits = matchKeywords(dialogueTarget, LEXICON.tensionDialogue);

    const stutterMatch = /(?:[가-힣],\s*[가-힣]|…|\.\.\.)/.test(dialogueTarget);

    // 제타 특화 복합 시그널 3종
    const isTsundereGap =
      hasExplicitNarration && coldDlgHits.length > 0 && affActionHits.length > 0;
    const isObsessionSpike =
      obsActionHits.length > 0 && obsDlgHits.length > 0;
    const isRopanShift =
      trustActionHits.length > 0 && trustDlgHits.length > 0;

    const actionWeight = hasExplicitNarration ? 9 : 6;
    const dialogueWeight = 6;

    let affectionDelta =
      affActionHits.length * actionWeight +
      affDlgHits.length * dialogueWeight +
      (stutterMatch && affActionHits.length > 0 ? 4 : 0) -
      (isTsundereGap ? 0 : coldDlgHits.length * 4);
    if (isTsundereGap) affectionDelta += 11;

    let obsessionDelta =
      obsActionHits.length * actionWeight +
      obsDlgHits.length * (dialogueWeight + 2) +
      (isObsessionSpike ? 10 : 0);

    let trustDelta =
      trustActionHits.length * actionWeight +
      trustDlgHits.length * (dialogueWeight + 1) +
      (isRopanShift ? 9 : 0) -
      tensionActionHits.length * 3;

    let tensionDelta =
      tensionActionHits.length * 8 +
      tensionDlgHits.length * 6 +
      obsActionHits.length * 6 +
      obsDlgHits.length * 4 -
      trustActionHits.length * 6;

    affectionDelta = Math.max(-15, Math.min(24, affectionDelta));
    obsessionDelta = Math.max(0, Math.min(26, obsessionDelta));
    trustDelta = Math.max(-12, Math.min(26, trustDelta));
    tensionDelta = Math.max(-18, Math.min(28, tensionDelta));

    // 시그널 칩 생성 (최대 2개)
    const signals = [];
    if (isTsundereGap) {
      signals.push({ label: '츤데레 갭 포착', delta: '+11', tone: 'affection' });
    }
    if (isObsessionSpike) {
      signals.push({ label: '집착 스위치 점화', delta: '+10', tone: 'obsession' });
    }
    if (isRopanShift && signals.length < 2) {
      signals.push({ label: '파멸 플래그 완화', delta: '+9', tone: 'trust' });
    }
    if (affectionDelta > 0 && signals.length < 2) {
      signals.push({
        label: affActionHits[0] ? `지문: ${affActionHits[0]}` : '설렘 동요',
        delta: `+${affectionDelta}`,
        tone: 'affection'
      });
    }
    if (obsessionDelta > 0 && signals.length < 2) {
      signals.push({
        label: obsDlgHits[0] ? `독점: ${obsDlgHits[0]}` : '질투·집착',
        delta: `+${obsessionDelta}`,
        tone: 'obsession'
      });
    }
    if (trustDelta > 0 && signals.length < 2) {
      signals.push({
        label: trustDlgHits[0] ? `신뢰: ${trustDlgHits[0]}` : '경계 해제',
        delta: `+${trustDelta}`,
        tone: 'trust'
      });
    }
    if (signals.length === 0) {
      signals.push({ label: '일상 전개', delta: '±0', tone: 'neutral' });
    }

    // 장면 무드 분류 -> Ambient Stage(테두리 글로우 + 절차적 BGM)
    let mood = 'neutral';
    const moodScores = {
      romantic: affectionDelta + (isTsundereGap ? 8 : 0),
      obsession: obsessionDelta + (isObsessionSpike ? 8 : 0) + Math.max(0, tensionDelta * 0.4),
      ropan: trustDelta + (isRopanShift ? 8 : 0)
    };
    const topMood = Object.entries(moodScores).sort((a, b) => b[1] - a[1])[0];
    if (topMood && topMood[1] >= 8) {
      mood = topMood[0];
    }

    return {
      narration,
      dialogue,
      hasExplicitNarration,
      deltas: {
        affection: affectionDelta,
        obsession: obsessionDelta,
        trust: trustDelta,
        tension: tensionDelta
      },
      flags: {
        isTsundereGap,
        isObsessionSpike,
        isRopanShift,
        stutterMatch
      },
      hits: {
        affection: [...affActionHits, ...affDlgHits],
        obsession: [...obsActionHits, ...obsDlgHits],
        trust: [...trustActionHits, ...trustDlgHits],
        tension: [...tensionActionHits, ...tensionDlgHits]
      },
      signals,
      mood
    };
  }

  /**
   * 최근 대화 목록을 훑어 현재 방 분위기에 가장 어울리는 제타 프리셋 ID를 추천한다.
   */
  // Prefer explicit story cues over generic words like "위험" or "함께".
  const genres = [
    ['obsession', /손목을.{0,9}(잡|붙)|가로막|집착|감금|도망칠 수 없|내 허락 없|나만 봐/],
    ['mystery', /미스터리|탐정|살인|킬러|암살|스파이|추리|범인|단서|비밀|진실|정체|수사|실종|수상한/],
    ['ropan', /로판|북부|대공|공작|황태자|황녀|황제|황실|악녀|영애|공작가|파멸|검을 거두/],
    ['adventure', /RPG|알피지|수인|가이드버스|가이드의|사역마|성좌|마왕|용사|길드|레이드|마법|이세계|히어로|빌런|몬스터|괴물|던전|생존|판타지|모험|헌터|좀비|악마|능력자/i],
    ['family', /가족|친누나|친오빠|형제|자매|쌍둥이|아들|딸아이|어머니|부모님|여동생|남동생/],
    ['work', /직장|회사|직원|팀장|사장님|인턴|업무|일 좀 해|프로젝트|상사|퇴근|사무실/],
    ['repair', /오해|화해|사과(?:해|했|하|드|받|를?\s*(?:요구|받|구|하|했))|질투|다툼|싸웠|헤어진|재회|이별/],
    ['rival', /스포츠|야구|농구|배구|축구|라이벌|승부|결투|맞수|경쟁|이길 수 없|열등감|실력 지상|수석|전교.{0,3}등|꼴찌/],
    ['tsundere', /츤데레|혐관|철벽|무뚝뚝|까칠|차갑게|귀끝|착각하지 마|시선을 피/],
    ['romance', /연애|로맨스|첫사랑|썸|짝사랑|남친|여친|남자친구|여자친구|결혼|남편|아내|서방|고백|좋아해|사랑해|설레|두근/],
    ['friends', /남녀무리|친구들|수학여행|동아리|학교|학원|교실|소꿉친구|절친|친구|파티|여행|동료|단체|동창|축제|사고뭉치|놀이친구|티키타카|소동극/],
    ['comfort', /외로|우울|위로|울음|눈물|지쳤|힘들|불안|걱정|상처/]
  ];
  // Scene cues are independent of the work's genre. A choice describes the player's
  // words, never a claim that a character has forgiven, consented or changed.
  const scenes = {
    boundary:['접촉을 멈추고 거리 정하기','손을 놓거나 거리를 두는 행동을 표현해요.','손을 놓는다 · 한 걸음 물러선다'],
    answer:['어디까지 받아들일지 정하기','상대가 이대로 넘어갈지 묻고 있어요.','이유 묻기 · 선 긋기 · 판단 미루기 · 받아들이기 · 관계 끝내기'],
    explain:['엇갈린 이야기 확인하기','상대의 설명에 남은 의문이나 내 입장을 말해요.','사실 확인 · 내 감정 말하기 · 대화 중단'],
    distress:['지금 대화할지 정하기','상대가 불안해하고 있어요. 결론을 서두를 필요는 없어요.','듣기 · 내 입장 말하기 · 잠시 멈추기'],
    part:['이후의 거리 정하기','관계를 끝내거나 거리를 둔 뒤의 선택이에요.','연락 기준 정하기 · 자리 떠나기 · 마지막 질문'],
    pause:['다음 대화의 시점 정하기','지금 답하지 않아도 돼요.','나중에 얘기하기 · 여기서 마치기 · 질문하기'],
    question:['상대의 질문에 응답하기','대답하거나 대답하지 않을 이유를 정해요.','입장 말하기 · 되묻기 · 보류하기'],
    mystery:['단서에 어떻게 반응할까','증거를 믿을지, 다른 가능성을 찾을지 정해요.','근거 묻기 · 추리 말하기 · 조사 중단'],
    adventure:['다음 행동 정하기','위험 앞에서 행동을 선택해요.','정찰하기 · 맞서기 · 후퇴하기'],
    ropan:['제안에 답하기','상대의 조건을 듣고 내 선택을 밝혀요.','조건 묻기 · 동의하기 · 거절하기'],
    work:['일의 범위 정하기','제안에 대한 내 생각을 말해요.','일정 확인 · 역할 제안 · 거절하기'],
    open:['다음 행동 정하기','내가 원하는 방향으로 장면을 이어가요.','질문하기 · 입장 말하기 · 행동하기 · 대화 끝내기']
  };
  function sceneCue(text=''){
    const t=text.replace(/\s+/g,'').slice(-1400);
    if(/잡지마|손(목)?(을)?놔|아파.{0,14}(잡|놔)|끌지마/.test(t))return 'boundary';
    if(/넘어가(는거|자|줄)|그러면됐|뭘원하|용서해줄|우리이대로|헤어지자는거/.test(t))return 'answer';
    if(/설명할게|변명|잘못했다고|나쁜사람이지|바람피|화난거맞|배신했/.test(t))return 'explain';
    if(/무서워|싸우지마|괴로워|두렵|흐느|눈물.{0,20}(흘|쏟|미안)|불안.{0,15}(떨|눈치)/.test(t))return 'distress';
    return '';
  }
  function storyChoice(text=''){
    const t=text.replace(/\s+/g,'');
    if(/손(?:목)?을?(?:놓|풀|놔)|물러선|물러난|한걸음뒤로/.test(t) && !/놓지않|풀지않/.test(t))return '거리 두기';
    if(/후퇴|정찰|맞선다|조사한다|확인한다|앞장선다/.test(t))return '행동 선택';
    if(/헤어지자|그만만나|우리(?:는)?여기까지|관계를?끝|다신?연락하지|우리끝내|그만보자/.test(t))return '관계 끝내기';
    if(/시간이?필요|생각해볼|나중에|아직.{0,10}(모르|결정|답)|잠깐만|보류|지금은.{0,6}(못|싫|어려)|혼자있/.test(t))return '판단 보류';
    if(/안돼|안돼요|그만해|싫어|하지마|못넘어|넘어갈수없|못받아|용서못|아니[야,.…]|선넘|거절|연락하지마/.test(t))return '선 긋기';
    if(/왜|무슨|누구|어떻게|설명해|말해줘|알고싶|[?？]/.test(t))return '질문하기';
    if(/받아들일게|용서할게|넘어가자|괜찮아|그래도돼|이해할게|알겠어/.test(t))return '받아들이기';
    if(/속상|실망|화나|화가|^난|^나는|^내가|싶어|믿어|믿지|그렇지|서운|들어볼|듣고있/.test(t))return '입장 말하기';
    if(/떠난다|돌아선다|자리를뜬다|일어난다|나간다|걸어간다/.test(t))return '자리 떠나기';
    if(/^(응|그래|아니|맞아|아냐)[.!…]*$/.test(t))return '대답하기';
    return '';
  }

  function recommendation(recentTexts=[], description='') {
    const find=(text,source)=>{
      for(const [id,pattern] of genres){
        const hit=text.match(pattern);
        if(hit) return {id,reason:source+' · '+hit[0]};
      }
    };
    const setting=/길드|헌터|몬스터/.test(description)?{id:'adventure',reason:'작품 정보 · 헌터'}:find(description,'작품 정보');
    const cue=recentTexts.slice(-3).reverse().map(sceneCue).find(Boolean);
    if(cue && !setting) return {id:cue==='boundary'?'obsession':'repair',reason:'최근 장면 · '+scenes[cue][0]};
    const replies=recentTexts.slice(-6).reverse().map(text=>find(
      text.replace(/([가-힣]+)[을를] 좋아해/g,(phrase,noun)=>noun==='너'?phrase:''),'최근 답변')).filter(Boolean);
    const current=replies[0];
    if (current?.id==='obsession') return current;
    if (setting && !['friends','romance'].includes(setting.id)) return setting;
    return current || setting || {id:'conversation',reason:'뚜렷한 단서가 없어 자유 대화로 시작해요.'};
  }
  function recommendQuestId(...args){return recommendation(...args).id;}

  // Only character replies supply evidence. Store small bounded observations, not the raw transcript.
  function observeReply(text) {
    const no = /좋아하지 마|보고 싶.{0,8}(없|않)|사랑.{0,7}않|좋아.{0,6}않|싫어|그만해|저리 가|꺼져|관심 없|좋아하지 않|사랑하지 않|믿지 않|미워/.test(text);
    const danger = /가로막|위험|허락 없|손목을.{0,6}잡|겁이|무서|경계(?!를?\s*(풀|늦|내려|거두))|검을 겨|노려|분노/.test(text);
    const love = !/좋아해[?？]|사랑해[?？]|라고 (말|했)|라면|다면/.test(text) &&
      /사랑해|보고 싶었|네가 좋|너와 함께|기다렸어|(?:^|[“" ])(?:너를? |널 |네가 )?좋아해/.test(text) &&
      !/[을를] 좋아해/.test(text.replace(/너를 좋아해|널 좋아해/g,''));
    const blush = /붉어|빨개|달아오|두근|설레|설렌|떨리/.test(text);
    const care = /미소|고마워|웃으며|걱정했|안아|손을 잡|믿어|네 편|지켜줄|함께하/.test(text);
    const calm = /경계를?\s*(풀|늦|내려|거두)|안도|안심|긴장이 풀|검을 거두|놓는다|미안해|괜찮아/.test(text);
    const distressed = /눈시울|흐느|눈물|울먹|싸우지 마|아파|창백|겁에|죄책감|불안|비명|무서|질리며|손끝이 떨/.test(text);
    const guarded = distressed || no || danger || /두렵|공포|거절|웃음이 멎|그만하/.test(text);
    return {
      affection:no?-26:guarded?0:(love?26:0)+(care?13:0)+(blush?5:0),
      flutter:guarded?-12:(love?28:0)+(blush?18:0),
      tension:danger?38:distressed?24:no?23:calm?-18:blush?9:0,
      trust:/거두지 않|못 믿|믿지 않|믿을 수 없|함정|의심/.test(text)?-14:/맹세|계약|지켜줄|믿어|동맹|거래|검을 거두/.test(text)?21:0
    };
  }

  function estimate(observations) {
    const reading = {affection:50,tension:20,flutter:12,trust:25};
    const known = {};
    for(const [i,item] of observations.entries()){
      for(const key of Object.keys(reading)){
        if(!item[key]) continue;
        known[key]=true;
        reading[key]+=item[key]*Math.pow(.78,observations.length-i-1);
      }
    }
    for(const key of Object.keys(reading)) reading[key]=Math.round(Math.max(0,Math.min(100,reading[key])));
    return {...reading,known};
  }

  ZQ.RoleplayParser = {
    splitNarrationAndDialogue,
    analyzeResponse,
    scenes, sceneCue, storyChoice, observeReply, estimate, recommendation, recommendQuestId
  };
})(typeof window !== 'undefined' ? window : globalThis);
