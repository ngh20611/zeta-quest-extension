// Offline browser fixture with separate chat and host origins.
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({deviceScaleFactor:process.argv.includes('--capture')?2:1,reducedMotion:'reduce',viewport:{width:1280,height:960}});
    page.setDefaultTimeout(6000);
    await page.route('**/*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:
      route.request().url().includes('frame.pingpong.ai')
        ? '<div role="log"><div><em>정문 앞에서 기다린다.</em></div></div><textarea></textarea><button><svg></svg></button>'
        : '<iframe src="https://frame.pingpong.ai/v3/index.html"></iframe>'}));
    await page.goto('https://zeta-ai.io/ko/rooms/fixture');
    await page.route('**/assets/*',route=>{
      const file=new URL(route.request().url()).pathname.split('/').at(-1);
      return /^(PretendardVariable\.woff2|[a-z0-9-]+\.webp)$/.test(file)?route.fulfill({path:'assets/'+file}):route.abort();
    });
    await page.evaluate(()=>{
      document.body.style.background='#18161d';
      window.calls=[];
      chrome.runtime={id:'mock',getURL:p=>'/'+p,sendMessage:async m=>{
        calls.push(m);
        if(!m.current)return {title:'안부를 묻고 대답 듣기',criteria:['안부 묻기','상대의 대답'],anchor:'정문 앞',progress:30,verdict:'next'};
        if(calls.length===2)return {verdict:'stay',progress:50,anchor:'오빠',reason:'안부를 물었지만 대답은 아직이에요.'};
        return {id:'ai',title:'편지의 행방 묻기',verdict:'hit',progress:100,anchor:'잘 지냈어',reason:'안부에 답했어요.',input:100,output:50};
      }};
    });
    for(const path of require('../manifest.json').content_scripts[0].js)await page.addScriptTag({path});
    await page.waitForFunction(()=>window.ZetaQuest?.runtime);
    await page.evaluate(()=>ZetaQuest.runtime.engine.updateSettings({autoAI:true}));
    const frame=page.frames()[1];
    await frame.addScriptTag({path:'src/frame-bridge.js'});
    await page.waitForFunction(()=>ZetaQuest.runtime.engine.getRoomState().aiChosen);
    const state=()=>page.evaluate(()=>{
      const {turnsUsed,progress,completed}=ZetaQuest.runtime.engine.getSnapshot().room;
      return [turnsUsed,progress,completed||0,calls.length];
    });
    const initial=await state();
    await frame.evaluate(()=>{
      const field=document.querySelector('textarea');
      document.querySelector('button').onclick=()=>{
        const log=document.querySelector('[role=log]');
        const row=document.createElement('div');
        row.innerHTML='<div><svg></svg><span></span></div><div><em>눈시울이 붉어졌다.</em></div>';
        row.querySelector('span').textContent=field.value;
        field.value='';
        log.append(row);
        log.dataset.streaming='true';
        setTimeout(()=>{
          row.lastChild.append(log.children.length===2?'오빠!':'잘 지냈어.');
          delete log.dataset.streaming;
        },350);
      };
    });
    for(const n of [1,2]){
      await frame.fill('textarea','잘 지냈어?');
      await frame.locator('button').click();
      await page.waitForFunction(n=>ZetaQuest.runtime.engine.getRoomState().turnsUsed===n,n);
      assert.deepEqual(await state(),n===1?[1,50,0,2]:[2,0,1,3]);
    }
    assert.deepEqual(initial,[0,0,0,1]);
    assert.deepEqual(await page.evaluate(()=>calls.slice(1).map(m=>[m.user,m.prevProgress,m.text])),[
      ['잘 지냈어?',0,'*눈시울이 붉어졌다.*오빠!'],
      ['잘 지냈어?',50,'*눈시울이 붉어졌다.*잘 지냈어.']
    ]);
    console.log('Iframe icon send, grouped streaming, repeated input, progress and hit without next goal OK');
    const chapter=page.locator('.chapter-log');
    const activePanel=page.locator('.dashboard.chapter.current');
    await activePanel.waitFor();
    assert.equal(await activePanel.locator('.goal-head [data-action=reroll]').count(),1);
    const activeTitle=await activePanel.locator('h2').innerText();
    const barStates=await page.evaluate(()=>{
      const {ui}=ZetaQuest.runtime;
      const snapshot=ui.snapshot;
      const fills=[];
      for(const progress of [0,50,75]){
        ui.render({...snapshot,room:{...snapshot.room,aiCriteria:['함께할 시간 묻기','상대의 답변 듣기'],progress}});
        fills.push([...ui.anchorEl.querySelectorAll('.progress-block .segments i')].map(el=>el.style.width));
      }
      ui.showGoalComplete(ui.snapshot);
      fills.push([...ui.anchorEl.querySelectorAll('.progress-block .segments i')].map(el=>el.style.width));
      ui.render(snapshot);
      return fills;
    });
    assert.deepEqual(barStates,[['0%','0%'],['100%','0%'],['100%','50%'],['100%','100%']]);
    await page.locator('.pill').click();
    assert.equal(await page.locator('.pill-title').innerText(),activeTitle);
    await page.locator('.pill').click();
    await activePanel.waitFor();
    const capture=async name=>{
      if(!process.argv.includes('--capture'))return;
      await page.mouse.move(5,5);
      assert.ok(await page.evaluate(async()=> (await document.fonts.load('700 16px "ZQ Pretendard"')).length));
      await page.locator('.dashboard.story').screenshot({path:'docs/screens/chapters/hud-'+name+'.png',animations:'disabled'});
    };
    await chapter.locator('summary').first().click();
    await capture('manage');
    await chapter.locator('[data-op=pause]').click();
    await capture('paused');
    await chapter.locator('[data-op=resume]').click();
    await page.evaluate(()=>{
      chrome.runtime.sendMessage=async msg=>{
        calls.push(msg);
        const [type,ref,label]=[['discover',0,'도착하지 않은 편지'],['choose',3,'막차 전 직접 전달'],['resolve',4,'마지막 편지']][calls.length-4];
        return {verdict:'hit',title:ref?'승강장에서 만나기':'편지를 전할 방법 정하기',memory:'역에서',anchor:msg.text,input:100,output:40,
          reason:ref?'직접 건네기로 약속했어요.':'편지가 도착하지 않았대요.',
          event:{type,ref,label,action:msg.user,quote:msg.text}};
      };
    });
    for(const [userText,aiText] of [['편지 봤어?','한 통도 못 받았어.'],['떠나기 전에 직접 줄게.','승강장에서 기다릴게.'],['여기, 네게 쓴 편지야.','그가 편지를 받아 안주머니에 넣었다.']]){
      await page.evaluate(async turn=>{
        const {adapter}=ZetaQuest.runtime;
        adapter.onUserTurn(turn.userText);
        await adapter.onAiTurn(turn);
      },{userText,aiText});
      if(await page.evaluate(()=>ZetaQuest.runtime.engine.getRoomState().arc.status==='active')){
        await chapter.locator('summary').first().click();
        await capture('turn-'+await page.evaluate(()=>ZetaQuest.runtime.engine.getRoomState().turnsUsed));
      }
    }
    assert.match(await page.evaluate(()=>calls.at(-1).memory),/^#4 선택/);
    assert.equal(await page.evaluate(()=>ZetaQuest.runtime.engine.getSnapshot().trophyCount),1);
    if(process.argv.includes('--capture'))await chapter.locator('summary').first().click();
    await capture('complete');
    await chapter.locator('[data-op=watch]').click();
    await page.waitForFunction(()=>ZetaQuest.runtime.studio.modalMount.firstChild!==null);
    if(process.argv.includes('--capture')){
      await page.evaluate(()=>{
        const {engine,studio}=ZetaQuest.runtime;
        studio.close(false);engine.chapterAction('next');
      });
      for(const [type,label,userText,aiText] of [
        ['discover','도착하지 않은 편지','편지 받았어?','한 통도 못 받았어.'],
        ['choose','막차 전 직접 전달','직접 줄게','막차 전까지 기다릴게.'],
        ['loss','전하지 못한 마음','조금 더 고칠게','막차가 떠났다. 편지는 손에 남았다.']
      ]){
        await page.evaluate(({type,label,userText,aiText})=>{
          const {engine}=ZetaQuest.runtime;
          const ref=engine.getRoomState().arc.ref;
          return engine.processTurn({userText,aiText,ai:{verdict:'stay',event:{type,label,ref,quote:aiText,action:userText}}});
        },{type,label,userText,aiText});
      }
      await capture('review');
      await chapter.locator('[data-op=confirm]').click();
      await capture('failed');
      await chapter.locator('[data-op=next]').click();
      await chapter.locator('summary').first().click();
      await chapter.locator('[data-op=stop]').evaluate(el=>el.parentElement.open=true);
      await chapter.locator('[data-op=stop]').click();
      await capture('stopped');
    }
    console.log('Chapter HUD pause, resume, memory handoff and earned studio OK');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
