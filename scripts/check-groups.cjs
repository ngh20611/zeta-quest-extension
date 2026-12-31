const assert=require('node:assert/strict');
module.exports=async function checkGroups({QuestEngine,sceneGoals}){
  const e=new QuestEngine();e.liveChat=true;
  await e.init('group-tests',[]);
  const snap=()=>e.getSnapshot().room;
  const turn=aiText=>e.processTurn({userText:'너희는 어떻게 할래?',aiText});
  const cases=[
    ['seating','창가에 앉기로 결정했어.','hit'],['seating','창가에 앉기로 결정했어?','stay'],
    ['seating','창가에 앉기로 결정했어도 바꿀 수 있어.','stay'],
    ['lodging','같은 방을 쓰기로 결정했어.','hit'],['teams','같은 팀 하기로 할까 고민 중이야.','stay'],
    ['teams','우린 한 팀 하기로 했다.','hit'],['duty','내가 발표 안 할게.','stay'],
    ['duty','내가 발표 맡기로 결정했어.','hit'],['phone','휴대폰을 꺼내지 마.','stay'],
    ['board','비행기를 놓쳤어?','stay'],['board','“비행기를 놓쳤어?”','stay'],
    ['board','아니, 비행기를 놓쳤어.','fail'],['carry','짐은 직접 들어줄게.','stay'],
    ['carry','짐은 직접 들어.','fail'],['why','이유는 말하지 않겠어.','fail'],
    ['command','지휘권을 포기하지 않겠다.','stay'],['plan','다시는 만나지 않을 거야.','fail']
  ];
  for(const [id,line,want] of cases){
    const hit=sceneGoals.evidence(id,line), fail=sceneGoals.failed(id,line);
    assert.equal(hit?'hit':fail?'fail':'stay',want,line);
    assert.ok(!(hit&&fail),line);
  }
  console.log(cases.length+' verdict checks OK');
  const variants=[
    ['버스가 왔다. 누구 옆에 앉을래?','seating','창가에 앉아도 돼?','창가에 앉기로 결정했어.'],
    ['비행기 탑승까지 10분. 무서워서 그런데 손잡아줘. 나랑 같이 앉자! 나 창가 자리! 자리 어떻게 앉을 건지가 문제네.','seating','누가 누구 옆에 앉을래?','두 사람은 나란히 앉았다.'],
    ['버스가 왔다. 누구 옆에 앉을래?','seating','난 창가가 좋아.','나는 민지 옆에 앉을게.'],
    ['급식실에서 자리를 어떻게 나눌까?','seating','같이 앉자.','자리가 정해졌다.'],
    ['수학여행인데 방 배정은 어떻게 하지?','lodging','같은 방 쓰자.','우리는 같은 방을 쓰기로 했다.'],
    ['기숙사 룸메이트는 누구로 정할까?','lodging','난 아직 모르겠어.','룸메이트가 정해졌다.'],
    ['체육대회 팀을 어떻게 나눌까?','teams','같은 팀 하자!','둘은 같은 팀이 됐다.'],
    ['던전 공략 전에 조 편성을 해야 해.','teams','아직 조를 못 정했다.','조 편성이 끝났다.'],
    ['동아리 발표는 누가 맡을래?','duty','네가 맡아 줘.','발표는 내가 맡을게.'],
    ['캠핑 왔는데 누가 요리할래?','duty','아무도 나서지 않았다.','내가 요리할게.']
  ];
  for(const [i,[line,id,proposal,result]] of variants.entries()){
    e.setRoom('group-'+i,[line]);
    assert.equal(snap().target,id,line+' → '+snap().target);
    await turn(proposal);
    assert.ok(!snap().completed,proposal);
    await turn(result);
    assert.equal(snap().completed,1,result);
    assert.notEqual(snap().target,id);
  }
  e.setRoom('change',['동아리 수업이 끝났다.']);
  await turn('게이트 앞에서 비행기 탑승을 기다린다. 짐은 누가 들래? 자리 어떻게 앉을 건지가 문제네.');
  assert.equal(snap().target,'seating');
  assert.equal(e.getSnapshot().goals.find(g=>g.kind==='장소').id,'board');
  await turn('지수: 같이 앉자!\n민: 그건 좀…\n아직 좌석이 정해지지 않았다.');
  assert.equal(snap().completed||0,0);
  await turn('일행은 비행기에 탑승했다. 다들 나란히 앉았다.');
  assert.equal(snap().completed,1);
  assert.ok(!e.getSnapshot().goals.some(g=>['board','seating'].includes(g.id)));
  await turn('호텔에 도착했다. 방은 어떻게 나눌까?');
  assert.equal(snap().target,'lodging');
  assert.ok(!sceneGoals.evidence('seating','나란히 앉았다면 좋았을 텐데.'));
  assert.ok(!sceneGoals.evidence('seating','창가에 앉을게, 라고 말하려다 멈췄다.'));
  assert.ok(!sceneGoals.evidence('board','비행기 안을 들여다봤다.'));
  assert.ok(sceneGoals.evidence('board','친구들이 버스에 올라탔다.'));
  assert.ok(sceneGoals.evidence('carry','친구가 캐리어를 대신 들어줬다.'));
  assert.ok(!sceneGoals.evidence('carry','그 짐 좀 들어줄래?'));
  e.setRoom('guild-world',['회의실은 조용했다.'],'길드와 헌터가 존재하는 세계');
  assert.equal(snap().target,'mission');
  assert.ok(!e.getSnapshot().goals.some(g=>g.id==='board'));
  e.setRoom('guild-meeting',['길드는 이 몸이 맡는다.'],'게이트에서 몬스터가 쏟아졌다.');
  assert.equal(snap().target,'command');
  const ends=[];
  e.subscribe((s,type,d)=>{if(type==='story_turn')ends.push(d.outcome)});
  await turn('지휘권을 포기하지 않겠다.');
  await turn('지휘권을 포기하겠다.');
  assert.deepEqual(ends,[null,'failed']);
  assert.notEqual(snap().target,'command');
  console.log(variants.length+' group decisions and multi-stage journey OK');
};
