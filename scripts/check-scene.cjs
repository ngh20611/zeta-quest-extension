// Run from project root with Chrome and playwright-core available. All requests are intercepted locally.
const path=require('path'),assert=require('assert/strict'),fs=require('fs');
const {chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const diagnostic=process.env.ZETA_SCENE_DIAGNOSTICS;
const focus=process.argv.includes('--focus-transitions');
let p;
let step='initial scene';
try{
p=await b.newPage({viewport:{width:1400,height:850}});p.setDefaultTimeout(5000);
if(diagnostic){
  fs.mkdirSync(diagnostic,{recursive:true});
  await p.context().tracing.start({screenshots:true,snapshots:true});
}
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
await p.locator('[data-action=quest-records]').click();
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
step='reroll after guild ending';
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
  step='room transition to '+id+' (expected '+target+' at turn 0)';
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
if(focus)return;
step='settings and remaining scene checks';
await p.locator('.current').screenshot({path:'dist/local.png',animations:'disabled'});
await p.locator('[data-action=view-settings]').click();
const prefs=p.locator('.preferences');
assert.equal(await prefs.getByRole('switch').count(),4);
assert.equal(await prefs.locator('details[open]').count(),0);
assert.ok(await prefs.locator('.pref-note').isVisible());
await p.setViewportSize({width:360,height:740});
assert.ok(await prefs.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1));
await p.mouse.move(0,0);
await prefs.screenshot({path:'dist/settings.png',animations:'disabled'});
const sfx=prefs.locator('[data-action=toggle-sfx]');
const oldSfx=await sfx.getAttribute('aria-checked');
await sfx.click();
assert.notEqual(await sfx.getAttribute('aria-checked'),oldSfx);
await sfx.click();
await prefs.locator('#pref-theme summary').click();

await prefs.locator('[data-design=auto]').click();
assert.ok(await prefs.locator('#pref-theme[open]').isVisible());
await prefs.locator('#pref-item summary').click();
await prefs.locator('[data-ornament]').selectOption('moon');
assert.equal(await prefs.locator('[data-ornament]').inputValue(),'moon');
assert.equal(await prefs.locator('details[open]').count(),1);
await prefs.locator('[data-ornament]').selectOption('auto');
await p.setViewportSize({width:1400,height:850});
await prefs.locator('#pref-more summary').click();
await p.locator('[data-track=cleared]').click();
await p.waitForFunction(()=>ZetaQuest.runtime.sound.ending?.source);
await p.locator('[data-track=stop]').click();
console.log('settings and music preview OK');
await p.evaluate(()=>{
  if(!ZetaQuest.runtime.engine.getSnapshot().settings.autoAI)throw Error('Expected default on');
  ZetaQuest.runtime.engine.updateSettings({autoAI:true});
  window.calls=[];
  chrome.runtime.sendMessage=async m=>{
    window.calls.push(m);
    return {id:m.current?'board':'seating',theme:'voyage',anchor:m.current?'왜 그래':'공항',music:'keep',memory:'좌석 결정',verdict:m.current?'hit':'next',input:820,output:75,thinking:0};
  };
  history.pushState({},'', '/ko/rooms/auto-check');
  document.querySelector('main').innerHTML='<div id="log"><div>공항에 왔다. 일행이 기다리고 있다.</div></div><textarea></textarea>';
});
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getRoomState().aiChosen && window.calls.length===1);
await p.evaluate(()=>ZetaQuest.runtime.adapter.onAiTurn({userText:'어디?',aiText:'왜 그래?'}));
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getRoomState().completed===1);
assert.deepEqual(await p.evaluate(()=>[window.calls.length,window.calls[1].memory,ZetaQuest.runtime.engine.getRoomState().target]),[2,'좌석 결정','board']);
assert.deepEqual(await p.evaluate(()=>[calls[0].themeConfirmed,calls[1].sceneTheme,calls[1].themeConfirmed]),[false,'voyage',true]);
console.log('automatic opening, confirmed theme, compact memory and one call per turn OK');
await p.evaluate(()=>{
  const {engine}=ZetaQuest.runtime;
  engine.applySuggestion({title:'여행 가방 찾기',hint:'분실물 센터에 물어볼까?',criteria:['내 가방을 되찾는다','소지 확인']});
  chrome.runtime.sendMessage=async()=>({title:'막차 시간 확인하기',hint:'전광판을 살펴볼까?',criteria:['남은 시간을 확인한다','시간표 확인'],anchor:'기차역',verdict:'shift',focus:'moved',result:'open',reason:'일행이 기차역으로 향했어요.',input:75,output:50});
  ZetaQuest.runtime.adapter.onUserTurn('일단 출발하자');
  ZetaQuest.runtime.adapter.onAiTurn({userText:'일단 출발하자',aiText:'일행은 기차역으로 향했다.'});
});
await p.waitForFunction(()=>ZetaQuest.runtime.engine.getRoomState().goalUpdate?.label==='장면 전환');
await p.waitForTimeout(1250);
assert.equal(await p.locator('.current .scene h2').innerText(),'막차 시간 확인하기');
assert.equal(await p.locator('.current .feedback').isVisible(),false);
assert.equal(await p.locator('.current .quest-meter').getAttribute('aria-valuenow'),'0');
await p.locator('[data-action=quest-records]').click();
assert.match(await p.locator('.current .feedback h3').innerText(),/장면 전환.*여행 가방 찾기/);
assert.equal(await p.locator('.current .vitals').isVisible(),true);
assert.equal(await p.evaluate(()=>ZetaQuest.runtime.engine.getRoomState().completed),1);
console.log('Unfinished goal transitions without an extra completion OK');
await p.evaluate(()=>ZetaQuest.runtime.adapter.onUserTurn('막차 몇 시야?'));
assert.match(await p.locator('.current .goal-progress').innerText(),/이야기가 이어지는 중/);
await p.evaluate(()=>{
  chrome.runtime.sendMessage=async()=>({title:'승강장 찾아가기',hint:'안내판을 보자',criteria:['승강장에 도착한다','위치 확인'],anchor:'열 시',verdict:'hit',result:'solved',reason:'막차 시간을 확인했어요.',input:50,output:50});
  return ZetaQuest.runtime.adapter.onAiTurn({userText:'막차 몇 시야?',aiText:'막차는 열 시야.'});
});
assert.equal(await p.locator('.current.won h2').innerText(),'막차 시간 확인하기');
await p.locator('.current.won').screenshot({path:'dist/achievement.png',animations:'disabled'});
assert.equal(await p.locator('.current .quest-tools').isVisible(),false);
await p.locator('.win-banner').waitFor({state:'detached'});
assert.equal(await p.locator('.current .scene h2').innerText(),'승강장 찾아가기');
await p.locator('[data-action=quest-records]').click();
assert.match(await p.locator('.current .win-label').innerText(),/달성 · 막차 시간 확인하기/);
console.log('Pending, achievement and next quest sequence OK');
await p.evaluate(async()=>{
  const {engine,adapter}=ZetaQuest.runtime;
  chrome.runtime.sendMessage=async()=>({verdict:'shift',result:'open',focus:'moved',anchor:'못 들은 척',fallbackReason:'no_candidate',input:40,output:20});
  adapter.onUserTurn('다 같이 가자');
  await adapter.onAiTurn({userText:'다 같이 가자',aiText:'한 사람이 뒤에서 중얼거렸지만 일행은 못 들은 척했다.'});
});
assert.match(await p.locator('.current .challenge-line').innerText(),/도전.*관계/s);
assert.equal(await p.locator('#quest-clues p').first().isVisible(),false);
await p.locator('[data-action=quest-clues]').click();
assert.equal(await p.locator('#quest-clues p').first().isVisible(),true);
await p.evaluate(async()=>{
  const {adapter}=ZetaQuest.runtime;
  chrome.runtime.sendMessage=async()=>({verdict:'stay',result:'open',anchor:'주변',progress:0,input:40,output:20});
  for(let i=0;i<2;i++){
    adapter.onUserTurn('잠깐');
    await adapter.onAiTurn({userText:'잠깐',aiText:'주변을 둘러봤다.'});
  }
});
await p.locator('[data-action=quest-clues]').click();
assert.equal(await p.locator('.current .clues .clues summary').innerText(),'추가 단서 보기');
console.log('Contextual fallback and gradual clue reveal OK');
await p.evaluate(async()=>{
  const {adapter}=ZetaQuest.runtime;
  chrome.runtime.sendMessage=async()=>({verdict:'stay',result:'progress',anchor:'고개',reason:'말을 건네자 친구가 고개를 들었어요.',stats:[{label:'조율도',value:50},{label:'친밀도',value:40}],progress:75,input:40,output:20});
  adapter.onUserTurn('같이 이야기할까?');
  await adapter.onAiTurn({userText:'같이 이야기할까?',aiText:'친구가 고개를 들었다.'});
});
assert.equal(await p.locator('.current .quest-meter').getAttribute('aria-valuenow'),'75');
assert.equal(await p.locator('.current .segments i').evaluate(el=>el.style.width),'75%');
assert.equal(await p.locator('.current .segments i').evaluate(el=>getComputedStyle(el).animationName),'quest-breathe');
await p.emulateMedia({reducedMotion:'reduce'});
assert.equal(await p.locator('.current .segments i').evaluate(el=>getComputedStyle(el).animationName),'none');
assert.equal(await p.locator('.current .quest-meter').getAttribute('aria-valuenow'),'75');
await p.emulateMedia({reducedMotion:'no-preference'});
assert.equal(await p.locator('.current .feedback').isVisible(),false);
await p.waitForTimeout(500);
assert.match(await p.locator('.turn-note').innerText(),/조율도.*50/s);
await p.locator('.current').screenshot({path:'dist/quest-focus.png',animations:'disabled'});
const capture=async(name,selector='.card')=>{
  await p.mouse.move(0,0);
  await p.locator(selector).first().screenshot({path:'dist/'+name+'.png',animations:'disabled'});
};
assert.ok(await p.locator('.current .turn-note .vitals').isVisible());
await p.locator('[data-action=quest-clues]').click();
await capture('hints','.current');
await p.locator('[data-action=quest-records]').click();
await capture('book','.current');
await p.locator('[data-action=check-stop]').click();
await capture('stop','.current');
await p.locator('[data-action=cancel-stop]').click();
assert.equal(await p.locator('#stop-check').isVisible(),false);
await p.locator('[data-op=pause]').click();
await capture('pause','.chapter');
await p.locator('[data-op=resume]').click();
assert.equal(await p.locator('.current .quest-meter').getAttribute('aria-valuenow'),'75');
await p.locator('[data-action=quest-records]').click();
await p.locator('[data-action=check-stop]').click();
await p.locator('[data-op=stop]').click();
await capture('stopped','.chapter');
await p.locator('[data-op=resume]').click();
assert.equal(await p.locator('.current .quest-meter').getAttribute('aria-valuenow'),'75');
await p.locator('[data-action=view-settings]').click();
await p.setViewportSize({width:1400,height:1250});
for(const id of ['usage','theme','item','more']){
  await p.locator('#pref-'+id+' summary').click();
  await capture('settings-'+id,'.preferences');
}
await p.locator('.preferences [data-action=view-main]').click();
await p.setViewportSize({width:360,height:740});
assert.deepEqual(await p.evaluate(()=>{
  const {adapter,engine}=ZetaQuest.runtime;
  const main=document.querySelector('main'),old=main.innerHTML;
  main.innerHTML='<div role="dialog"><div data-message-role="assistant">대화 프로필 선택</div></div><div data-message-role="assistant">공동 프로필 선택하기</div><div data-message-role="assistant">형사는 프로필 사진에서 단서를 찾았다.</div>';
  const texts=adapter.getRecentTexts(8);
  main.innerHTML=old;
  if(engine.applySuggestion({title:'공동 프로필 선택하기'}))throw Error('profile accepted');
  const r=engine.getRoomState(); r.aiTitle='공동 프로필 선택하기';
  engine.refreshContext(texts);
  if(r.aiTitle.includes('프로필'))throw Error('profile retained');
  return texts;
}),['형사는 프로필 사진에서 단서를 찾았다.']);
await p.setViewportSize({width:360,height:740});
assert.ok(await p.locator('.current').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
await p.setViewportSize({width:1400,height:850});
console.log('Compact quest panel, progress and narrow viewport OK');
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
}catch(error){
  console.error('Failed step:',step);
  if(diagnostic&&p){
    const state=await p.evaluate(()=>{
      const snapshot=window.ZetaQuest?.runtime?.engine.getSnapshot();
      const button=window.ZetaQuest?.runtime?.ui?.anchorEl?.querySelector('[data-action=reroll]');
      return {path:location.pathname,room:snapshot?.roomId,target:snapshot?.room.target,
        turns:snapshot?.room.turnsUsed,title:snapshot?.quest.title,pending:snapshot?.pending,
        reroll:button?{text:button.textContent,disabled:button.disabled}:null};
    }).catch(e=>({captureError:e.message}));
    console.error('Scene state:',JSON.stringify(state));
    fs.writeFileSync(path.join(diagnostic,'state.json'),JSON.stringify({step,state},null,2));
    await p.screenshot({path:path.join(diagnostic,'failure.png'),timeout:3000}).catch(()=>{});
    await p.context().tracing.stop({path:path.join(diagnostic,'trace.zip')}).catch(()=>{});
  }
  throw error;
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
