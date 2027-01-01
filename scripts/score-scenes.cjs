// Original 24-bar loops. The live strings read the same bass and top notes.
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const ff=process.env.FFMPEG || path.join(process.env.NODE_PATH,'@ffmpeg-installer/win32-x64/ffmpeg.exe');
const pieces={
 mystery:[84,[38,34,43,33,38,41,40,33],[69,65,70,73,76,72,67,64],[0,3,2,4,1,2,0,3]],
 voyage:[112,[38,33,35,31,38,40,31,33],[74,73,71,69,66,67,71,73],[0,7,4,9,12,7,4,7]],
 nova:[80,[33,29,36,31,33,40,29,31],[76,72,67,69,71,67,69,74],[0,7,14,15,19,14,7,12]],
 stage:[120,[41,43,40,33,38,43,36,36],[69,71,74,72,65,67,71,76],[0,12,7,10,15,7,14,12]],
 nocturne:[64,[38,34,30,33,38,31,34,33],[69,65,64,61,62,67,65,64],[0,12,7,15,12,7,19,12]]
};
let seed=793;
const noise=()=>((seed=seed*16807%2147483647)/1073741824-1);
const sr=32000,tau=2*Math.PI,scores={};
for(const [id,[bpm,roots,melody,figure]] of Object.entries(pieces)){
 const beat=60/bpm,N=Math.round(sr*96*beat),out=new Float32Array(2*N);
 const pop=id==='stage',dark=id==='nocturne',air=id==='nova';
 const notes=scores[id]=[];
 if(process.argv[2] && process.argv[2]!==id){
   for(let k=0;k<24;k++)notes.push(roots[k%8],melody[k%8]);
   continue;
 }
 function play(b,m,len,g,pan,type){
   const w=tau*440*2**((m-69)/12),offset=Math.round(b*sr*beat),d=len*beat;
   let prev=0;
   for(let i=0;i<d*sr;i++){
     const t=i/sr,u=t/d,a=w*t;
     let v;
     if(type==='pad')v=(Math.sin(a)+.55*Math.sin(a*1.002)+.24*Math.sin(a*1.998))*Math.sin(Math.PI*u)**1.7;
     else if(type==='kick')v=Math.sin(300*t+10*(1-Math.exp(-44*t)))*Math.exp(-12*t);
     else if(type==='brush'){const n=noise();v=(n-prev)*Math.exp(-27*t);prev=n;}
     else if(type==='bass')v=(Math.sin(a)+.18*Math.sin(2*a))*Math.exp(-2*u);
     else v=(Math.sin(a+(pop?1.1:.43)*Math.sin(2*a)*Math.exp(-6*t))+.21*Math.sin(2.004*a)+.12*Math.sin((dark?4.12:3.002)*a)*Math.exp(-5*t))*Math.exp(-(air?2:4)*u);
     v*=g*Math.min(1,t*(type==='brush'?1500:120),(1-u)*12);
     const j=2*((i+offset)%N);out[j]+=v*(1-pan);out[j+1]+=v*(1+pan);
   }
 }
 for(let k=0;k<24;k++){
   const j=k%8,b=k*4,r=roots[j],m=melody[j];
   const third=(id==="mystery"?[38,43,40]:dark?[38,31]:air?[33,40]:pop?[40,33,38]:[35,40]).includes(r)?3:4;
   notes.push(r,m);
   for(const [n,pan] of [[r+12,-.29],[r+12+third,.35],[r+19,-.08]])play(b,n,5.6,air?.086:.052,pan,'pad');
   play(b,r,3.8,.26,0,'bass');
   if(id==='mystery'){
     // A felt-piano question, answered off the beat by a low pizzicato.
     const fifth=r===40?6:7;
     play(b+.75,r+12+fifth,.64,.116,-.34,'bass');
     play(b+2.25,r+12+third,.54,.094,.26,'bass');
     if(j!==7){
       play(b+.5,m,2.9,.156,-.12);
       play(b+1.25,m-12,2.05,.071,.39);
       if(k>=8 && k<16)play(b+2.75,m+7,1.6,.046,.45);
     }else play(b+1,73,2.6,.089,.14);
     if(k>=16)play(b+3.5,r+24,.68,.062,-.42);
     continue;
   }
   if(pop||id==='voyage'){
     play(b+2.5,r+7,1.45,.17,0,'bass');
     for(let i=0;i<8;i++){
       if(i%4===0)play(b+i/2,0,.65,pop?.32:.13,0,'kick');
       if(i%2)play(b+i/2,0,.3,pop?.062:.027,.35,'brush');
       if(i%4===2)play(b+i/2,0,.49,.09,-.26,'brush');
     }
   }
   const arpeggio=[r+12,r+12+third,r+19,r+24,r+24+third];
   for(let i=0;i<8;i++){
     if(dark&&i%3 || air&&i%2 || pop&&i%4===0)continue;
     const n=arpeggio[figure[(i+(k>=16?2:0))%8]%5];
     play(b+i*.5+(i%2?.025:0),n,air||dark?3:1.1,.084+.011*noise(),i%2?.46:-.39);
   }
   if(k!==15){
     play(b+(pop?.5:0),m,air||dark?4.5:2.4,.178,.03);
     if(!dark && j!==7)play(b+2.5,melody[(j+1)%8],1.52,.109,-.21);
     if(k>=8&&k<16)play(b+1.5,m+12,2,.061,.34);
   }
 }
 for(const [delay,amount] of [[.037,.12],[.081,.1],[beat*.75,.16],[beat*1.5,.092]]){
   const copy=out.slice(),shift=2*Math.round(sr*delay);
   for(let i=0;i<out.length;i++)out[i]+=amount*copy[((i+out.length-shift)%out.length)^1];
 }
 const rms=Math.sqrt(out.reduce((a,v)=>a+v*v,0)/out.length);
 for(let i=0;i<out.length;i++)out[i]=.88*Math.tanh(.16*out[i]/rms);
 const file='assets/'+id+'.mp3';
 const p=spawnSync(ff,['-loglevel','error','-y','-f','f32le','-ar',String(sr),'-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','160k',file],{input:Buffer.from(out.buffer)});
 if(p.status!==0)throw Error(p.error||p.stderr);
 console.log(id,N/sr,fs.statSync(file).size);
}
const file='src/sound-stage.js';
fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/  const sceneScores = .*;\r?\n/,'').replace('  const tracks =','  const sceneScores = '+JSON.stringify(scores)+';\n  const tracks ='));
