// Run from the repository root. Set FFMPEG to a local ffmpeg binary for exports.
const fs=require('node:fs'),{spawn}=require('node:child_process'),{chromium}=require('playwright-core');
const pieces={tsundere:'꽃 로켓',obsession:'가넷 하트',moon:'별빛 초승달',butterfly:'비취 나비'};
const preview=process.argv.includes('--preview');
(async()=>{
 fs.mkdirSync('dist',{recursive:true});
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage();
 await page.addScriptTag({path:'lib/three.min.js'});
 await page.evaluate(()=>window.ZetaQuest={});
 await page.addScriptTag({path:'src/relic.js'});
 await page.evaluate(()=>{
   window.r=ZetaQuest.createRelic('moon',false,null,480);
   window.board=document.createElement('canvas');board.width=1000;board.height=500;
   window.frame=document.createElement('canvas');frame.width=720;frame.height=900;
   window.pen=frame.getContext('2d');
 });
 let idx=0;
 for(const [id,title] of Object.entries(pieces)){
   for(const failed of [false,true]){
     const still=await page.evaluate(({id,failed,idx,title})=>{
       r.swap(id,failed);r.draw(1.75,-.23);
       const b=board.getContext('2d'),x=idx*250;
       if(!failed){
         b.fillStyle='#211927';b.fillRect(x,0,250,500);
         b.drawImage(r.canvas,x+5,6,240,240);
         b.font='bold 18px Malgun Gothic';b.textAlign='center';b.fillStyle='#ffdfcd';b.fillText(title,x+125,270);
         r.draw(0,-.09);b.drawImage(r.canvas,x+83,287,84,84);
       }else b.drawImage(r.canvas,x+65,374,120,120);
       return r.canvas.toDataURL('image/webp',.98).split(',')[1];
     },{id,failed,idx,title});
     if(preview)continue;
     if(!failed)fs.writeFileSync('assets/'+id+'.webp',Buffer.from(still,'base64'));
     const name=id+(failed?'-fail':'')+'.mp4';
     const enc=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','3','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','dist/'+name],{stdio:['pipe','ignore','inherit'],windowsHide:true});
     const done=new Promise((resolve,reject)=>{enc.on('error',reject);enc.on('close',c=>c?reject(Error('encoder '+c)):resolve())});
     for(let i=0;i<96;i++){
       const jpg=await page.evaluate(({t,title,failed})=>{
         r.draw(t,-.18+(1-Math.min(1,t/1.75))**3*1.12,true);
         const g=pen.createRadialGradient(360,400,20,360,400,550);
         g.addColorStop(0,failed?'#443344':'#653449');g.addColorStop(1,'#110e1c');
         pen.fillStyle=g;pen.fillRect(0,0,720,900);pen.strokeStyle='#bc967b';pen.strokeRect(35,35,650,830);
         pen.fillStyle='#ffe3cc';pen.textAlign='center';pen.font='600 18px Arial';pen.fillText('Z E T A   /   Q U E S T',360,124);
         pen.drawImage(r.canvas,90,144+6*Math.sin(2*t),540,540);
         pen.font='bold 36px Malgun Gothic';pen.fillText(title,360,745);
         pen.font='21px Malgun Gothic';pen.fillText(failed?'닿지 못한 순간':'간직하고 싶은 순간',360,798);
         return frame.toDataURL('image/jpeg',.95).split(',')[1];
       },{t:i/24,title,failed});
       if(!enc.stdin.write(Buffer.from(jpg,'base64')))await require('events').once(enc.stdin,'drain');
     }
     enc.stdin.end();await done;
     fs.copyFileSync('dist/'+name,'assets/'+name);
     fs.writeFileSync('demo/clips/'+name+'.js',"document.currentScript.dataset.clip='"+fs.readFileSync('assets/'+name).toString('base64')+"';");
     console.log(name);
   }
   idx++;
 }
 fs.writeFileSync('dist/jewels.png',Buffer.from(await page.evaluate(()=>board.toDataURL().split(',')[1]),'base64'));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
