const assert=require('node:assert/strict');
for(const name of ['roleplay-parser','themes','scene-goals','rewards','story-manager','quest-engine','ai-coordinator'])require('../src/'+name);
const {QuestEngine,storyManager:m}=ZetaQuest;
(async()=>{
  const e=new QuestEngine();
  e.liveChat=true;
  await e.init('station',['기차역에서 편지를 기다리고 있다.']);
  e.updateSettings({autoAI:true});
  const room=()=>e.getRoomState(),arc=()=>room().arc;
  const event=(type,ref,label,action,quote)=>({type,ref,label,action,quote});
  const discover=event('discover',0,'사라진 편지','내 편지 봤어?','한 통도 못 받았어');
  const choose=event('choose',1,'막차 전 직접 전달','직접 줄게','승강장에서 기다릴게');
  const loss=event('loss',2,'남겨진 편지','','편지를 못 전한 채 막차가 떠났다');
  const resolve=event('resolve',2,'마지막 편지','','편지를 받아 주머니에 넣었다');
  async function turn(ev){
    await e.processTurn({userText:ev.action||'여기야',aiText:ev.quote,ai:{event:ev,verdict:'hit',title:'역에서 만나기',memory:'막차',reason:'목표 달성'}});
  }
  await turn(discover);
  assert.equal(arc().marks.length,1);
  assert.equal(e.getSnapshot().trophyCount,0);
  await turn(choose);
  assert.match(m.brief(arc()),/^#2 선택/);
  assert.equal(e.getSnapshot().trophyCount,0);
  e.chapterAction('pause');
  await turn(resolve);
  assert.equal(room().turnsUsed,2);
  e.chapterAction('resume');
  await turn({...resolve,ref:1});
  await turn({...resolve,quote:'다음에 전할게'});
  assert.equal(arc().status,'active');
  await turn(loss);
  assert.equal(arc().status,'review');
  e.chapterAction('continue');
  await turn(loss);
  assert.equal(arc().status,'active');
  await turn({...loss,quote:'막차는 떠났고 편지는 손에 남았다'});
  e.chapterAction('confirm');
  assert.equal(arc().status,'failed');
  assert.equal(e.getSnapshot().trophyCount,0);
  e.chapterAction('next');
  await turn(discover);
  const ref=arc().ref;
  e.chapterAction('stop');
  e.chapterAction('next');
  e.chapterAction('restore',2);
  assert.equal(arc().ref,ref);
  await turn({...choose,ref});
  const chosen=arc().ref;
  await turn({...resolve,ref:chosen});
  await turn({...resolve,ref:chosen});
  assert.equal(e.getSnapshot().trophyCount,1);
  assert.equal(e.data.shelves.station[0].moments.length,3);
  e.chapterAction('next');
  e.selectQuest('friends');
  e.autoSelect(['역으로 돌아왔다.']);
  assert.equal(arc().id,4);
  assert.equal(m.validate(discover,'아니','한 통도 못 받았어'),null);
  assert.equal(m.validate(resolve,'여기야','아직 안 받았다'),null);
  const c=m.create();
  m.advance(c,discover,discover.action,discover.quote,1);
  m.advance(c,choose,choose.action,choose.quote,2);
  m.advance(c,event('cancel',2,'취소','','약속은 취소야'),'응','약속은 취소야',3);
  m.advance(c,resolve,'응',resolve.quote,4);
  assert.equal(c.status,'active');
  assert.equal(c.choice,0);
  const coffee = (type,ref,action,quote) => ({...event(type,ref,'두 잔의 아침',action,quote),prop:'coffee'});
  const start = coffee('discover',0,'뭐가 그리웠어?','같이 마시던 커피가 그리웠어');
  const promise = coffee('choose',1,'수요일은 어때?','좋아. 수요일에 만나자');
  const finishCoffee = coffee('resolve',2,'잘 잤어?','우리는 함께 커피를 마셨다');
  const examples={
    cake:'생일 케이크',audio:'내 헤드폰',housekey:'내 집 열쇠',mirror:'손거울',bear:'곰인형',
    dagger:'단검',grimoire:'마도서',tiara:'티아라',binary:'우리 사이가 멀어졌어',mended:'화해했어',
    glasswing:'두려움을 극복했어',navigator:'나침반',sands:'남은 시간',beacon:'희망이 생겼어',
    bouquet:'그 꽃다발',umbrella:'우리 우산',vow:'반지를 봤어',watch:'회중시계',
    musicbox:'오르골',potion:'치유 물약',thread:'우리 인연',bloom:'마음을 열었어'
  };
  for(const [key,text] of Object.entries(examples)){
    const marks=[];
    assert.equal(m.chapterProp({marks:[{...start,prop:key}]}),null);
    for(const [i,mark] of [start,promise,finishCoffee].entries()){
      marks.push({...mark,prop:key,quote:i?'그대로 이어졌다':text});
      assert.equal(m.chapterProp({marks}).id,key+'-'+(i+1));
    }
    assert.equal(m.chapterProp({marks:marks.slice(0,1).concat(marks[2])}),null);
  }
  const morning = m.create();
  m.advance(morning,start,start.action,start.quote,1);
  assert.equal(m.chapterProp(morning)?.stage || 0,1);
  m.advance(morning,promise,promise.action,promise.quote,2);
  assert.equal(m.chapterProp(morning)?.stage || 0,2);
  const moved = structuredClone(morning);
  const changed = coffee('redirect',2,'목요일로 바꿀까?','그럼 목요일 아침에 만나자');
  m.advance(moved,changed,changed.action,changed.quote,3);
  assert.equal(m.chapterProp(moved)?.stage || 0,2);
  assert.equal(m.chapterProp({marks:[{...discover,prop:'coffee'}]})?.stage || 0,0);
  m.advance(morning,event('cancel',2,'취소','','오늘 약속은 취소야'),'응','오늘 약속은 취소야',3);
  assert.equal(m.chapterProp(morning)?.stage || 0,1);
  assert.equal(m.chapterProp(c)?.stage || 0,0);
  await turn(start);
  await turn({...promise,ref:arc().ref});
  assert.equal(m.chapterProp(arc())?.stage || 0,2);
  await turn({...finishCoffee,ref:arc().ref});
  assert.equal(e.data.shelves.station[0].ornament.id,'morning-3');
  assert.equal(e.getSnapshot().trophyCount,2);
  e.chapterAction('next');
  for (const [prop, noun] of [['letter','편지'],['photo','사진'],['ticket','승차권']]) {
    await turn({...start, prop, quote:noun+' 한 장을 발견했어'});
    assert.equal(m.chapterProp(arc()).id,prop+'-1');
    await turn({...promise, prop,ref:arc().ref});
    assert.equal(m.chapterProp(arc()).id,prop+'-2');
    await turn({...finishCoffee, prop,ref:arc().ref,quote:noun+'을 함께 확인했다'});
    assert.equal(e.data.shelves.station[0].ornament.id,prop+'-3');
    e.chapterAction('next');
  }
  for(const [prop,quote] of Object.entries(examples)){
    await turn({...start,prop,quote});
    await turn({...promise,prop,ref:arc().ref});
    await turn({...finishCoffee,prop,ref:arc().ref,quote:'함께 약속을 지켰다'});
    assert.equal(e.data.shelves.station[0].ornament.id,prop+'-3');
    e.chapterAction('next');
  }
  global.chrome={runtime:{id:'mock'}};
  let finish;
  chrome.runtime.sendMessage=()=>new Promise(resolve=>{finish=resolve});
  const coord=ZetaQuest.createAiCoordinator(e,()=>({isProfile:()=>false,isCatalogue:()=>false,description:()=>''}));
  e.previewTurn(discover.action);
  const pending=coord.judge({userText:discover.action,aiText:discover.quote});
  e.chapterAction('pause');coord.invalidate();e.chapterAction('resume');
  finish({event:discover,anchor:discover.quote,verdict:'hit'});
  await pending;
  assert.equal(arc().marks.length,0);
  Object.assign(room(),{target:'plan',aiTitle:'',challenge:null,progress:0,picked:false});
  e.refreshContext(['한 명이 말하자 친구가 못 들은 척했다.']);
  assert.equal(room().target,'include');
  const goal={title:'다 같이 대화하기',hint:'표정을 살펴봐요.',criteria:['대화에 참여한다','세 사람이 함께 말한다'],challenge:{pattern:'관계',level:'도전'}};
  e.applySuggestion({...goal,challenge:{...goal.challenge,alternatives:[{...goal,title:'공동 활동 만들기'}]}});
  e.reroll();assert.equal(room().aiTitle,'공동 활동 만들기');
  e.reroll();assert.equal(room().aiTitle,goal.title);
  chrome.runtime.sendMessage=async()=>({verdict:'hit',result:'solved',easy:true,anchor:'성공',fallbackReason:'no_candidate',input:1,output:2});
  e.previewTurn('함께 하자');
  await coord.judge({userText:'함께 하자',aiText:'성공했다.'});
  assert.equal(room().challenge.source,'waiting');
  assert.equal(room().challengeHistory.at(-1).easy,true);
  const done=room().completed;
  chrome.runtime.sendMessage=async msg=>{
    assert.equal(msg.current,'');
    return {...goal,anchor:'친구',verdict:'next',input:1,output:2};
  };
  e.previewTurn('가자');
  await coord.judge({userText:'가자',aiText:'친구가 도착했다.'});
  assert.equal(room().aiTitle,goal.title);
  assert.equal(room().completed,done);
  console.log('Legacy migration, local reroll and waiting recovery OK');
  console.log('Chapter evidence, failure review, pause, archive, unique reward, cancellation and late reply OK');
})().catch(err=>{console.error(err);process.exitCode=1});
