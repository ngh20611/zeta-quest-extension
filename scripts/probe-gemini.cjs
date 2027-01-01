const create=require('./gemini.cjs');
process.loadEnvFile('.env');
const access=require("./local-policy.cjs").issue();
const server=create(process.env.GEMINI_API_KEY, async(...args)=>{
  try{const r=await fetch(...args);console.log('Google HTTP',r.status);return r}
  catch(e){console.log(e.cause?.code||e.name);throw e}
},undefined,access);
server.listen(17841,'127.0.0.1',async()=>{
 try{const r=await fetch('http://127.0.0.1:17841/scene',{method:'POST',headers:{...access.headers,'Content-Type':'application/json',Origin:'chrome-extension://'+'a'.repeat(32)},body:JSON.stringify({text:'여행객들이 버스에 타기 전이다. 누가 누구 옆에 앉을지 아직 정하지 못했다.'})});
 const data=await r.json();console.log(r.status,data.id||data.error,Boolean(data.verdict));}
 finally{server.close()}
});