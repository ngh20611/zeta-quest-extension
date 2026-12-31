// Run from project root with Chrome and playwright-core available. All requests are intercepted locally.
const path=require('path'),assert=require('assert/strict'),fs=require('fs');
const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:1400,height:850}});p.setDefaultTimeout(5000);
p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/*',r=>{
const file=path.resolve('.'+new URL(r.request().url()).pathname);
if(file.startsWith(process.cwd()+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});
return r.fulfill({contentType:'text/html; charset=utf-8',body:`<main style="width:600px;margin:auto"><div id="log"><div>공원 벤치에서 어깨를 붙잡았다. 선배에게 연락이 왔어. 우리 그냥 넘어가는 거지?</div></div><textarea></textarea></main>`})});
await p.goto('https://zeta-ai.io/ko/rooms/test');
await p.evaluate(()=>{window.chrome.runtime={id:'mock',getURL:path=>'/'+path,sendMessage:async m=>m.memory!==undefined?{error:'offline'}:{id:'seating',anchor:'자리',verdict:'next',input:443,output:57,thinking:0}}});
for(const f of require('../manifest.json').content_scripts[0].js)await p.addScriptTag({path:f});
await p.waitForFunction(()=>window.ZetaQuest?.runtime);
const read=()=>p.evaluate(()=>{const {room,quest,turnsLeft}=ZetaQuest.runtime.engine.getSnapshot();return [room.turnsUsed,room.story,room.decision,turnsLeft,quest.title]});
console.log(await read());
assert.equal((await read())[1],'answer');
await p.evaluate(()=>{document.querySelector('textarea').onkeydown=e=>{
if(e.key!=='Enter')return;
const done=e.target.value==='손 놓아줘';let node=document.createElement('div');node.textContent=e.target.value;e.target.value='';document.querySelector('#log').append(node);
const append=txt=>{let part=document.createElement('p');part.textContent=txt;document.querySelector('#log').append(part);return part};
setTimeout(()=>append('잠깐 침묵이 흘렀다.'),100);
setTimeout(()=>{let n=append('왜');setTimeout(()=>n.textContent=done?'상대가 어깨에서 손을 뗐다.':'왜 그래?',300)},360);
}});
const send=async(text,n)=>{await p.locator('textarea').fill(text);await p.locator('textarea').press('Enter');
await p.waitForFunction(n=>ZetaQuest.runtime.engine.getSnapshot().room.turnsUsed===n,n,{timeout:5500});console.log(await read())};
await p.waitForTimeout(800);
await p.screenshot({clip:{x:1040,y:0,width:360,height:540},path:'docs/screens/scene-choice.png'});
await p.evaluate(()=>ZetaQuest.runtime.engine.switchGoal('release'));
assert.match((await read())[4],/손을 놓/);
await send('응',1);
await send('응',2);
await send('손 놓아줘',3);
assert.equal(await p.evaluate(()=>ZetaQuest.runtime.engine.getSnapshot().room.completed),1);
await p.waitForFunction(()=>!!ZetaQuest.runtime.studio.afterClose);
await p.evaluate(()=>ZetaQuest.runtime.studio.modalMount.querySelector('[data-studio=close]').click());
assert.equal((await read())[0],3);
await p.waitForTimeout(550);
await p.screenshot({clip:{x:1040,y:0,width:360,height:510},path:'docs/screens/scene-hit.png'});
await p.locator('[data-action=shelf]').click();
await p.waitForSelector('#zq-gallery canvas');
await p.waitForTimeout(400);
await p.screenshot({clip:{x:230,y:100,width:940,height:650},path:'docs/screens/trophy-room.png'});
await p.locator('#zq-gallery article button').click();
await p.waitForFunction(()=>!!ZetaQuest.runtime.studio.afterClose);
await p.evaluate(()=>ZetaQuest.runtime.studio.close());
await p.locator('#zq-gallery header button').click();
await p.evaluate(()=>ZetaQuest.runtime.engine.selectQuest('friends'));
await send('뭘 할까?',1);assert.equal((await read())[3],5);
await p.waitForTimeout(1300);assert.equal((await read())[0],1);
await p.evaluate(()=>{
  history.pushState({},'', '/ko/plots/winter/profile');
  document.querySelector('main').innerHTML='<h1>겨울 이야기</h1><p>첫사랑</p><p>추천 대화 프로필</p><p>댓글 12</p><h2>소개</h2><p>크리스마스는 생일이기도 하다. 올해도 일을 한다.</p><h2>캐릭터</h2><p>어명</p>';
});
const checkTarget=async (id,fromIntro)=>p.waitForFunction(([id,intro])=>{
  const s=ZetaQuest.runtime.engine.getSnapshot();
  return !s.waiting && s.room.target===id && s.room.fromIntro===intro && s.room.turnsUsed===0;
},[id,fromIntro]);
await checkTarget('occasion',true);
await p.locator('#zq-gallery header button').click();
await p.waitForTimeout(500);
await p.screenshot({clip:{x:1040,y:0,width:360,height:460},path:'docs/screens/scene-intro.png'});
await p.evaluate(()=>{
  history.pushState({},'', '/ko/rooms/winter');
  document.querySelector('main').innerHTML='<div id="log"></div><textarea></textarea>';
});
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getSnapshot().roomId.endsWith('rooms_winter'));
await checkTarget('occasion',true);
await p.evaluate(()=>document.querySelector('#log').innerHTML='<div><em>크리스마스. 나는 이 날이 제일 싫다.</em></div>');
await checkTarget('aversion',false);
console.log('profile to first scene',await read());
await p.waitForTimeout(500);
await p.screenshot({clip:{x:1040,y:0,width:360,height:460},path:'docs/screens/scene-first.png'});
await p.evaluate(()=>{
 history.pushState({},'', '/ko/plots/guild/profile');
 document.querySelector('main').innerHTML='<h1>강한 길드</h1><p>추천 대화 프로필</p><h2>소개</h2><h3>세계관</h3><p>몬스터와 싸우는 헌터가 등장한다.</p><button>대화 시작하기</button>';
});
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getSnapshot().room.worldGenre==='헌터 · 판타지');
await p.waitForTimeout(400);
await p.screenshot({clip:{x:1040,y:0,width:360,height:310},path:'docs/screens/guild-world.png'});
await p.evaluate(()=>{
 history.pushState({},'', '/ko/rooms/guild');
 document.querySelector('main').innerHTML='<div id="log"><p>금빛 갑옷을 입은 남자가 나섰다.</p><p>이번 길드는 이 몸이 맡는다.</p><i>나머지는 말없이 자료를 넘겼다.</i></div><textarea></textarea>';
});
await checkTarget('command',false);
await p.waitForTimeout(500);
await p.screenshot({clip:{x:1040,y:0,width:360,height:520},path:'docs/screens/guild-quest.png'});
await p.evaluate(()=>ZetaQuest.runtime.engine.processTurn({userText:'어떻게 이끌 건데?',aiText:'지휘권을 포기하겠다.'}));
await p.waitForFunction(()=>!!ZetaQuest.runtime.studio.afterClose);
assert.equal(await p.evaluate(()=>ZetaQuest.runtime.sound.ending?.name),'end-adventure-loss');
await p.keyboard.press('Escape');
assert.notEqual((await read())[4],'길드 지휘를 맡을 근거 듣기');
assert.equal((await read())[0],1);
const old=(await read())[4];
await p.locator('[data-action=reroll]').click();
assert.notEqual((await read())[4],old);
console.log('guild close + alternative OK');
for(const [id,line,target] of [
  ['airport','공항 게이트 앞. 손잡아줘. 무서워. 나랑 같이 앉자! 자리 어떻게 앉을 건지가 문제네.','seating'],
  ['medical','간호사가 응급실 침대를 정리한다.','care'],
  ['stage','막 리허설이 시작됐다.','cue'],
  ['survival','좀비가 온다. 뛰어!','route'],
  ['magic','공중에 마법진이 나타났다.','spell'],
  ['cook','셰프가 메뉴판을 살폈다.','menu'],
  ['ship','함선이 크게 흔들렸다.','fault'],
  ['king','대신이 어명을 기다리고 있다.','order'],
  ['ghost','멀리서 비명 소리가 들렸다.','source'],
  ['school','동아리 선배에게 연락이 왔다. 내일 수업 끝나면 시간 돼?','plan'],
  ['sport','축구부 선배가 팔짱을 끼고 승부를 걸었다.','rule'],
  ['detective','탐정이 단서를 발견했다.','lead'],
  ['home','사과를 깎으며 한 조각 건넨다.','choice']
]){
  await p.evaluate(([id,line])=>{
    history.pushState({},'', '/ko/rooms/'+id);
    document.querySelector('#log').textContent=line;
  },[id,line]);
  await p.waitForFunction(([id,target])=>{
    const s=ZetaQuest.runtime.engine.getSnapshot();
    return s.roomId.endsWith(id) && s.room.target===target && s.room.turnsUsed===0;
  },[id,target]);
  console.log(id,await read());
  if(['ship','ghost','king','airport'].includes(id)){
    await p.waitForTimeout(550);
    await p.screenshot({clip:{x:1040,y:0,width:360,height:460},path:'docs/screens/scene-'+id+'.png'});
  }
}
await p.locator('[data-action=view-settings]').click();
await p.locator('[data-track=cleared]').click();
await p.waitForFunction(()=>ZetaQuest.runtime.sound.ending?.source);
await p.locator('[data-track=stop]').click();
console.log('settings and music preview OK');
await p.evaluate(()=>{
  if(ZetaQuest.runtime.engine.getSnapshot().settings.autoAI)throw Error('Expected opt-in');
  ZetaQuest.runtime.engine.updateSettings({autoAI:true});
  window.calls=[];
  chrome.runtime.sendMessage=async m=>{
    window.calls.push(m);
    return {id:m.current?'board':'seating',anchor:m.current?'왜 그래':'공항',music:'keep',memory:'좌석 결정',verdict:m.current?'hit':'next',input:820,output:75,thinking:0};
  };
  history.pushState({},'', '/ko/rooms/auto-check');
  document.querySelector('main').innerHTML='<div id="log"><div>공항에 왔다. 일행이 기다리고 있다.</div></div><textarea></textarea>';
});
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getRoomState().aiChosen && window.calls.length===1);
await p.evaluate(()=>ZetaQuest.runtime.adapter.onAiTurn({userText:'어디?',aiText:'왜 그래?'}));
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getRoomState().completed===1);
assert.deepEqual(await p.evaluate(()=>[window.calls.length,window.calls[1].memory,ZetaQuest.runtime.engine.getRoomState().target]),[2,'좌석 결정','board']);
console.log('automatic opening, compact memory and one call per turn OK');
await p.evaluate(()=>{
  history.pushState({},'', '/ko/rooms/opening-wait');
  document.querySelector('main').innerHTML='<div id="log"></div><textarea></textarea>';
});
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getSnapshot().waiting && !ZetaQuest.runtime.ui.isOpen);
await p.evaluate(()=>{
  document.querySelector('#log').innerHTML='<div data-item-index="0">카이젤: 자, 이제 우리 다섯이서 마왕 토벌을 시작해보자고!</div><div data-item-index="1">동료들을 태운 마차는 멀어져 갔고 산길에 짐만 남겨졌다.</div>';
});
await p.waitForFunction(()=>!ZetaQuest.runtime.engine.getSnapshot().waiting && ZetaQuest.runtime.ui.isOpen);
console.log('collapsed waiting pill + immediate opening scene OK');
await p.goto('http://localhost/demo/sandbox.html');await p.waitForFunction(()=>window.ZetaQuest?.runtime);
await p.evaluate(()=>{ZetaQuest.runtime.engine.selectQuest('friends');});
await p.locator('#user-input').fill('안녕');await p.locator('#user-input').press('Enter');
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getSnapshot().room.turnsUsed===1);
console.log('sandbox',await read());
await p.evaluate(()=>ZetaQuest.runtime.engine.selectQuest('tsundere'));
await p.waitForTimeout(1500);
await p.screenshot({clip:{x:1040,y:0,width:360,height:540},path:'docs/screens/locket-panel.png'});
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})