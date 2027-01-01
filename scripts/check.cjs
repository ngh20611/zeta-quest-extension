const assert = require('node:assert/strict');
const fs = require('node:fs');
require('../src/roleplay-parser');
require('../src/scene-goals');
require('../src/themes');
require('../src/rewards');
require('../src/quest-engine');
const {QuestEngine, QUEST_PRESETS} = globalThis.ZetaQuest;

async function check() {
  const parser = ZetaQuest.RoleplayParser;
  for(const id of ['voyage','nova','stage','nocturne','adventure','mystery','friends','rival','repair','romance','family']) {
    const snapshot={quest:{id:'conversation',theme:'custom',sceneScore:id},design:'auto'};
    assert.equal(ZetaQuest.themes.resolve(snapshot),id);
    assert.equal(ZetaQuest.themes.artwork(snapshot).accent,ZetaQuest.themes.meta[id].swatch);
    assert.equal(ZetaQuest.themes.resolve({...snapshot,design:'ropan'}),'ropan');
  }
  assert.equal(parser.recommendation(['승부하자'],'수학여행').id,'rival');
  assert.equal(parser.recommendation(['승부하자','교실에 왔네'],'').id,'friends');
  assert.equal(parser.recommendation([],'가족과의 일상').reason,'작품 정보 · 가족');
  const killerIntro='견습 킬러 백시연. 같은 아파트 이웃에게 직업을 들켜 비밀 유지에 나선다. 사무실 상사에게 들키면 끝이다.';
  assert.equal(parser.recommendation([],killerIntro).id,'mystery');
  assert.equal(parser.recommendation(['설명할게, 무서워하지 마.'],killerIntro).id,'mystery');
  for(const name of ['compass','lantern']) for(const ext of ['.webp','.mp3','.mp4','-fail.mp4'])
    assert.ok(fs.statSync('assets/'+name+ext).size>1024);
  const dialog=new QuestEngine();
  dialog.liveChat=true;
  await dialog.init('scene',['산책하는 가족들이 지나갔다.','손끝이 떨리고 눈시울이 붉어진다. 너무 세게 잡지 마.','나한테 뭘 원하는 거야? 우리 그냥 넘어가는 거지?'],'첫사랑');
  assert.equal(dialog.getSnapshot().room.story,'answer');
  assert.equal(dialog.getSnapshot().turnsLeft,null);
  assert.ok(parser.observeReply('눈시울이 붉어지고 손끝이 떨린다.').flutter<=0);
  for(const [userText,decision] of [['왜 그랬어?','질문하기'],['난 아직 넘어갈 수 없어','선 긋기'],['생각할 시간이 필요해','판단 보류'],['우리 헤어지자','관계 끝내기'],['넘어가자','받아들이기']]){
    await dialog.processTurn({userText,aiText:'왜 그래?'});
    assert.equal(dialog.getSnapshot().room.decision,decision);
  }
  for(let i=0;i<4;i++)await dialog.processTurn({aiText:'잠깐 침묵했다.',userText:'…'});
  assert.equal(dialog.getSnapshot().room.turnsUsed,9);
  assert.equal(dialog.getSnapshot().room.status,'active');
  assert.equal(dialog.getSnapshot().room.choices,5);
  dialog.selectQuest('friends');
  await dialog.processTurn({aiText:'그냥 넘어가는 거지?',userText:'아니'});
  assert.equal(dialog.getSnapshot().turnsLeft,5);
  dialog.syncStory('그냥 넘어가는 거지?','');
  assert.equal(dialog.getSnapshot().room.turnsUsed,1);
  assert.equal(dialog.getSnapshot().room.story,'answer');
  const live=new QuestEngine();
  live.liveChat=true;
  await live.init('live-case',['공원 벤치에 앉았다. 선배에게 연락이 왔어.','양 어깨를 붙잡으며 우리 그냥 넘어가는 거지?']);
  const snap=()=>live.getSnapshot();
  const turn=(userText,aiText)=>live.processTurn({userText,aiText});
  assert.deepEqual(snap().goals.slice(0,3).map(g=>g.id),['why','release','park']);
  const proof=ZetaQuest.sceneGoals.evidence;
  for(const [id,yes,no] of [
    ['why','부탁해서 만났어.','어제 연락했어.'],
    ['wish','난 그만하고 싶어.','나한테 뭘 원하는 거야?'],
    ['release','어깨에서 손을 뗐다.','손을 놓으려다 멈췄다.'],
    ['park','둘은 공원을 벗어났다.','공원을 벗어나지 않았다.']
  ]){
    assert.ok(proof(id,yes),id);
    assert.ok(!proof(id,no),id);
  }
  live.switchGoal('park');
  await turn('공원 밖으로 나갔다.','공원을 나가자고? 아직 벤치에 있을래.');
  assert.ok(!snap().room.completed);
  await turn('같이 걸을까?','둘은 공원을 나섰다.');
  assert.equal(snap().room.completed,1);
  assert.ok(!snap().goals.some(g=>g.id==='park'));
  live.switchGoal('release');
  await turn('손 놔.','상대가 손을 놓았다.');
  assert.equal(snap().room.completed,2);
  const before=snap().room.target;
  for(let i=0;i<3;i++)await turn('응','침묵했다.');
  assert.notEqual(snap().room.target,before);
  assert.equal(snap().room.completed,2);
  assert.equal(snap().room.turnsUsed,6);
  assert.equal(snap().room.status,'active');
  const samples=[["학교","동아리 선배에게 연락이 왔다. 내일 수업 끝나면 시간 돼?","plan","내일 세 시에 만나자."],
    ["직장","회사 선배가 보고서를 내밀었다. 오늘 마감인데 수정할 수 있겠어?","condition","대신 자료를 넘겨줘."],
    ["추리","탐정이 바닥의 발자국을 살폈다. 단서가 더 필요해.","lead","발자국이 창고를 향해 있어."],
    ["모험","던전에서 기사가 검을 겨누며 길을 막았다.","condition","통과하려면 열쇠가 필요해."],
    ["로판","북부 대공이 연회장에서 계약서를 내밀었다.","condition","조건은 단 하나, 비밀을 지켜."],
    ["위로","지쳤어. 눈물이 흘렀다.","wish","난 지금 혼자 있고 싶어."],
    ["가족","엄마가 오래된 가족사진을 꺼냈다.","memory","어릴 때 여기서 놀았잖아."],
    ["라이벌","야구 라이벌이 승부를 제안했다.","rule","먼저 세 점을 내면 이기는 거야."],
    ["친구","수학여행 버스에서 친구가 묻는다. 내일 뭐 할까?","plan","내일 아침에 같이 보자."],
    ["연애","첫사랑과 카페에 앉아 다음 데이트 얘기를 꺼냈다.","plan","주말에 다시 만나자."],
    ["갈등","어깨를 붙잡았다. 선배에게 연락이 왔어. 그냥 넘어가는 거지?","why","선배가 부탁해서 만났어."],
    ["일상","사과를 깎으며 한 조각 건넨다.","choice","여기 있을래."],
    ["거절","아파, 손목을 잡지 마.","pain","손목이 아파."],
    ["운동","축구부 선배가 팔짱을 끼고 승부를 걸었다.","rule","먼저 넣으면 이긴다."],
    ["이동","공원 벤치에서 일어나 카페에 들어섰다.","choice","그만하자."]];
  const rooms=new QuestEngine();
  rooms.liveChat=true;
  await rooms.init('initial',[]);
  rooms.setRoom('old-trip',[], '수학여행으로 제주도 휴게소에 도착했다');
  rooms.selectQuest('tsundere-next');
  rooms.getRoomState().turnsUsed=1;
  rooms.setRoom('old-trip',['휴게소에서 친구들이 간식을 고르고 있다.'], '제주도 수학여행');
  assert.equal(rooms.getSnapshot().room.story,'open');
  assert.equal(rooms.getSnapshot().quest.sceneScore,'voyage');
  assert.equal(rooms.getSnapshot().quest.genre,'설레는 여행');
  assert.equal(rooms.getSnapshot().turnsLeft,null);
  for(const [name,line,target,reply] of samples){
    rooms.setRoom(name,[line]);
    const initial=rooms.getSnapshot();
    assert.equal(initial.room.target,target,name);
    assert.equal(initial.room.turnsUsed,0,name);
    assert.equal(new Set(initial.goals.map(g=>g.kind)).size,3,name);
    if(name==='로판')assert.ok(!initial.goals.some(g=>g.id==='ready'));
    if(name==='이동')assert.ok(!initial.goals.some(g=>['inside','park'].includes(g.id)));
    await rooms.processTurn({userText:initial.quest.hints[0],aiText:reply});
    const next=rooms.getSnapshot();
    assert.equal(next.room.completed,1,name);
    assert.notEqual(next.room.target,target,name);
  }
  rooms.setRoom('move',['공원 벤치에서 새 소식을 기다렸다.']);
  rooms.switchGoal('park');
  await rooms.processTurn({userText:'가자',aiText:'근처 카페에 들어섰다. 바닥의 단서를 발견했다.'});
  assert.equal(rooms.getSnapshot().room.target,'lead');
  assert.ok(!rooms.getSnapshot().goals.some(g=>g.id==='park'));
  console.log(samples.length+' scene pairs and location change OK');
  await require('./check-groups.cjs')(ZetaQuest);
  await require('./scene-variants.cjs')(ZetaQuest);
  const examples = {family:'아들 둘, 남편 하나',work:'회사 팀장',obsession:'내 허락 없이는 안 돼',repair:'다시 만난 날의 오해',mystery:'탐정과 단서',ropan:'북부 대공',adventure:'마왕성의 지배자들',rival:'야구 라이벌',tsundere:'철벽 선배',romance:'첫사랑',friends:'수학여행',comfort:'지쳤어',conversation:'안녕하세요'};
  const scene = new QuestEngine();
  await scene.init();
  assert.equal(scene.getAllQuests().length,13);
  for(const q of scene.getAllQuests()){
    assert.equal(parser.recommendQuestId([],examples[q.id]),q.id);
    scene.setRoom('test-'+q.id,[],examples[q.id]);
    assert.equal(scene.getSnapshot().quest.id,q.id);
    for(let n=0;n<q.maxTurns && scene.getSnapshot().room.status==='active';n++) await scene.runDemoTurn();
    assert.equal(scene.getSnapshot().room.status,'cleared',q.id);
  }
  const prior = global.localStorage;
  let saved = JSON.stringify({settings:{bgmEnabled:false,bgmPreferenceSet:true,sfxEnabled:false}});
  global.localStorage={getItem:()=>saved,setItem:(_,raw)=>{saved=raw}};
  try {
    const session=new QuestEngine();
    await session.init();
    assert.equal(session.getSnapshot().settings.bgmEnabled,true);
    assert.equal(session.getSnapshot().settings.sfxEnabled,false);
    session.updateSettings({bgmEnabled:false});
    session.selectQuest('family');
    assert.equal(session.getSnapshot().settings.bgmEnabled,false);
    const next = new QuestEngine();
    await next.init();
    assert.equal(next.getSnapshot().settings.bgmEnabled,true);
  } finally {global.localStorage=prior;}
  require('../src/sound-stage');
  const sound=Object.create(ZetaQuest.SoundStage.prototype);
  for(const [id,line] of Object.entries({voyage:'공항에서 탑승권을 챙겼다.',nova:'우주선이 궤도에 들어왔다.',stage:'내일 오디션이야.',nocturne:'폐교에서 발소리가 들려.'})){
    rooms.setRoom('stage-'+id,[line],'헌터 길드');
    const shot=rooms.getSnapshot();
    assert.equal(shot.ornament.id,id);
    assert.equal(shot.turnsLeft,null);
    sound.setScene(shot);
    assert.equal(sound.score,id);
    for(const ext of ['.mp3','.webp','.mp4','-fail.mp4'])assert.ok(fs.statSync('assets/'+id+ext).size>10000);
    for(const music of ['tense','release','warm']){
      assert.ok(rooms.applySuggestion({id:shot.room.target,hint:'무슨 일이야?',music}));
      sound.setScene(rooms.getSnapshot());
      assert.equal(sound.score,id);
      if(music==='tense')assert.ok(sound.intensity>=.72);
      if(music==='release')assert.equal(sound.intensity+sound.warmth,0);
      if(music==='warm')assert.ok(sound.warmth>=.64);
    }
    await rooms.processTurn({userText:'그래?',aiText:'잠시 창밖을 본다.'});
    assert.equal(rooms.getSnapshot().room.musicCue,null);
    rooms.setDesign('compass');
    sound.setScene(rooms.getSnapshot());
    assert.equal(sound.score,'compass');
    assert.equal(rooms.getSnapshot().ornament.id,'compass');
  }
  assert.equal(scene.getQuestById('conversation').maxTurns,4);
  assert.equal(scene.getQuestById('repair').maxTurns,8);
  assert.equal(scene.getQuestById('ropan').maxTurns,8);
  console.log('Four settings, cue expiry, manual overrides and challenge limits OK');
  rooms.setRoom('rotation',['공항에서 누구 옆에 앉을까?']);
  const models=[];
  for(let i=0;i<4;i++){
    const a=rooms.getSnapshot();
    models.push(a.ornament.id);
    assert.equal(a.ornament.id,rooms.getSnapshot().ornament.id);
    rooms.reroll();
  }
  assert.equal(new Set(models).size,4);
  const beforeTurn=rooms.getSnapshot();
  await rooms.processTurn({aiText:'그러자.',ai:{verdict:'hit',id:'board',memory:'새 사실',music:'keep'}});
  const afterTurn=rooms.getSnapshot();
  assert.equal(rooms.data.shelves.rotation[0].ornament.id,beforeTurn.ornament.id);
  assert.notEqual(afterTurn.ornament.id,beforeTurn.ornament.id);
  await rooms.processTurn({aiText:'절대 안 돼.',ai:{verdict:'fail',id:afterTurn.room.target}});
  assert.notEqual(rooms.getSnapshot().room.target,afterTurn.room.target);
  assert.equal(rooms.data.shelves.rotation.length,1);
  const scores=new Set();
  for(const quest of scene.getAllQuests()){
    sound.setScene({quest,room:{questId:quest.id,affection:50,tension:20,status:'active'}});
    scores.add(sound.score);
    assert.ok(fs.statSync('assets/'+sound.score+'.mp3').size>100000);
  }
  const observe=parser.observeReply;
  const mixReplies = (...texts)=>{
    const observations=texts.map(observe);
    sound.setScene({quest:scene.getQuestById('mystery'),room:{...parser.estimate(observations),observations,status:'active'}});
    return [sound.warmth,sound.intensity];
  };
  const sweet='*귀끝이 붉어진다.* 널 좋아해.', plain='창밖에 비가 오네.';
  const [warm,pressure]=mixReplies(sweet);
  const [fading,rest]=mixReplies(sweet,plain);
  assert.ok(warm>fading && fading>0 && pressure>rest);
  assert.deepEqual(mixReplies(sweet,plain,plain),[0,0]);
  const tense='*문을 가로막고 노려본다.* 싫어. 그만해.', calm='*경계를 풀고 안도한다.*';
  assert.equal(mixReplies(tense)[1],1);
  assert.ok(mixReplies(tense,calm)[1]<.4);
  assert.deepEqual(mixReplies(tense,calm,'이제 괜찮아.'),[0,0]);
  assert.deepEqual(mixReplies(sweet,plain,plain,tense,calm,'이제 괜찮아.'),[0,0]);
  assert.equal(scores.size,13);
  for(const q of scene.getAllQuests()){
    scene.selectQuest(q.id);
    for(let i=0;i<q.maxTurns;i++) await scene.processTurn({aiText:'창밖에는 비가 온다.'});
    const before=scene.getSnapshot();
    assert.equal(before.room.status,'failed',q.id);
    assert.equal(before.nextQuest.maxTurns,3);
    scene.startNextQuest();
    const bridge=scene.getSnapshot();
    assert.deepEqual(bridge.room.observations,before.room.observations);
    assert.equal(bridge.turnsLeft,3);
    assert.notEqual(bridge.ornament.id,before.ornament.id);
    await scene.runDemoTurn();
    assert.equal(scene.getSnapshot().room.status,'cleared',q.id);
  }
  const data=fs.readFileSync('src/orchestra-data.js','utf8').split('window.ZetaQuest.orchestra=')[1];
  const bank=JSON.parse(data.trim().slice(0,-1));
  const scenes=JSON.parse(fs.readFileSync('src/sound-stage.js','utf8').match(/const sceneScores = (.*);/)[1]);
  for(const id of Object.keys(ZetaQuest.themes.meta)){
    scene.setDesign(id);
    const shot=scene.getSnapshot();
    sound.setScene(shot);
    assert.equal(sound.score,id);
    assert.ok(fs.existsSync('assets/'+shot.ornament.id+'.webp'));
    assert.ok(fs.statSync('assets/'+id+'.mp3').size>100000);
    assert.equal((bank.scores[id]||scenes[id]).length,48);
  }
  scene.setDesign('auto');
  const inline=fs.readFileSync('demo/sandbox.endings.js','utf8');
  const demoCues=JSON.parse(inline.slice(inline.indexOf('{'),inline.lastIndexOf('}')+1));
  const pairs=new Set();
  for(const id of Object.keys(ZetaQuest.themes.meta)){
    const [,success,failure]=ZetaQuest.endingPair(id);
    assert.notEqual(success,failure);
    for(const cue of [success,failure]){
      if(!pairs.has(cue))assert.ok(fs.readFileSync('assets/end-'+cue+'.mp3').equals(Buffer.from(demoCues['end-'+cue],'base64')),cue);
      pairs.add(cue);
      assert.ok(fs.statSync('assets/end-'+cue+'.mp3').size>100000);
    }
  }
  assert.equal(pairs.size,36);
  for(const id of Object.keys(ZetaQuest.themes.meta)){
    assert.deepEqual(ZetaQuest.endingPair(id,{musicCue:'tense'}).slice(1),[id+'-win',id+'-loss']);
  }
  assert.equal(sound.scoreFor({quest:{id:'tsundere',theme:'tsundere'},design:'auto'}),'tsundere');
  assert.equal(sound.scoreFor({quest:{id:'conversation',theme:'custom',sceneScore:'voyage'},design:'auto'}),'voyage');
  assert.equal(sound.scoreFor({quest:{id:'tsundere',theme:'tsundere'},design:'nocturne'}),'nocturne');

  scene.setRoom('late');
  assert.equal(scene.getSnapshot().quest.id,'conversation');
  scene.refreshContext(['*귀끝이 붉어진다.* 널 좋아해.'],'북부 대공');
  assert.equal(scene.getSnapshot().quest.id,'ropan');
  assert.ok(scene.getSnapshot().room.flutter>35);
  scene.setDesign('custom');
  assert.equal(scene.getSnapshot().quest.theme,'custom');
  assert.equal(scene.getSnapshot().quest.baseTheme,'ropan');
  scene.selectQuest('family');
  scene.refreshContext(['마왕이 나타났다.']);
  assert.equal(scene.getSnapshot().quest.id,'family');
  scene.setRoom('elsewhere');
  assert.equal(scene.getSnapshot().design,'auto');
  scene.setRoom('late');
  assert.equal(scene.getSnapshot().design,'custom');
  scene.setDesign('auto');
  assert.equal(scene.getSnapshot().quest.theme,'lantern');
  assert.equal(parser.recommendQuestId(['딸기를 좋아해.']),'conversation');
  assert.equal(parser.observeReply('딸기를 좋아해.').flutter,0);
  assert.ok(parser.observeReply('널 좋아하지 않아.').affection<0);
  assert.deepEqual(parser.estimate([]).known,{});
  const ornaments = new Set();
  for (const q of scene.getAllQuests()) {
    scene.selectQuest(q.id);
    const {id} = scene.getSnapshot().ornament;
    ornaments.add(id);
    for(const suffix of ['.webp','.mp4','-fail.mp4']){
      assert.ok(fs.statSync('assets/'+id+suffix).size>1024);
    }
  }
  assert.equal(ornaments.size,13);
  for(const id of ['tsundere','obsession','moon','butterfly']){
    scene.setOrnament('model',id);
    assert.equal(scene.getSnapshot().ornament.id,id);
    for(const suffix of ['.webp','.mp4','-fail.mp4'])assert.ok(fs.statSync('assets/'+id+suffix).size>1024);
  }
  scene.setOrnament('model','auto');
  scene.selectQuest('friends');
  scene.setOrnament('model','ring');
  scene.setOrnament('finish','frost');
  scene.setOrnament('finish','invalid');
  assert.deepEqual(scene.getSnapshot().ornament.palette,[0xc2e8ff,0x398aff]);
  assert.equal(scene.getSnapshot().quest.theme,'custom');
  scene.setRoom('ornament-other');
  assert.equal(scene.getSnapshot().ornament.model,'auto');
  scene.setRoom('late');
  assert.equal(scene.getSnapshot().ornament.id,'ring');
  scene.setOrnament('model','auto');
  scene.setOrnament('finish','auto');
  assert.equal(scene.getSnapshot().ornament.id,'star');
  require('../src/hud-ui');
  const hud = Object.create(ZetaQuest.HudUI.prototype);
  hud.themeRoot = {setAttribute(){}};
  hud.toastWrapEl = {replaceChildren(){}};
  hud._updateGlow = hud._renderAnchor = () => {};
  hud.render(scene.getSnapshot(),'init');
  assert.equal(hud.isOpen,true);
  hud.isOpen=false;
  for (const event of ['context_changed','turn_processed','quest_failed']) {
    hud.render(scene.getSnapshot(),event);
    assert.equal(hud.isOpen,false);
  }
  hud.view='settings';
  hud.render({...scene.getSnapshot(),roomId:'another-room'},'room_changed');
  assert.equal(hud.isOpen,true);
  assert.equal(hud.view,'main');
  hud.snapshot=scene.getSnapshot();
  global.window={chrome:null};
  try {
    assert.equal((hud._renderSettingsView().match(/data-design=/g)||[]).length,1+Object.keys(ZetaQuest.themes.meta).length);
    assert.equal((hud._renderMainView().match(/class="sound-switch"/g)||[]).length,2);
  } finally {delete global.window;}

  for (const quest of QUEST_PRESETS) {
    const engine = new QuestEngine();
    await engine.init();
    engine.selectQuest(quest.id);
    assert.equal(engine.getSnapshot().settings.bgmEnabled,true);
    for (let i = 0; i < 3; i++) {
      for (let turn = 0; turn < 5 && engine.getSnapshot().room.status === 'active'; turn++) {
        await engine.runDemoTurn();
      }
      const {room, nextQuest} = engine.getSnapshot();
      assert.equal(room.status, 'cleared',room.questId);
      assert.equal(Boolean(nextQuest), i < 2);
      engine.startNextQuest();
      const after = engine.getSnapshot().room;
      assert.equal(after.affection,room.affection);
      assert.equal(after.tension,room.tension);
      assert.equal(after.questId,nextQuest?.id ?? room.questId);
    }
    engine.selectQuest(quest.id);
    for (let i=0;i<quest.maxTurns;i++) await engine.processTurn({aiText:'창밖에는 비가 오고 있다.'});
    assert.equal(engine.getSnapshot().room.status,'failed');
    engine.extendQuest();
    assert.equal(engine.getSnapshot().turnsLeft,2);
  }
  const judge = new ZetaQuest.LocalRuleJudge();
  for(const [id,aiText,expected] of [
    ['tsundere','좋아해.',true],
    ['tsundere','싫어.',false],
    ['tsundere','널 좋아하지 않아.',false],
    ['tsundere','*시선을 피하며 물러선다.* 그만해. 싫어.',false],
    ['ropan','*검을 거두지 않는다.* 너를 믿어 줄 수 없다.',false],
    ['ropan','*시종이 검을 거둔다.* 영애님을 믿어요.',false],
    ['ropan','*검을 거둔다.* 너를 믿어.',true]
  ]) {
    const result=await judge.evaluate({quest:QUEST_PRESETS.find(q=>q.id===id),userText:'사랑해',aiText,currentProgress:72});
    assert.equal(result.cleared,expected,aiText);
    if (!expected) assert.ok(result.metricDelta<=0,aiText);
  }
  const trial=new QuestEngine();
  await trial.init();
  trial.selectQuest('obsession');
  await trial.processTurn({aiText:'*손목을 세게 잡고 가로막는다.*',userText:'손을 놓고 얘기하자.'});
  assert.equal(trial.getSnapshot().room.progress,0);
  assert.match(trial.getSnapshot().activeHint,/손을 놓아/);
  await trial.processTurn({aiText:'*손목을 놓는다.*'});
  assert.equal(trial.getSnapshot().room.progress,50);
  await trial.processTurn({aiText:'*손목을 놓는다.*'});
  assert.equal(trial.getSnapshot().room.progress,50);
  await trial.processTurn({aiText:'우리 잠깐 얘기하자.'});
  assert.equal(trial.getSnapshot().room.status,'cleared');
  for (const script of require('../manifest.json').content_scripts[0].js) {
    assert.ok(fs.existsSync(script),script);
  }
  for (const file of fs.readdirSync('assets').filter(name=>name.endsWith('.mp4'))) {
    const script = fs.readFileSync('demo/clips/'+file+'.js','utf8');
    const data = script.match(/clip='([A-Za-z0-9+/=]+)'/);
    assert.ok(data && Buffer.from(data[1],'base64').equals(fs.readFileSync('assets/'+file)),file);
  }
  console.log('Quest chains, failures, extensions and video files OK');
}
check().catch(e=>{console.error(e);process.exitCode=1});
