// Personal, loopback-only Gemini adapter. Never serve static files or echo upstream errors.
const http=require('node:http');
const path=require('node:path');
require('../src/scene-goals.js');
const instructions=require('node:fs').readFileSync(path.join(__dirname,'scene-director.md'),'utf8');
const evaluatorPrompt=require('node:fs').readFileSync(path.join(__dirname,'scene-evaluator.md'),'utf8');
const goals=globalThis.ZetaQuest.sceneGoals.goals;
const THEMES_GUIDE='테마: tsundere(혐관·츤데레)|obsession(집착·피폐·질투)|ropan(로판·황실·궁정)|adventure(판타지·모험·헌터)|mystery(추리·비밀·킬러·범죄)|friends(우정·학원·유쾌한 소동·티키타카)|rival(경쟁·스포츠·승부)|repair(오해·화해·재회)|romance(연애·설렘·일상)|work(직장·오피스·협업)|family(가족·일상)|lantern(위로·치유·따뜻함)|compass(탐험·방향찾기)|voyage(여행·공항·이동)|nova(우주·SF)|stage(공연·아이돌·음악)|nocturne(괴담·공포·스릴러)|custom(일반 자유대화)';
const VALID_THEMES=new Set(['tsundere','obsession','ropan','adventure','mystery','friends','rival','repair','romance','work','family','lantern','compass','voyage','nova','stage','nocturne','custom']);
const policy=require('./local-policy.cjs'),ledger=require('./usage-ledger.cjs');
const provider=require('./gemini-provider.cjs'),createCache=require('./opening-cache.cjs');
const endpoint=provider.endpoint;
function redact(value){
  return value.replace(/[a-z\d._%+-]+@[a-z\d.-]+\.[a-z]{2,}/gi,'[메일]')
    .replace(/(?:\+82[- .]?1|01)[016789][- .]?\d{3,4}[- .]?\d{4}/g,'[전화]')
    .replace(/\d{6}[- ]?[1-8]\d{6}/g,'[식별번호]')
    .replace(/(?:AIza|sk-|ghp_)[\w-]{16,}/g,'[키]');
}
function createServer(key,request=fetch,folder=path.join(__dirname,'..'),access=policy.issue()){
  const cache=createCache(folder);
  let busy=false;
  const reserve=policy.quota(folder);
  return http.createServer(async(req,res)=>{
    const send=(status,obj)=>res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(obj));
    if(!access.authorize(req))return send(403,{error:'denied'});
    if(!key)return send(503,{error:'key'});
    if(busy)return send(429,{error:'limit'});
    busy=true;
    const startedAt=Date.now();
    let counts={},kind='manual',attempted=false,success=false,cached=false;

    try{
      let raw='';
      req.setEncoding('utf8');
      for await(const chunk of req){raw+=chunk;if(raw.length>16000)return send(413,{error:'size'});}
      const dataIn=JSON.parse(raw);
      const {text,exclude=[],current='',memory='',user='',criteria=[],prevProgress=15,stats=[]}=dataIn;
      if(['turn','opening'].includes(dataIn.kind))kind=dataIn.kind;
      if(!Array.isArray(exclude)||exclude.length>10||exclude.some(x=>typeof x!=='string'||x.length>80)||
        !Array.isArray(criteria)||criteria.length>4||criteria.some(x=>typeof x!=='string'||x.length>80)||
        !Array.isArray(stats)||stats.length>4||
        typeof current!=='string'||current.length>80||
        typeof memory!=='string'||memory.length>180||typeof user!=='string'||user.length>160||
        typeof text!=='string'||!text.trim()||text.length>2400)return send(400,{error:'input'});
      const ids=Object.keys(goals);
      const cleanStats=arr=>Array.isArray(arr)?arr.map(x=>x&&typeof x.label==='string'&&x.label.trim()?{label:x.label.trim().slice(0,8),value:Math.max(0,Math.min(100,Math.round(Number(x.value)||0)))}:null).filter(Boolean).slice(0,3):[];
      const inStats=cleanStats(stats);
      const isEval=kind==='turn' && Boolean(current);
      const system=isEval ? evaluatorPrompt : instructions+'\n'+THEMES_GUIDE;
      const payload=isEval
        ? JSON.stringify({current,criteria,prevProgress:Math.max(0,Math.min(100,Math.round(Number(prevProgress)||0))),stats:inStats,memory:redact(memory),user:redact(user),text:redact(text)})
        : JSON.stringify({exclude:exclude.slice(0,8),memory:redact(memory),user:redact(user),text:redact(text)});
      const identity=typeof dataIn.openingKey==='string'&&/^[0-9a-f]{64}$/.test(dataIn.openingKey)?dataIn.openingKey:'';
      const keyHash=cache.key([endpoint,kind,identity,system,payload,text]);
      const persistent=kind==='opening' && !current && !user && identity;
      const reuse=data=>{
        cached=true;success=true;counts={input:0,output:0,thinking:0};
        send(200,{...data,...counts,cached:true});
      };
      const saved=cache.get(keyHash,persistent,ids,text);
      if(saved)return reuse(saved);
      if(!reserve())return send(429,{error:'limit'});
      attempted=true;
      const result=await provider.generate(request,key,system,payload,isEval?'evaluator':'director');
      counts=result.counts||{};
      if(result.error)return send(502,{error:result.error,...counts});
      const out=result.out;
      const norm=s=>String(s||'').replace(/[\*\s]+/g,' ').trim();
      const anchor=typeof out.anchor==='string'?out.anchor.trim():'';
      const validId=typeof out.id==='string'&&ids.includes(out.id)?out.id:'';
      const music=['warm','tense','release'].includes(out.music)?out.music:'keep';
      const cleanCriteria=arr=>Array.isArray(arr)?arr.map(x=>typeof x==='string'?x.trim().slice(0,40):'').filter(Boolean).slice(0,3):[];

      if(isEval){
        if(anchor.length<2||anchor.length>64||!norm(text).includes(norm(anchor))||
          typeof out.memory!=='string'||!['hit','fail','stay','shift'].includes(out.verdict)){
          console.warn('[Evaluator] rejected:',{verdict:out.verdict,anchorLen:anchor.length,matched:norm(text).includes(norm(anchor))});
          throw Error();
        }
        const rawProg=Number(out.progress);
        const progress=out.verdict==='hit'?100:out.verdict==='fail'?0:Number.isFinite(rawProg)?Math.max(0,Math.min(95,Math.round(rawProg))):40;
        const reason=typeof out.reason==='string'?out.reason.trim().slice(0,55):'';
        const outStats=cleanStats(out.stats);
        let nextQuest={title:'',hint:'',criteria:[],theme:''};
        if(out.verdict!=='stay' && reserve()){
          const dirPayload=JSON.stringify({exclude:[current,...exclude].slice(0,8),memory:redact(out.memory.slice(0,80)),user:redact(user),text:redact(text)});
          const dirRes=await provider.generate(request,key,instructions+'\n'+THEMES_GUIDE,dirPayload,'director');
          if(dirRes.counts?.input){
            counts={input:(counts.input||0)+dirRes.counts.input,output:(counts.output||0)+dirRes.counts.output,thinking:(counts.thinking||0)+(dirRes.counts.thinking||0)};
          }
          if(!dirRes.error && dirRes.out?.title){
            nextQuest={
              title:String(dirRes.out.title).trim().slice(0,32),
              hint:typeof dirRes.out.hint==='string'?dirRes.out.hint.trim().slice(0,70):'',
              criteria:cleanCriteria(dirRes.out.criteria),
              theme:VALID_THEMES.has(dirRes.out.theme)?dirRes.out.theme:''
            };
          }
        }
        const data={music,id:'ai',verdict:out.verdict,progress,stats:outStats,reason,anchor:anchor.slice(0,40),memory:out.memory.slice(0,80),...nextQuest,...counts};
        success=true;
        send(200,data);
        return;
      }

      const title=typeof out.title==='string'?out.title.trim().slice(0,32):'';
      const hint=typeof out.hint==='string'?out.hint.trim().slice(0,70):'';
      const theme=VALID_THEMES.has(out.theme)?out.theme:'';
      const nextCriteria=cleanCriteria(out.criteria);
      if(anchor.length<2||anchor.length>64||!norm(text).includes(norm(anchor))||
        (!title&&!validId)||typeof out.memory!=='string'){
        console.warn('[Director] rejected:',{id:out.id,title,anchorLen:anchor.length,matched:norm(text).includes(norm(anchor))});
        throw Error();
      }
      const rawProg=Number(out.progress);
      const progress=Number.isFinite(rawProg)?Math.max(0,Math.min(40,Math.round(rawProg))):15;
      const outStats=cleanStats(out.stats);
      const data={music,id:validId||'ai',title,hint,criteria:nextCriteria,theme,stats:outStats,anchor:anchor.slice(0,40),
        verdict:'next',memory:out.memory.slice(0,80),progress,...counts};
      success=true;
      cache.set(keyHash,persistent,data,text);
      send(200,data);
    }catch{send(502,{error:'service',...counts});}
    finally{
      busy=false;
      if(attempted||cached)ledger.write(folder,kind,counts,success,cached,Date.now()-startedAt);
    }
  });
}
module.exports=createServer;
if(require.main===module){
  process.loadEnvFile(path.join(__dirname,'../.env'));
  const key=process.env.GEMINI_API_KEY?.trim();
  if(!key){console.error('.env 파일에 GEMINI_API_KEY를 넣고 다시 시작하세요.');process.exitCode=1;}
  else {
    const folder=path.join(__dirname,'..'),access=policy.issue();
    const dest=path.join(folder,'dist','zeta-quest');
    if(!require('node:fs').existsSync(path.join(dest,'manifest.json')))throw Error('Build the local extension first');
    createServer(key,fetch,folder,access).listen(17841,'127.0.0.1',()=>{
      require('node:fs').writeFileSync(path.join(dest,'local-pair.json'),JSON.stringify(access.headers),{mode:0o600});
      console.log('Zeta Quest · Gemini 연결 대기 · Ctrl+C 종료');
    });
  }
}
