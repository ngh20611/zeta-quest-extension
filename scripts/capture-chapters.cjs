const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const dir='docs/screens/chapters';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1240,height:800},reducedMotion:'reduce'});
 p.setDefaultTimeout(7000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const go=name=>p.goto(pathToFileURL(path.resolve('dist/zeta-quest/demo/'+name+'.html')).href);
 async function snap(name){
   await p.mouse.move(3,3);
   await p.evaluate(()=>window.scrollTo(0,0));
   await p.screenshot({path:dir+'/'+name+'.png',fullPage:true,animations:'disabled'});
 }
 await go('letter');
 await snap('start');
 for(const [action,name] of [
   ['ask','discovery'],['pause','paused'],['resume','resumed'],['check','confirm-stop'],['stop','stopped'],['resume promise','choice'],
   ['find','blocked'],['give','complete'],['watch','locket'],['reset ask promise late','review'],['confirm','failed'],
   ['reset ask promise late continue','continue'],['call','redirect'],['read','alternate'],['watch','butterfly']
 ]){
   for(const op of action.split(' '))await p.click('[data-op="'+op+'"]');
   await snap(name);
 }
 await p.setViewportSize({width:390,height:844});await snap('mobile');
 await p.setViewportSize({width:1240,height:800});await go('chapter');
 for(let i=0;i<15;i++){await p.selectOption('#picker',String(i));await snap('screen-'+i)}
 if(errors.length)throw Error(errors.join(', '));
 console.log('Captured 17 local states and 15 storyboard views');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
