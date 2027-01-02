// Personal, loopback-only Gemini adapter. Never serve static files or echo upstream errors.
const http=require('node:http');
const path=require('node:path');
require('../src/scene-goals.js');
const critic=require('./challenge-critic.cjs');
const analyst=require('./context-analyst.cjs');
const router=require('./prompt-router.cjs');
const goals=globalThis.ZetaQuest.sceneGoals.goals;
const VALID_THEMES=new Set(Object.keys(router.themes));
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
    const stages=[];
    async function generate(route,payload,mode,timeout){
      const started=Date.now();
      const stage={mode,ids:route.ids,chars:route.system.length};
      stages.push(stage);
      try{
        const result=await provider.generate(request,key,route.system,payload,mode,timeout);
        Object.assign(stage,result.counts);
        return result;
      }finally{stage.ms=Date.now()-started;}
    }
    let failure='',counts={},kind='manual',attempted=false,success=false,cached=false;

    try{
      let raw='';
      req.setEncoding('utf8');
      for await(const chunk of req){raw+=chunk;if(raw.length>16000)return send(413,{error:'size'});}
      const dataIn=JSON.parse(raw);
      const {text,exclude=[],current='',memory='',user='',criteria=[],prevProgress=0,stats=[]}=dataIn;
      if(['turn','opening'].includes(dataIn.kind))kind=dataIn.kind;
      if(!Array.isArray(exclude)||exclude.length>10||exclude.some(x=>typeof x!=='string'||x.length>80)||
        !Array.isArray(criteria)||criteria.length>4||criteria.some(x=>typeof x!=='string'||x.length>80)||
        !Array.isArray(stats)||stats.length>4||
        typeof current!=='string'||current.length>80||
        typeof memory!=='string'||memory.length>180||typeof user!=='string'||user.length>160||
        typeof text!=='string'||!text.trim()||text.length>2400)return send(400,{error:'input'});
      const pace=critic.profile(dataIn.history);
      if(!pace||(dataIn.pattern!=null&&!critic.profile([{pattern:dataIn.pattern,easy:false}]))||(dataIn.firstTurn!=null&&typeof dataIn.firstTurn!=='boolean'))return send(400,{error:'input'});
      const prior=analyst.read(dataIn.prior);
      if(dataIn.prior!=null&&!prior)return send(400,{error:'input'});
      const input={current,criteria,prevProgress,text:redact(text),user:redact(user)};
      const ids=Object.keys(goals);
      const cleanStats=arr=>Array.isArray(arr)?arr.map(x=>x&&typeof x.label==='string'&&x.label.trim()?{label:x.label.trim().slice(0,8),value:Math.max(0,Math.min(100,Math.round(Number(x.value)||0)))}:null).filter(Boolean).slice(0,3):[];
      const inStats=cleanStats(stats);
      const isEval=kind==='turn' && Boolean(current);
      const codes=router.codes(dataIn.sceneTheme,dataIn.chapterProp);
      const enabled=process.env.ZETA_PROMPT_ROUTER!=='0';
      const options={...codes,confirmed:dataIn.themeConfirmed===true,
        text:input.text,user:input.user,current,requirement:prior?.requirement,memory:redact(memory),recent:pace.recent};
      const mode=isEval?'evaluator':'director';
      const route=router.build(mode,options,enabled);
      const payload=isEval
        ? JSON.stringify({prior,current,criteria,prevProgress:Math.max(0,Math.min(100,Math.round(Number(prevProgress)||0))),stats:inStats,memory:redact(memory),user:redact(user),text:redact(text)})
        : JSON.stringify({pace,prior,exclude:exclude.slice(0,8),memory:redact(memory),user:redact(user),text:redact(text)});
      const identity=typeof dataIn.openingKey==='string'&&/^[0-9a-f]{64}$/.test(dataIn.openingKey)?dataIn.openingKey:'';
      const keyHash=cache.key([router.version,enabled,codes,options.confirmed,endpoint,pace,dataIn.pattern,dataIn.firstTurn===true,kind,identity,route.system,payload,text]);
      const persistent=kind==='opening' && !current && !user && identity;
      const reuse=data=>{
        cached=true;success=true;counts={input:0,output:0,thinking:0};
        send(200,{...data,...counts,cached:true});
      };
      const saved=cache.get(keyHash,persistent,ids,text);
      if(saved)return reuse(saved);
      if(!reserve())return send(429,{error:'limit'});
      attempted=true;
      const result=await generate(route,payload,mode);
      counts=result.counts||{};
      if(!result.out&&!result.error)result.error='format';
      if(result.error){failure=result.error;return send(502,{error:failure,...counts});}
      const out=isEval?result.out:critic.select(result.out,input,prior,exclude,pace);
      if(out.deferred){
        success=true;
        return send(200,{deferred:true,source:'no_candidate',...counts});
      }
      const norm=s=>String(s||'').replace(/[\*\s]+/g,' ').trim();
      let anchor=typeof out.anchor==='string'?out.anchor.trim():'';
      const validId=typeof out.id==='string'&&ids.includes(out.id)?out.id:'';
      const music=['warm','tense','release'].includes(out.music)?out.music:'keep';
      const cleanCriteria=arr=>Array.isArray(arr)?arr.map(x=>typeof x==='string'?x.trim().slice(0,40):'').filter(Boolean).slice(0,3):[];

      if(isEval){
        // Keep independently grounded evidence even when the summary citation is invalid.
        const validQuote=q=>typeof q==='string'&&norm(q).length>=2&&q.length<=64&&norm(text).includes(norm(q));
        const userProof=out.basis==='self'&&typeof out.context?.action==='string'&&
          norm(out.context.action).length>=2&&out.context.action.length<=60&&norm(user).includes(norm(out.context.action));
        anchor=[anchor,out.context?.reaction,out.focusQuote,out.event?.quote].find(validQuote)||'';
        if(!anchor&&userProof)anchor=out.context.action;
        if(!anchor||
          typeof out.memory!=='string'||!['hit','fail','stay','shift'].includes(out.verdict)){
          failure=anchor?'format':'evidence';
          return send(502,{error:failure,...counts});
        }
        const review=analyst.assess(out,input,prior);
        if(review.result==='unknown'){
          failure=review.evidenceReason?'evidence:'+review.evidenceReason:'evidence';
          console.warn('[Evaluator] uncertain:',review.evidenceReason||'unknown');
        }
        Object.assign(out,review);
        const rawProg=Number(out.progress);
        const progress=out.verdict==='hit'?100:out.verdict!=='stay'?0:Math.max(0,Math.min(95,Math.round(Number.isFinite(rawProg)?rawProg:Number(prevProgress)||0)));
        const reason=typeof out.reason==='string'?out.reason.trim().slice(0,55):'';
        const outStats=cleanStats(out.stats);
        const candidate=globalThis.ZetaQuest.storyManager.validate(out.event,user,text);
        const ref=Number(memory.match(/^#(\d+) /)?.[1]||0);
        const event=candidate?.ref===ref?candidate:null;
        let nextQuest=review.corrected?review:{title:'',hint:'',criteria:[],theme:'',context:review.context};
        let fallbackReason='unavailable';
        // Leave time to return the verdict before the extension's 16s deadline.
        const remaining=14000-(Date.now()-startedAt);
        if(!review.corrected && out.verdict!=='stay' && !['boundary','resolve','loss','detour'].includes(event?.type) && remaining>500 && reserve()){
          const quick=out.verdict==='hit'&&out.approach==='routine'&&dataIn.firstTurn===true;
          const nextPace={recent:[...pace.recent,dataIn.pattern].filter(Boolean).slice(-5),level:quick&&dataIn.history?.at(-1)?.easy?'심화':'도전'};
          const dirPayload=JSON.stringify({pace:nextPace,focus:review.focus==='moved'?redact(out.focusQuote):undefined,prior:review.focus==='moved'?null:review.context,exclude:[current,...exclude].slice(0,8),memory:redact((memory.startsWith('#')?memory:out.memory).slice(0,80)),event:event?{type:event.type,label:redact(event.label)}:null,user:redact(user),text:redact(text)});
          const nextRoute=router.build('director',{...options,recent:nextPace.recent,
            focus:review.focus==='moved'?redact(out.focusQuote):'',memory:redact(out.memory.slice(0,80))},enabled);
          const dirRes=await generate(nextRoute,dirPayload,'director',remaining).catch(()=>({error:'service'}));
          if(dirRes.counts?.input){
            counts={input:(counts.input||0)+dirRes.counts.input,output:(counts.output||0)+dirRes.counts.output,thinking:(counts.thinking||0)+(dirRes.counts.thinking||0)};
          }
          dirRes.out=critic.select(dirRes.out,input,review.focus==='moved'?null:review.context,[current,...exclude],nextPace);
          fallbackReason=dirRes.error?'director_error':'no_candidate';
          if(!dirRes.error && typeof dirRes.out?.anchor==='string' && typeof dirRes.out.title==='string' && dirRes.out.title.trim() && dirRes.out.title.trim()!==current && norm(dirRes.out.anchor).length>=2 && norm(text).includes(norm(dirRes.out.anchor))){
            nextQuest=analyst.direct({
              challenge:dirRes.out.challenge,title:String(dirRes.out.title).trim().slice(0,32),
              hint:typeof dirRes.out.hint==='string'?dirRes.out.hint.trim().slice(0,70):'',
              criteria:cleanCriteria(dirRes.out.criteria),
              theme:VALID_THEMES.has(dirRes.out.theme)?dirRes.out.theme:''
            },dirRes.out.context,input,review.focus==='moved'?null:review.context);
          }
        }
        if(out.verdict!=='stay'&&!nextQuest.title&&!review.corrected)nextQuest.context=null;
        const data={fallbackReason:!nextQuest.title&&out.verdict!=='stay'?fallbackReason:undefined,easy:out.approach==='routine'&&dataIn.firstTurn===true&&out.verdict==='hit',music:out.music==='keep'?'keep':music,id:'ai',result:review.result,focus:review.focus,anchorSource:validQuote(anchor)?'text':'user',event,verdict:out.verdict,progress,stats:outStats,reason,anchor:anchor.slice(0,40),memory:review.corrected?memory.slice(0,80):out.memory.slice(0,80),...nextQuest,...counts};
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
      const progress=0;
      const outStats=cleanStats(out.stats);
      const data=analyst.direct({challenge:out.challenge,music,id:validId||'ai',title,hint,criteria:nextCriteria,theme,stats:outStats,anchor:anchor.slice(0,40),
        verdict:'next',memory:out.memory.slice(0,80),progress,...counts},out.context,input,prior);
      if(data.corrected){data.memory='';data.stats=[];data.music='keep'}
      success=true;
      cache.set(keyHash,persistent,data,text);
      send(200,data);
    }catch(err){failure=err?.name==='TimeoutError'?'timeout':'service';send(502,{error:failure,...counts});}
    finally{
      busy=false;
      if(attempted||cached)ledger.write(folder,kind,counts,success,cached,Date.now()-startedAt,failure,stages);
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
