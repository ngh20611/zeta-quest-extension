const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.setDefaultTimeout(9000);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort()});
  await page.goto(pathToFileURL((process.argv[2]||'.')+'/demo/sandbox.html').href+'#collection');
  const gallery=page.locator('#zq-gallery');
  await gallery.locator('nav button').last().waitFor();
  const state=()=>page.evaluate(()=>JSON.stringify(ZetaQuest.runtime.engine.data.shelves));
  const before=await state();
  assert.equal(await gallery.locator('nav button').count(),6);
  assert.equal(await page.evaluate(()=>ZetaQuest.runtime.engine.getSnapshot().settings.autoAI),false);
  await page.waitForTimeout(800);
  await gallery.locator('dialog').screenshot({path:'docs/screens/collection-demo.png'});
  for(const index of [1,4,0]){
   await gallery.locator('nav button').nth(index).click();
   await gallery.locator('article button').click();
   await page.waitForFunction(()=>ZetaQuest.runtime.studio.modalMount.querySelector('[data-studio=close]'));
   if(!index){
    await page.waitForTimeout(950);
    assert.equal(await page.evaluate(()=>{
      const shell=ZetaQuest.runtime.studio.modalMount;
      const panel=shell.querySelector('#exports'), toggle=shell.querySelector('[data-studio=options]');
      if(!panel.hidden)return false;
      toggle.click();
      if(panel.hidden || panel.children.length!==4)return false;
      toggle.click();
      return panel.hidden;
    }),true);
    await page.screenshot({path:'docs/screens/card-demo.png',clip:{x:300,y:0,width:680,height:900}});
   }
   await page.evaluate(()=>ZetaQuest.runtime.studio.modalMount.querySelector('[data-studio=close]').click());
   assert.equal(await gallery.locator('nav button').nth(index).getAttribute('aria-pressed'),'true');
  }
  await gallery.locator('header button').click();
  assert.equal(await state(),before);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  await page.evaluate(async()=>{
    const {sound,engine,studio}=ZetaQuest.runtime;
    sound.setBgmEnabled(true);
    await sound.track.play();
    const finished=engine.getSnapshot();
    const nextScene={...finished,quest:{...finished.quest,sceneScore:'voyage'}};
    sound.setScene(nextScene);
    studio.openStudio(finished,{outcome:'cleared',preview:true});
    sound.setScene(nextScene);
  });
  await page.evaluate(()=>window.dispatchEvent(new Event('click')));
  await page.waitForFunction(()=>{const s=ZetaQuest.runtime.sound;return !s.ending || (s.ending.started!==undefined && s.ctx.currentTime-s.ending.started>6.8)},null,{timeout:40000});
  assert.equal(await page.evaluate(()=>{const s=ZetaQuest.runtime.sound;return s.ending?.name==='end-tsundere-win' && s.track.paused && s.track.volume===0 && s.bed.gain.value===0}),true);
  await page.waitForFunction(()=>{const s=ZetaQuest.runtime.sound;return !s.ending && !s.track.paused && s.track.volume>0});
  await page.evaluate(async()=>{
    const {sound,studio}=ZetaQuest.runtime;
    await sound.playEnding('failed','tsundere');
    studio.close(false);
  });
  await page.waitForFunction(()=>!ZetaQuest.runtime.sound.track.paused);
  console.log('Exclusive ending music + resume OK');
  for(const [mode,status] of [['challenge','cleared'],['guarded','failed']]){
    await page.locator('[data-scenario=tsundere]').click();
    await page.selectOption('#stream-mode',mode);
    await page.click('#stream-btn');
    await page.waitForFunction(expected=>ZetaQuest.runtime.engine.getSnapshot().room.status===expected,status,{timeout:40000});
    console.log(mode,status);
    await page.mouse.move(5,5);
    await page.waitForFunction(()=>ZetaQuest.runtime.studio.modalMount.querySelector('[data-studio=next]:not([hidden])'));
    if(status==='cleared'){
      await page.evaluate(()=>ZetaQuest.runtime.studio.modalMount.querySelector('[data-studio=next]').click());
      assert.equal(await page.evaluate(()=>ZetaQuest.runtime.engine.getSnapshot().quest.id),'tsundere-next');
    }else{
      await page.waitForFunction(()=>!ZetaQuest.runtime.studio.modalMount.firstChild,null,{timeout:30000});
      assert.equal(await page.evaluate(()=>ZetaQuest.runtime.engine.getSnapshot().room.status),'failed');
    }
  }
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  await page.selectOption('#more-stories','repair');
  await page.selectOption('#stream-mode','challenge');
  await page.click('#stream-btn');
  await page.waitForFunction(()=>ZetaQuest.runtime.engine.getSnapshot().room.status==='cleared',null,{timeout:45000});
  await page.evaluate(()=>ZetaQuest.runtime.studio.modalMount.querySelector('[data-studio=next]').click());
  for(let i=0;i<2;i++){
    await page.waitForFunction(()=>!document.querySelector('#stream-btn').disabled);
    await page.click('#stream-btn');
  }
  await page.waitForFunction(()=>document.querySelector('#stream-btn').textContent==='처음부터 다시'&&!document.querySelector('#stream-btn').disabled);
  const messages=await page.locator('#chat .msg').allTextContents();
  assert.equal(messages.length,15);
  assert.equal(new Set(messages).size,15);
  assert.match(messages.at(-1),/가사/);
  assert.deepEqual(errors,[]);
  console.log('Repair epilogue OK');
  await page.goto(pathToFileURL((process.argv[2]||'.')+'/demo/endings.html').href);
  await page.waitForFunction(()=>document.querySelectorAll('audio').length===36 && [...document.querySelectorAll('audio')].every(a=>a.duration>8.9&&a.duration<9.2));
  const names=()=>page.evaluate(()=>Object.fromEntries(Array.from(document.querySelectorAll('audio'),a=>[a.src,a.parentElement.textContent.replace(/^[AB] · /,'')])));
  const beforeBlind=await names();
  await page.click('#blind');
  assert.deepEqual(Object.values(await names()).sort(),[...Array(18).fill('A'),...Array(18).fill('B')]);
  await page.evaluate(async()=>{for(const a of [...document.querySelectorAll('audio')].slice(0,4))await a.play()});
  await page.click('#blind');
  assert.deepEqual(await names(),beforeBlind);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('audio')].filter(a=>!a.paused).length),1);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  console.log('Collection preview + 36 ending tracks OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
