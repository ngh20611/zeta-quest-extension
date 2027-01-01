const root=process.cwd(),fs=require('fs'),path=require('path');
const {chromium}=require('playwright-core');
const ff=path.join(process.env.NODE_PATH,'@ffmpeg-installer/win32-x64/ffmpeg.exe');
const {spawnSync}=require('child_process');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage();
 await p.addScriptTag({path:'lib/three.min.js'});
 await p.evaluate(()=>window.ZetaQuest={});
 await p.addScriptTag({path:'src/relic.js'});
 await p.evaluate(()=>{window.r=ZetaQuest.createRelic('tsundere',false,null,512);});
 for(const [id,color,title] of [
 ['nova','#243d7a','궤도에 오른 순간'],['stage','#762653','무대에 켜진 빛'],
 ['voyage','#115357','새로운 여정'],['nocturne','#452365','어둠 속의 불빛']]){
 await p.evaluate(id=>r.swap(id,false),id);
 const save=async(file,t,f=0,still=false)=>{
   const base=await p.evaluate(([t,f,still,color,title])=>{r.draw(t,still?0:(1-Math.min(1,t/2))*(f?1.2:-1.35),!still);
   if(still)return r.canvas.toDataURL('image/webp',.98);
   const c=document.createElement('canvas');c.width=720;c.height=900;
   const ctx=c.getContext('2d'),bg=ctx.createRadialGradient(360,400,60,360,400,550);
   bg.addColorStop(0,f?'#35263b':color);bg.addColorStop(1,'#0e0b17');ctx.fillStyle=bg;ctx.fillRect(0,0,720,900);
   ctx.strokeStyle=f?'#807185':'#d79893';ctx.strokeRect(36,36,648,828);
   ctx.fillStyle=f?'#ccb6dc':'#ffe4cb';ctx.textAlign='center';ctx.font='600 17px Arial';ctx.fillText('Z E T A   /   Q U E S T',360,122);
   ctx.save();ctx.translate(360,418+6*Math.sin(t*2));ctx.drawImage(r.canvas,-265,-265,530,530);ctx.restore();
   ctx.font='bold 35px "Malgun Gothic"';ctx.fillText(f?'미완의 장면':title,360,746);
   ctx.font='21px Arial';ctx.fillText('zeta-ai.io',360,803);
   return c.toDataURL('image/jpeg',.94)},[t,f,still,color,title]);
   fs.writeFileSync(file,Buffer.from(base.split(',')[1],'base64'));
 };
 await save('assets/'+id+'.webp',2.25,0,true);
 if(process.argv.includes('--preview'))continue;
 for(let f=0;f<2;f++){
 if(f)await p.evaluate(id=>r.swap(id,true),id);
 for(let i=0;i<96;i++)await save('dist/scene-frame-'+i+'.jpg',i/24,f);
 const name=id+(f?'-fail':'')+'.mp4';
 let x=spawnSync(ff,['-loglevel','error','-y','-framerate','24','-i','dist/scene-frame-%d.jpg','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','dist/'+name]);
 if(x.status!==0)throw Error(x.stderr||x.error);
 fs.copyFileSync('dist/'+name,'assets/'+name);
 fs.writeFileSync('demo/clips/'+name+'.js',"document.currentScript.dataset.clip='"+fs.readFileSync('dist/'+name).toString('base64')+"';");
 console.log(name,fs.statSync('dist/'+name).size);
 }
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})