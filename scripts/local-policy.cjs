// Single-PC installation. A local capability is rotated on each successful bind.
const fs=require('node:fs'),path=require('node:path');
const {randomBytes,timingSafeEqual}=require('node:crypto');
function issue(){
  const token=randomBytes(32).toString('hex');
  const headers={'x-zq-session':token};
  return {headers,authorize(req){
    const origin=req.headers.origin||'',allowed=process.env.ZETA_EXTENSION_ID;
    const value=req.headers['x-zq-session'];
    return req.method==='POST'&&req.url==='/scene'&&req.headers.host==='127.0.0.1:17841'&&
      req.headers['content-type']==='application/json'&&/^chrome-extension:\/\/[a-p]{32}$/.test(origin)&&
      (!allowed||origin==='chrome-extension://'+allowed)&&typeof value==='string'&&
      /^[a-f0-9]{64}$/.test(value)&&timingSafeEqual(Buffer.from(value),Buffer.from(token));
  }};
}
function quota(folder,limit=Number(process.env.ZETA_DAILY_CALLS||300)){
  if(!Number.isSafeInteger(limit)||limit<1)throw Error('Invalid ZETA_DAILY_CALLS');
  const file=path.join(folder,'quota.local.json');
  let state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{day:'',calls:0,recent:[]};
  if(!Number.isSafeInteger(state.calls)||state.calls<0||!Array.isArray(state.recent))throw Error('Invalid quota file');
  return (now=Date.now())=>{
    const day=new Date(now+9*3600000).toISOString().slice(0,10);
    const recent=state.recent.filter(t=>t>now-60000);
    const calls=state.day===day?state.calls:0;
    if(calls>=limit||recent.length>=20)return false;
    const next={day,calls:calls+1,recent:[...recent,now]};
    // Reserve BEFORE sending, including timeouts and provider errors. Fail closed.
    fs.writeFileSync(file+'.tmp',JSON.stringify(next));
    fs.renameSync(file+'.tmp',file);
    state=next;
    return true;
  };
}
module.exports={issue,quota};
