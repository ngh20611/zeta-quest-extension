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
    await page.screenshot({path:'docs/screens/card-demo.png',clip:{x:300,y:0,width:680,height:900}});
   }
   await page.evaluate(()=>ZetaQuest.runtime.studio.modalMount.querySelector('[data-studio=close]').click());
   assert.equal(await gallery.locator('nav button').nth(index).getAttribute('aria-pressed'),'true');
  }
  await gallery.locator('header button').click();
  assert.equal(await state(),before);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  for(const [mode,status] of [['challenge','cleared'],['guarded','failed']]){
    await page.locator('[data-scenario=tsundere]').click();
    await page.selectOption('#stream-mode',mode);
    await page.click('#stream-btn');
    await page.waitForFunction(expected=>ZetaQuest.runtime.engine.getSnapshot().room.status===expected,status,{timeout:40000});
    console.log(mode,status);
    await page.evaluate(()=>ZetaQuest.runtime.studio.close(false));
  }
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  await page.goto(pathToFileURL((process.argv[2]||'.')+'/demo/endings.html').href);
  await page.waitForFunction(()=>document.querySelectorAll('audio').length===8 && [...document.querySelectorAll('audio')].every(a=>a.duration>6.4&&a.duration<6.7));
  const names=()=>page.evaluate(()=>Object.fromEntries(Array.from(document.querySelectorAll('audio'),a=>[a.src,a.parentElement.textContent.replace(/^[AB] · /,'')])));
  const beforeBlind=await names();
  await page.click('#blind');
  assert.deepEqual(Object.values(await names()).sort(),['A','A','A','A','B','B','B','B']);
  await page.evaluate(async()=>{for(const a of document.querySelectorAll('audio'))await a.play()});
  await page.click('#blind');
  assert.deepEqual(await names(),beforeBlind);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('audio')].filter(a=>!a.paused).length),1);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  console.log('Collection preview + 8 ending tracks OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
