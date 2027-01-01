// Scene goals are local. Store cue IDs, never the surrounding transcript.
(function(root){
  const ZQ=root.ZetaQuest ||= {};
  const goals={};
  function goal(id,kind,title,hint,proof){
    goals[id]={id,kind,title,hint,proof};
  }
  const say=(id,title,hint,re)=>goal(id,'대사',title,hint,re);
  const act=(id,title,hint,re)=>goal(id,'행동',title,hint,re);
  const move=(id,title,hint,re)=>goal(id,'장소',title,hint,re);
  // A cue suggests a goal. Only the next reply can complete it.
  say('occasion','오늘을 어떻게 보내고 싶은지 듣기','오늘은 어떤 하루였으면 좋겠어?',/(?:오늘|그냥|난|나는|혼자|같이).{0,28}(?:고싶|면좋겠|있을래|쉴래|보낼래|하기싫|일할래)/);
  say('aversion','그날이 싫은 이유 듣기','괜찮다면, 그날이 왜 싫은지 얘기해 줄래?',/(?:버림받|떠났|떠난|혼자였|혼자남|힘들었|외로웠|상처|기억|싫은|싫어하).{0,32}(?:거든|때문|라서|니까|어서|아서|날이야|날이었|탓이야)|(?:그날|그때|크리스마스).{0,20}(?:떠났어|버렸어|버림받았어|혼자였어)/);
  // Close a goal only on an explicit refusal or an irreversible event for that goal.
  function failed(id,text){

    const hardStop={
      seating:/좌석(?:을|은)?바꿀수없|자리(?:를|는)?바꿀수없|전부따로앉기로확정|자리배정이취소/,
      board:/탑승(?:이|은)?마감됐|탑승을거부당|비행기를놓쳤|버스를놓쳤/,
      carry:/짐은직접들어(?:라|요|야해|$)|짐을들어줄수없|짐은본인이들/,
      phone:/휴대폰을보여줄수없|전화기를꺼내지않겠/,
      lead:/단서가모두사라졌|증거가모두소실/,
      command:/지휘권을포기|길드가해산|길드를해산|지휘할생각없/,
      plan:/다시는만나지|절대안만나|만날생각없/,
      why:/이유는말하지않겠|이유를알려줄수없/,
      contact:/연락처를삭제하고차단/
    };
    return sentences(text).some(s=>{
    if(!s || /[?？]$|다면|라면|아니[야라었]|취소되지|거절하지|포기하지|취소될까|게아니|거아니|을뻔|을지도/.test(s))return false;
    if(hardStop[id]?.test(s))return true;
    return goals[id]?.kind==='대사' && /^(?:그건|그얘기는|그질문에는|이유는)?(?:대답하지않겠어|대답안할래|답변을거부한다|말하고싶지않아|더는묻지마)[.!…]*$/.test(s);
    });
  }
  say('command','길드 지휘를 맡을 근거 듣기','길드를 맡겠다고 했지. 첫 작전은 어떻게 지휘할 생각이야?',/(?:내가|나는|난|우리|길드|작전|공략).{0,30}(?:지휘해봤|지휘했|경험이있|이끌었|공략했|실적으로|전적이|승리로|앞장설|책임지겠|나누겠|투입하겠)|(?:먼저|우선|첫작전|선발대).{0,25}(?:정찰|진입|배치|확보|보낸|투입|대피|공격|수색)/);
  say('mission','첫 임무의 목표 듣기','이번 임무에서 가장 먼저 해결할 일이 뭐야?',/(?:임무|목표|우선|먼저|첫번째).{0,30}(?:구출|토벌|대피|확보|돌파|폐쇄|탈환|정찰|봉쇄|구조|조사|회수|사냥)/);
  say('qualification','선발 기준 한 가지 듣기','이번 심사에서 가장 중요하게 보는 건 뭔가요?',/(?:기준|심사|평가|테스트|선발|합격|등급).{0,32}(?:실력|점수|전투력|등급|마력|능력|실적|경력|통과|이상|본다|봅니다)|(?:실력|마력|전투력|실적).{0,18}(?:본다|기준|봅니다|중요|이상)/);
  say('supplies','쓸 수 있는 물자 확인하기','지금 쓸 수 있는 물건이 뭐가 남았어?',/(?:물통|생수|식량|통조림|장비|도구|라이터|구급함|물자).{0,20}(?:있어|남았|찾았|발견|챙겼|뿐이|있다|없어|없다|개뿐)/);
  say('offer','제안의 대가 듣기','그 제안을 받아들이면 내가 뭘 내줘야 하지?',/(?:대가|보수|보상|계약금|출연료|급여|대신).{0,22}(?:원|골드|지급|걸어|넘겨|바쳐|줘야|주겠|해줘|받겠|해야)/);
  say('name','상대의 호칭 알아내기','어떻게 불러 드리면 될까요?',/(?:라고불러|라고부르|이름은.{1,12}(?:야|이야|입니다|이다)|라고해요|라고한다)/);
  act('inspect','주변을 살피는 반응 보기','*근처를 가리킨다.* 저쪽에 뭐가 보여?',/(?:주변|주위|근처|사방|바닥|저쪽).{0,18}(?:둘러봤|살폈|훑었|확인했다|둘러본다|살핀다|바라봤)/);
  const settings={
    qualification:/등급심사|선발기준|입단시험|합격기준|오디션심사/,
    supplies:/무인도|표류|조난|보급품|식량부족/,
    offer:/스카우트|영입제안|계약조건|계약금|거래제안/,
    name:/처음뵙|이름이뭐|뭐라고부르|통성명/,
    command:/(?:길드|지휘권|대장|지휘관|리더).{0,24}(?:이몸이|내가|제가|맡는다|맡겠|맡을게|자청)/,
    mission:/길드|헌터|몬스터|레이드|공략대/,
    aversion:/(?:크리스마스|생일|기념일|이날|그날).{0,28}(?:싫다|싫어|괴롭|증오)/,
    occasion:/생일|크리스마스|기념일/,
    care:/응급실|진료실|진료기록|병동|수술실/,
    cue:/리허설|안무연습|아이돌연습생|무대연습/,
    route:/대피소|피난처|좀비|탈출구|대피경로/,
    spell:/주문서|마법사|마법진|마법주문/,
    menu:/요리사|셰프|주방|식당메뉴|레시피/,
    fault:/우주선|함선|우주정거장|관제실/,
    order:/궁궐|상소문|임금님|어명|조선시대/,
    source:/괴성|비명소리|수상한소리|이상한소리|정체불명의소리/
  };
  say('care','다음 진료 절차 듣기','다음에는 어떤 절차가 남았나요?',/(?:검사|촬영|진료|수술|입원|퇴원|치료|엑스레이|채혈).{0,12}(?:필요|하겠|합시다|하세요|받으|예정|진행|먼저|할게)/);
  say('cue','연습을 시작할 구간 듣기','어느 부분부터 맞춰 볼까?',/(?:후렴|도입부|브리지|처음|안무|인트로|[12]절).{0,12}(?:부터|다시|시작).{0,12}(?:하자|맞추|보자|할게|시작|가자)/);
  say('route','피할 방향 알아내기','어느 쪽으로 빠져나갈까?',/(?:동쪽|서쪽|남쪽|북쪽|왼쪽|오른쪽|계단|지하|옥상|정문|뒷문|골목).{0,18}(?:안전|가자|뛰어|가야|피해|나가|가면돼|통해)/);
  say('spell','주문의 효과 듣기','이 주문을 쓰면 무슨 일이 생겨?',/(?:마법|주문|마력).{0,24}(?:멈추|얼리|소환|치유|치료|바꾸|되돌|이동|만들|투명|사라|지켜|조종)/);
  say('menu','만들 음식 정하기','오늘은 뭘 만들까?',/(?:[가-힣]{2,}(?:을|를|으로|로))(?:같이|한번)?(?:만들자|만들어보|만들게|요리하자|해보자|준비하자|하자)/);
  say('fault','이상이 생긴 곳 듣기','어느 장치에 문제가 생겼지?',/(?:엔진|추진기|산소|항법|통신|동력|선체|전력).{0,15}(?:고장|손상|이상발생|끊겼|멈췄|파손|두절|부족|꺼졌|새고)/);
  say('order','왕의 명령 듣기','전하, 어떤 분부를 내리시겠습니까?',/(?:하라|하거라|오너라|오라|보내라|알리라|물러가라|명한다|막아라|부르라)$/);
  say('source','소리가 난 곳 알아내기','어디서 난 소리야?',/(?:에서|너머로).{0,8}(?:소리|괴성|비명|발자국).{0,10}(?:들려|들렸|울렸|났다)|(?:소리|괴성|비명|발자국).{0,24}(?:에서|쪽에서|너머).{0,10}(?:들려|들렸|울렸|났다|난거|새어)/);
  say('why','그 사람을 만난 이유 듣기','그날 그 사람을 만나러 간 이유가 뭐였어?',/(?:만나|만났|갔|연락|불렀|보자|찾아).{0,34}(?:거든|라서|어서|아서|길래|때문|싶었|같았|니까|려고)|(?:싶어서|궁금해서|불러서|때문에|하길래|보자고해서|부탁해서).{0,18}(?:갔|만났|연락|나갔)/);
  say('wish','상대가 원하는 결론 듣기','내 대답 말고, 넌 어떻게 됐으면 좋겠어?',/(?:난|나는|나도|그냥|우리|이대로|다시|끝내|헤어지|넘어가|계속|함께|곁에|혼자).{0,30}(?:고싶|기싫|길바|면좋겠|원해|지마|기바라|었으면해)|(?:헤어지자|그만하자|넘어가자|결정못하겠어)/);
  say('account','그날 있었던 일 한 가지 듣기','처음부터 다 말할 필요 없어. 그때 무슨 일이 있었어?',/(?:먼저|그날|그때|아까|처음에|사실은|어제|오늘).{0,32}(?:왔어|했어|봤어|갔어|줬어|잡았|만났|있었|들었|연락|전화)/);
  say('choice','상대의 선택 듣기','여기서 더 얘기할래, 아니면 그만할래?',/그만하자|더얘기|얘기할래|여기있을래|가고싶|갈래|나중에하자|싫어|^좋아$|그러자|대답하지않겠/);
  say('memory','상대가 기억하는 일 한 가지 듣기','그때 제일 먼저 떠오르는 장면이 있어?',/(?:그때|예전에|어릴때|기억나|처음).{0,32}(?:했었|했지|봤지|갔었|잖아|생각나|기억나|였어|이었어)/);
  say('rule','승부의 규칙 듣기','승부는 어떻게 정할 거야?',/(?:먼저|이기면|지면|점수|규칙|제한시간|한판).{0,32}(?:승리|이기|이긴|하자|거야|이다|해야|내기|끝)/);
  say('contact','이후 연락에 대한 답 듣기','앞으로 연락은 어떻게 할까?',/(?:연락|전화|문자).{0,15}(?:하지마|안할|할게|줘|해도돼|받지않|싫어|하지말|할래)/);
  say('pain','어디가 아픈지 답 듣기','*바로 손을 놓는다.* 어디가 아파?',/(?:손목|팔|손이|어깨|여기|거기).{0,15}(?:아파|아팠|아프|괜찮|저려)/);
  act('space','거리가 벌어지는 순간 보기','*잡은 손을 놓고 한 발 뒤로 물러선다.*',/거리가벌어|뒤로물러|한걸음물러|뒷걸음질/);
  say('lead','단서가 가리키는 대상 듣기','이 흔적은 누구와 이어져 있을까?',/(?:단서|흔적|증거|범인|발자국).{0,30}(?:거야|것같|가리|남긴|짓이|보여|향해)/);
  say('condition','상대의 조건 한 가지 듣기','네가 원하는 조건이 뭐지?',/조건은.{2,}|대신.{1,25}(?:줘|해|한다)|한다면|가져와|넘겨라|필요해|해줘야/);
  say('plan','둘이 맞출 수 있는 약속 시간 찾기','두 사람의 일정이 겹치는 시간대가 단서예요.',/(?:내일|오늘|주말|요일|아침|저녁|\d+시).{0,25}(?:만나기로|보기로|확정|약속했|만나자|보자|만날게)/);
  act('photoTogether','함께 찍은 기념사진 남기기','사진에 함께 남고 싶은 사람이 누구인지 떠올려 봐요.',/(?:함께|둘이|같이|단체|우리|둘의).{0,25}(?:사진|셀카).{0,12}(?:찍었|찍혔|남겼|완성|담겼)/);
  say('include','묻힌 한마디로 대화의 물꼬 트기','방금 대답을 듣지 못한 사람이 있어요.',/(?:셋이|세사람|모두|다같이).{0,18}(?:이야기를나눴|대화에참여했|함께웃었|이야기를나누었)|(?:대화|이야기)에(?:다시)?(?:끼어들었|합류했)/);
  const challenges={
    include:{pattern:'관계',cue:/듣지못한척|못들은척|못들은체|듣지못한체|대답을듣지못|소외된|대화에서밀려/,extra:'누구의 말에 아직 답이 없었는지 살펴봐요.',outcome:'대화에서 빠졌던 사람이 다시 참여한다.'},
    photoTogether:{pattern:'창의',cue:/(?:사진|셀카).{0,16}(?:찍고|찍다가|찍자|찍을|찍어|찍으려)|카메라를들/,extra:'누가 찍어 줄지에 따라 함께 담을 수 있는 사람이 달라져요.',outcome:'함께하는 모습이 사진에 남는다.'},
    plan:{pattern:'협상',cue:/(?:내일|오늘|주말|요일|일정|몇시|언제).{0,22}(?:만나|보자|시간|가능|약속|어때|비어|맞추)/,extra:'서로 조정할 수 없는 시간부터 살펴봐요.',outcome:'양쪽이 가능한 만남 시간을 합의한다.'}
  };
  function fallback(text,exclude=[]){
    const scene=text.replace(/\s+/g,'');
    for(const [id,spec] of Object.entries(challenges)){
      const g=goals[id];
      if(!spec.cue.test(scene)||exclude.includes(id)||exclude.includes(g.title)||evidence(id,text)||failed(id,text))continue;
      if(/거절했|싫다고|그만해|하지마|혼자있고싶|찍기싫|찍지마/.test(scene))continue;
      return {id,title:g.title,hint:g.hint,criteria:[spec.outcome],challenge:{pattern:spec.pattern,extra:spec.extra,level:'도전',source:'local'}};
    }
  }
  act('release','붙잡은 손을 놓는 장면 보기','손부터 놓고 얘기하자.',/(?:손(?:목)?|소매|어깨|팔|손아귀).{0,24}(?:놓았|놓는|놓고|놨다|놓습니다|놓음|풀었|푼다|풀고|힘이빠|거둬|떼었|뗀다|뗐다|뗐어|뗀채)/);
  act('eyes','시선이 바뀌는 순간 포착하기','*말을 멈추고 상대의 표정을 살핀다.*',/(?:시선|눈길|눈동자|고개|눈을).{0,16}(?:돌린|돌렸|피했|피한|마주|들었|든다|떨군|숙인|숙였|내리|올려|옮긴|향했|고정)/);
  act('phone','휴대폰을 꺼내는 장면 보기','그때 온 연락, 지금 확인할 수 있어?',/(?:휴대폰|핸드폰|스마트폰|전화기|폰을).{0,18}(?:꺼내|꺼냈|내밀|건넨|확인했|켜고|들었)/);
  act('ice','아이스크림에 손대는 장면 보기','아이스크림 다 녹겠다. 그거 어떻게 할래?',/(?:아이스크림|포장지|콘을).{0,22}(?:뜯|먹|버리|버렸|내려놓|집어|건네|베어|한입)/);
  act('show','상대가 물건을 보여주는 장면 보기','*손바닥을 내민다.* 잠깐 볼 수 있을까?',/꺼내보|꺼냈|내민다|펼쳐보|건넨다|건넸|보여준|보여줬|펼쳤/);
  act('ready','무기를 들거나 거두는 순간 보기','*상대를 살피며 한 발 물러선다.*',/(?:검|칼|활|무기|총).{0,16}(?:뽑|거두|꺼내|겨눴|겨눈|내렸|들었|치켜)/);
  move('park','공원 밖으로 나가기','공원 밖으로 잠깐 걸을까?',/공원(?:을|에서)?(?:빠져나왔|빠져나갔|빠져나온|벗어났|벗어난|나섰|나선|나왔|떠났)|공원밖.{0,12}(?:도착|나왔|나섰|다다|이르|섰다|서있)/);
  move('seat','앉아서 이야기할 곳 찾기','저기 잠깐 앉아서 얘기할까?',/(?:벤치|의자|소파|계단|테이블|자리에).{0,18}(?:앉았|앉는|앉아있|걸터앉|자리잡|착석)/);
  move('exit','지금 있는 곳을 떠나기','*출구 쪽을 바라본다.* 여기서 나갈까?',/문을.{0,12}(?:나서|나갔|나선|나왔|나섰)|밖으로.{0,12}(?:나왔|나갔|나선|나섰)|자리를(?:떠났|뜬다|벗어났)|골목을(?:벗어났|빠져나왔)/);
  move('inside','다른 공간에 들어가기','*주변을 둘러본다.* 안에 들어가 볼까?',/(?:안으로|카페|가게|편의점|방으로|건물|식당|교실|도서관|회의실).{0,18}(?:들어갔|들어섰|들어선|들어왔|도착했|자리잡)/);
  move('explore','새로운 구역에 도착하기','다음 길로 가 볼까?',/(?:문|성|통로|숲|신전|던전|계단|동굴|길).{0,18}(?:지났|도착|다다랐|들어섰|건넜|넘었|나타났)/);
  // Detect the latest open decision across settings. A suggestion is not an assignment.
  const decisions={
    seating:/자리.{0,10}(?:어떻게|누구|정할|나눌|배정|배치)|누구.{0,8}앉|어디.{0,6}앉|옆자리.{0,8}(?:될까|되지|앉)|좌석.{0,8}(?:어떻게|누구|정할|배정)/g,
    lodging:/방배정|룸메이트.{0,8}(?:누구|정할)|방(?:은|을|이)?(?:어떻게|누구|누가|나눌)|누구.{0,6}방을?쓰/g,
    teams:/(?:팀|조)(?:은|를|을|는)?(?:어떻게|누구|편성|나눌|짜자|짤까)|누구.{0,6}(?:한팀|같은조)/g,
    duty:/역할분담|담당.{0,6}누가|누가.{0,10}(?:맡|할래|하겠|들래|담당|운전|들지)/g
  };
  say('seating','누가 어디에 앉을지 정하기','각자 누구 옆에 앉을래? 자리 하나씩 정하자.',/(?:옆|창가|통로|앞자리|뒷자리|뒤쪽|앞쪽|[0-9]+[a-zA-Z열번]|나란히|같이).{0,10}(?:앉을게|앉기로(?:했|결정했)|앉았다|앉는다|앉겠어|앉을래$|자리잡았다)|(?:자리|좌석)(?:배정|배치)?(?:가|이|을|를)?(?:정해졌|확정됐|정했다|배정됐|끝났)/);
  say('lodging','같은 방을 쓸 사람 확인하기','방은 누구랑 같이 쓸래?',/(?:같은방|한방|방을|방은).{0,15}(?:쓰기로(?:했|결정했)|배정받|쓸게|같이써$)|(?:방배정|룸메이트).{0,5}(?:정해졌|확정됐|끝났)/);
  say('teams','한 팀이 된 사람들 확인하기','먼저 한 팀만 정해 볼까?',/(?:같은팀|같은조|한팀|한조).{0,10}(?:됐|되었다|하기로(?:했|결정했|정했|$)|할게|꾸렸)|(?:조편성|팀편성|팀배정).{0,6}(?:끝났|확정됐|정해졌)/);
  say('duty','맡을 사람 한 명 정하기','한 가지씩 맡자. 누가 먼저 할래?',/(?:내가|제가|나는|저는|난).{0,15}(?:할게|맡겠|맡을게|하겠|들게)|(?:담당|역할|발표|운전|요리).{0,12}(?:맡았다|맡기로(?:했|결정했)|정해졌)/);
  move('board','일행이 탑승하는 장면 보기','이제 다 같이 타러 갈까?',/(?:비행기|버스|기차|열차|항공기|일행|친구들).{0,16}(?:올라탔|탑승했|탑승을마쳤|탑승한다|올라탄|에탔다)/);
  act('carry','짐을 들어 주는 장면 보기','짐은 어떻게 나눠 들까?',/(?:짐|가방|캐리어).{0,16}(?:들어줬|들어주었|받아들었|나눠들었|대신들었다|넘겨받았다)/);
  function updateDecision(room,text){
    const compact=text.replace(/\s+/g,'');
    let latest=-1;
    let pending=room.decisionAge<3?room.openDecision:null;
    room.decisionAge=(room.decisionAge||0)+1;
    for(const [id,re] of Object.entries(decisions)){
      for(const match of compact.matchAll(re)){
        if(match.index<=latest)continue;
        latest=match.index;
        pending=id;
        room.decisionAge=0;
      }
    }
    room.openDecision=pending && !evidence(pending,text)?pending:null;
  }
  function cues(text){
    const t=text.replace(/\s+/g,'');
    return Object.entries({
      ...settings,
      transit:/탑승|공항|비행기|버스정류장|기차역|승강장/, luggage:/캐리어|짐좀|짐을|짐많|짐은/,
      third:/전남친|전여친|팔짱|바람피|불륜|선배.{0,26}(?:만나|만났|연락|달라졌|팔|붙잡|전화)/,
      doubt:/넘어가|뭘원하|잘못했다고|미안하다고|헤어지|용서|변명|사과(?:해|했|하|드|받|를(?:요구|받|구|하|했))/,
      grasp:/붙잡|잡아당|움켜쥐|움켜쥔|팔을잡|손목을잡/,
      park:/공원|산책로/, seated:/벤치|의자|소파/, outside:/골목|거리에서|길거리|길가|광장/,
      weapon:/검을|칼을|총을|무기|활을/, indoor:/교실|카페|회의실|연회장|사무실|거실|식당|도서관/,
      ice:/아이스크림/,phone:/전화|연락|휴대폰|핸드폰/,danger:/전투|던전|무기|검을|기사단|마왕/,
      mystery:/탐정|단서|증거|수사|범인/,work:/직장|업무|보고서|회의안건|마감/,schedule:/내일뭐할까|다음데이트|(?:내일|주말|요일|일정|몇시|언제).{0,22}(?:만나|보자|시간|가능|약속|어때|비어|맞추)/
    }).filter(([,re])=>re.test(t)).map(([id])=>id);
  }
  function sentences(text){
    return text.replace(/[“”"'‘’*]/g,'').split(/[\n.!。！]|(?<=[?？])/).map(line=>line.replace(/[\s…]/g,''));
  }
  function evidence(id,reply){
    const g=goals[id];
    if(!g)return false;
    return sentences(reply).some(s=>{
      if(/[?？]$/.test(s))return false;
      if(/결정했어도|기로할까|기로고민/.test(s))return false;
      if(id==='duty' && /안(?:할게|맡|하겠|들게)/.test(s))return false;
      if(g.kind!=='대사' && /지마|지말/.test(s))return false;
      if(!s || /^(?:\[?(?:guest|유저|사용자|당신)\]?(?:의|이|가|은|는|[:：])|\[(?:guest|유저|사용자|당신)\])/i.test(s))return false;
      if(/게아니|건아니|아직몰라|가정해(?:보|봐|서)|소문이|지도모른|을까고민|설까고민|말까고민|던기억|꺼내줘|을줄알았|할수없|못하겠|안된|안돼/.test(s))return false;
      if(id==='wish' && /뭘원|무엇을원|너는|넌|싶어해/.test(s))return false;
      if(/지않|지못|할뻔|려다|려던|려했|척했|않았|안했|안갔|거짓말이었|라면|다면|라고물|냐고|라고했|못하겠다는/.test(s))return false;
      if(g.kind!=='대사' && /상상|계획|제안|가자|갈까|나갈래|고싶|예정|하려고|려고|놓아줘|놓는척|려는|달라고|라는말|는게어때|는건어때|않는|않았다/.test(s))return false;
      return g.proof.test(s);
    });
  }
  function options(room){
    const has=x=>room.contextTags?.flat().includes(x);
    const adventure=has('danger')||['adventure','ropan'].includes(room.questId);
    const debate=has('doubt')||room.story==='answer'||room.story==='explain';
    const setting=room.contextTags?.slice().reverse().flat().find(tag=>Object.hasOwn(settings,tag) && !(tag==='supplies' && has('route')));
    const sayId=room.story==='boundary'?'pain':room.story==='part'?'contact':room.story==='pause'?'space':room.openDecision || (has('third') && debate?'why':debate?'wish':setting || (has('mystery')||room.questId==='mystery'?'lead':
      has('work')||room.questId==='work'?'condition':room.contextTags?.at(-1)?.includes('schedule')?'plan':room.worldGoal || (adventure?'condition':room.questId==='rival'?'rule':
      room.questId==='family'?'memory':['friends','romance'].includes(room.questId)?'choice':
      room.questId==='comfort'||room.story==='distress'?'wish':'choice')));
    const action=room.story==='part'?'space':room.story==='boundary'?'space':has('grasp')?'release':has('luggage')?'carry':has('ice')?'ice':has('phone')?'phone':has('weapon')?'ready':has('mystery')?'show':has('supplies')?'inspect':'eyes';
    const place=room.story==='part'?'exit':has('transit')?'board':has('park')?'park':adventure?'explore':has('outside')?'seat':has('seated')||has('indoor')?'exit':'inside';
    const cue=room.contextTags?.at(-1)?.find(x=>x==='include'||x==='photoTogether');
    const pool=[...(cue&&!['boundary','part','pause'].includes(room.story)&&!room.openDecision?[cue]:[]),sayId,action,place,...(has('command')||has('mission')||room.worldGoal==='mission'?['mission','teams','duty']:[]),debate?'account':'choice','eyes','exit',has('seated')?'inside':'seat','wish','show','account','space','inside'];
    const available=[...new Set(pool)].filter(id=>!room.recentGoals?.includes(id) && !(id==='inside' && has('indoor')));
    // Keep a selectable alternative in each category even after several hits.
    for(const kind of ['대사','행동','장소']){
      if(!available.some(id=>goals[id].kind===kind))available.push(pool.find(id=>goals[id].kind===kind));
    }
    if(room.aiChosen && goals[room.target] && !available.includes(room.target))available.unshift(room.target);
    return available;
  }
  function select(room,skip=false){
    const pool=options(room);
    const index=pool.indexOf(room.target);
    if(!skip && index>=0 && index<3)return;
    room.target=skip && index>=0?pool[(index+1)%pool.length]:pool[0];
    room.attempts=0;
  }
  function record(room,text){
    updateDecision(room,text);
    const tags=cues(text);
    const local=fallback(text);
    if(local&&local.id!=='plan')tags.unshift(local.id);
    const boarded=evidence('board',text)||/호텔에|숙소에|하차했|착륙했/.test(text.replace(/\s+/g,''));
    const carried=evidence('carry',text);
    const moved=['park','exit','inside','explore'].some(id=>evidence(id,text));
    const released=evidence('release',text);
    const history=(room.contextTags||[]).slice(-4);
    const topics=[...Object.keys(settings),'mystery','danger','work','schedule'];
    const topic=topics.find(tag=>tags.includes(tag));
    if(topic)for(let i=0;i<history.length;i++){
      history[i]=history[i].filter(tag=>!topics.includes(tag));
    }
    room.contextTags=[...history,tags].map(row=>row.filter(tag=>
      !(boarded && tag==='transit') && !((carried || boarded) && tag==='luggage') &&
      !(row!==tags && (moved || tags.includes('park') || tags.includes('outside')) && tag==='indoor') && !(released && tag==='grasp') && !(moved && ['park','seated','outside','ice'].includes(tag))));
    room.recentGoals=[...new Set([...Object.keys(goals).filter(id=>evidence(id,text)),...(room.recentGoals||[])])].slice(0,3);
  }
  // Platform onboarding is not a story action. Keep narrative uses of profiles.
  function profileSetup(value){
    const text=String(value||'').replace(/[\s*·"'“”]/g,'');
    return /프로필(?:을|로|을함께|을직접)?(?:선택|설정|등록|변경|만들|고르|골라|정하기|꾸미기|생성|적용)|(?:공동|공용|추천|대화|채팅)프로필(?:을|로)?(?:결정|합의|정하|맞추|시작)|^(?:추천)?(?:공동|공용|대화|채팅)프로필$/.test(text);
  }
  ZQ.sceneGoals={goals,fallback,challenges,options,select,record,evidence,failed,profileSetup};
})(typeof window!=='undefined'?window:globalThis);
