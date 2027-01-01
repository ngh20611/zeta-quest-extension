const assert=require('node:assert/strict');
const samples=[
  ['medical','응급실 의사가 진료 기록을 펼친다.','care','우선 엑스레이 검사가 필요합니다.','검사가 필요할까요?'],
  ['stage','아이돌 연습생이 리허설을 준비한다.','cue','후렴부터 다시 맞춰 보자.','후렴부터 할까 말까 고민했다.'],
  ['survive','좀비가 몰려오는 폐허다. 대피소를 찾아야 해.','route','동쪽으로 가면 안전해.','어디로 가야 해?'],
  ['fantasy','마법사가 주문서를 펼친다.','spell','이 마법은 시간을 멈추는 힘이 있어.','마법의 효과가 뭐냐고?'],
  ['food','주방에서 요리사가 재료를 살핀다.','menu','오늘은 파스타를 만들자.','뭐 먹을래?'],
  ['sci-fi','우주선에 경보가 울린다. 함장이 통신을 켰다.','fault','엔진이 고장 났다.','엔진은 멀쩡해.'],
  ['history','조선의 궁궐에서 임금이 상소문을 읽는다.','order','당장 대신들을 불러오너라.','무슨 명을 내릴까 고민했다.'],
  ['ghost','폐교가 조용해졌다. 갑자기 이상한 소리가 들렸다.','source','그 소리는 음악실에서 들려왔다.','아무 소리도 안 들려.']
];
const pairs={
  qualification:['평가 기준은 마력입니다.','심사가 아직 안 끝났다.'],
  supplies:['식량이 조금 남았어.','식량을 찾으러 갈까?'],
  offer:['보수는 백 골드야.','대가는 아직 몰라.'],
  name:['제 이름은 유리입니다.','이름은 뭐야?'],
  inspect:['주변을 살폈다.','주변을 살피려다 멈췄다.'],
  command:['내가 공략대를 지휘했어.','내가 지휘할까?'],
  mission:['우리의 임무는 민간인 구출이다.','첫 임무가 뭐지?'],
  seating:['둘이 나란히 앉았다.','같이 앉자!'],
  lodging:['우리 둘은 같은 방을 쓰기로 했다.','누구랑 같은 방 쓰지?'],
  teams:['둘은 한 팀이 됐다.','팀을 정해야 해.'],
  duty:['제가 맡겠습니다.','누가 맡을까?'],
  board:['친구들이 버스에 올라탔다.','아직 버스가 안 왔어.'],
  carry:['가방을 받아들었다.','가방을 들어줄래?'],
  occasion:['오늘은 혼자 쉴래.','오늘은 뭘 할까?'],
  aversion:['그날 혼자였어.','그날이 왜 싫어?'],
  why:['궁금해서 만나러 갔어.','왜 만났냐고?'],
  wish:['난 혼자 있고 싶어.','난 혼자 있고 싶었던 게 아니야.'],
  account:['어제 먼저 전화했어.','어제 전화했어?'],
  choice:['그러자.','모르겠어.'],
  memory:['어릴 때 여기 자주 왔잖아.','어릴 때 여기 왔던 거 기억나?'],
  rule:['먼저 도착하면 승리야.','점수로 할지 아직 몰라.'],
  contact:['전화하지 마.','전화할게, 라고 말할 줄 알았어?'],
  pain:['손목이 아파.','네 팔이 아파?'],
  space:['한 걸음 물러섰다.','한 걸음 물러설까 고민한다.'],
  lead:['단서는 그를 가리킨다.','단서가 뭘 가리키는 거야?'],
  condition:['열쇠를 가져와.','조건은 아직 몰라.'],
  include:['셋이 이야기를 나눴다.','그는 대화에 끼지 못했다.'],
  photoTogether:['둘이 기념사진을 찍었다.','사진을 찍을까?'],
  plan:['토요일에 보자.','내일은 안 돼.'],
  release:['손을 놓았다.','손을 놓았다고 가정해 보자.'],
  eyes:['고개를 돌렸다.','고개를 돌리려다 멈췄다.'],
  phone:['휴대폰을 꺼냈다.','휴대폰을 꺼내 줘.'],
  ice:['아이스크림을 한 입 먹었다.','아이스크림을 먹을까 고민했다.'],
  show:['봉투를 건넸다.','봉투를 건넸다는 건 거짓말이었다.'],
  ready:['검을 뽑았다.','검을 뽑으려 했다.'],
  park:['공원을 떠났다.','공원을 떠났다는 상상을 했다.'],
  seat:['벤치에 앉았다.','벤치에 앉는 게 어때?'],
  exit:['문을 나섰다.','문을 나섰을지도 모른다.'],
  inside:['카페에 들어섰다.','카페에 들어섰던 기억이 났다.'],
  explore:['숲을 지났다.','숲을 지났다는 소문이 있다.']
};
module.exports=async function variants({QuestEngine,sceneGoals}){
  const engine=new QuestEngine();engine.liveChat=true;
  await engine.init('variants',[]);
  const misses=[];
  engine.setRoom('known-source',['폐교 복도에서 이상한 소리가 들렸다.']);
  assert.notEqual(engine.getSnapshot().room.target,'source');
  for(const [room,line,id,yes,no] of samples){
    engine.setRoom(room,[line]);
    if(engine.getSnapshot().room.target!==id)misses.push(room);
    await engine.processTurn({userText:yes,aiText:no});
    if(engine.getSnapshot().room.completed)misses.push(room+' false hit');
    await engine.processTurn({userText:'말해줘.',aiText:yes});
    if(engine.getSnapshot().room.completed!==1)misses.push(room+' missed');
    pairs[id]=[yes,no];
  }
  for(const [id,[yes,no]] of Object.entries(pairs)){
    if(!sceneGoals.evidence(id,yes))misses.push(id+' missed');
    if(sceneGoals.evidence(id,no))misses.push(id+' false hit');
    if(sceneGoals.evidence(id,'Guest는 '+yes))misses.push(id+' player');
  }
  const mixed=[
    ['release','Guest: 손을 놓았다.\n상대: 난 아직 잡고 있어.',false],
    ['release','민지: 놓아 줘.\n태호가 손을 놓았다.',true],
    ['inside','[유저] 카페에 들어섰다.\n직원: 환영합니다.',false],
    ['space','경비병이 한 걸음 물러났다.\n상인은 문을 열었다.',true],
    ['plan','수현: 내일 만나자고 했었지?\n준: 아직 몰라.',false],
    ['plan','수현: 오늘은 안 돼.\n준: 그럼 토요일에 보자.',true],
    ['choice','같이 갈래?',false],
    ['choice','나는 여기 있을래.',true],
    ['order','왕: “어서 돌아오너라!”',true],
    ['source','복도 끝에서 비명이 들려왔다.',true],
    ['menu','김치찌개로 하자.',true],
    ['care','우선 채혈부터 할게요.',true],
    ['route','북쪽은 막혔어. 뒷문으로 뛰어!',true],
    ['fault','통신이 두절됐습니다.',true],
    ['spell','이 주문으로 상처를 치료해.',true],
    ['cue','2절부터 가자!',true],
    ['ice','아이스크림을 먹고 싶다고 했다.',false],
    ['phone','휴대폰을 꺼내려던 손이 멈췄다.',false],
    ['park','그는 공원을 떠났을 뿐이었다.',true],
    ['exit','문을 나섰다는 말은 거짓말이었다.',false]
  ];
  for(const [id,line,expected] of mixed){
    if(sceneGoals.evidence(id,line)!==expected)misses.push(id+' '+line);
  }
  console.log(mixed.length+' mixed dialogue checks');
  assert.deepEqual(misses,[]);
  assert.deepEqual(Object.keys(pairs).sort(),Object.keys(sceneGoals.goals).sort());
  console.log(samples.length+' additional scenarios, '+Object.keys(pairs).length*3+' evidence checks OK');
};
