'use strict';
require('../src/scene-context.js');
const {issues,roles,aims,options,clarify,clue,read}=globalThis.ZetaQuest.sceneContext;
const choice=values=>({type:'STRING',enum:values});
const fields={
  issue:choice(issues),actor:choice(roles),affected:choice(roles),
  continuity:choice(['continue','new','correct']),source:choice(['text','user','prior','none']),
  quote:{type:'STRING'},aim:choice(aims),fit:choice(['ok','reverse','unclear'])
};
const proof={
  action:{type:'STRING'},reaction:{type:'STRING'},
  channel:choice(['speech','visible','private','past','hypothetical','none']),
  speaker:choice(roles),level:choice(['none','partial','full'])
};
function schema(evaluate){
  const properties=evaluate?{...fields,...proof}:{...fields,requirement:choice(['personal','world','reply','agreement'])};
  return {type:'OBJECT',properties,required:Object.keys(properties)};
}
const norm=s=>typeof s==='string'?s.replace(/…/g,'...').replace(/[\s*"'“”‘’]+/g,''):'';
function quoted(text,s){
  return norm(s).length>=2&&s.length<=80&&norm(text).includes(norm(s));
}
function inspect(raw,input,prior){
  const claim=read(raw);
  const base=clue(input.text);
  const fromText=raw?.source==='text'&&quoted(input.text,raw.quote);
  const fromUser=raw?.source==='user'&&quoted(input.user,raw.quote);
  const privateOnly=/속으로|마음속|혼잣말|상상|회상|착각|꿈속/.test(raw?.quote||'');
  const verified=claim&&(fromText||fromUser)&&!privateOnly;
  const same=prior&&raw?.continuity!=='new';
  let state;
  if(base&&same&&prior.actor==='unknown')state=base;
  else if(same&&prior.actor!=='unknown'&&!(raw?.continuity==='correct'&&fromText&&verified)){
    state=prior;
  }else if(base)state=base;
  else if(verified)state=claim;
  else if(prior&&raw?.continuity!=='new')state=prior;
  else state={issue:claim?.issue||'other',actor:'unknown',affected:'unknown',aim:'other'};
  if(state.actor===state.affected&&state.actor!=='unknown')state={...state,affected:'unknown'};
  return {...state,aim:claim?.aim||prior?.aim||'other'};
}
function incompatible(c,raw,title,criteria,hint=''){
  const task=[title,criteria?.[0],hint].join(' ');
  const assumes=/사과하|사과해|사과하며|해명하|해명해|미안하다고|사정을 설명|이유를? (?:직접 )?(?:설명|말하|밝히)|못한 이유 말하/.test(task);
  if(raw?.fit==='reverse')return true;
  if(c.issue==='silence'&&c.actor==='partner'&&c.affected==='player'){
    if(assumes||['apologize','explain'].includes(c.aim))return true;
  }
  if(['breach','secret','silence'].includes(c.issue)&&c.actor!=='player'&&
     (c.aim==='apologize'||c.aim==='explain'||assumes))return true;
  if(c.issue==='silence'&&c.actor==='player'&&/상대가.{0,12}(?:연락|답장).{0,14}(?:이유|사정)/.test(criteria?.[1]||''))return true;
  return raw?.fit==='unclear'&&c.aim!=='ask';
}
function repair(c){
  const {aim,...goal}=options(c)[0]||clarify();
  return {...goal,context:{...c,aim},corrected:true};
}
function direct(goal,raw,input,prior){
  const c=inspect(raw,input,prior);
  if(incompatible(c,raw,goal.title,goal.criteria,goal.hint)||goal.title&&goal.criteria.length!==2)
    return {...goal,...repair(c)};
  const requirement=read(raw)?.requirement;
  delete c.pendingTopic;
  delete c.requirement;
  return {...goal,context:requirement?{...c,requirement}:c};
}
// A change of subject and the outcome of the old goal can coexist.
function assessOutcome(out,input,context){
  const raw=out.context||{};
  const visible=(text,q)=>quoted(text,q)&&!/(?:속으로|마음속|생각했다|상상했다|라고 회상|꿈속)/.test(q);
  const focus=['candidate','moved'].includes(out.focus)&&visible(input.text,out.focusQuote)?out.focus:'same';
  const actionQuote=raw.action||(out.basis==='self'?out.anchor:'')||'';
  const reactionQuote=raw.reaction||out.anchor||'';
  const hasSelf=visible(input.user,actionQuote);
  const hasObserved=['speech','visible'].includes(raw.channel)&&visible(input.text,reactionQuote);
  const requirement=context.requirement;
  const self=(out.basis==='self'||requirement==='personal')&&hasSelf;
  const observed=(out.basis==='observed'||requirement==='personal')&&hasObserved;
  const prior=Math.max(0,Math.min(95,Number(input.prevProgress)||0));
  const verified=self||observed;
  const supported=requirement==='personal'?verified:
    requirement==='reply'?observed&&raw.speaker==='partner'&&raw.channel==='speech':
    requirement==='agreement'?observed&&raw.speaker==='partner':observed||(!requirement&&self);
  const solved=supported&&out.verdict==='hit'&&raw.level==='full';
  const partialHit=supported&&out.verdict==='hit'&&raw.level==='partial';
  const failed=observed&&out.verdict==='fail'&&
    (!['agreement','reply'].includes(requirement)||raw.speaker==='partner');
  const stayed=out.verdict==='stay'||(out.verdict==='shift'&&focus==='moved');
  const noProgress=stayed&&raw.level==='none';
  const uncertain=!solved&&!failed&&!partialHit&&(!stayed||(!verified&&out.basis!=='none'&&!noProgress));
  const advanced=verified&&!uncertain&&(raw.level==='partial'||partialHit);
  const progress=solved?100:failed?0:advanced?Math.max(prior,partialHit||Number(out.progress)>=75?75:50):prior;
  const result=solved?'solved':failed?'impossible':uncertain?'unknown':progress?'progress':'open';
  const verdict=solved?'hit':failed?'fail':focus==='moved'?'shift':'stay';
  const review={context:{...context,pendingTopic:focus==='candidate'},focus,result,progress,verdict};
  if(focus==='moved'&&out.event?.type==='detour')review.event=null;
  if(!verified||['private','past','hypothetical'].includes(raw.channel)){
    review.stats=[];review.music='keep';
    if(!verified&&out.basis!=='none')review.event=null;
  }
  if(uncertain){
    const why=!['speech','visible'].includes(raw.channel)&&out.basis==='observed'?'channel':
      !verified?'quote':
      ['reply','agreement'].includes(requirement)&&raw.speaker!=='partner'?'speaker':
      requirement==='reply'&&raw.channel!=='speech'?'channel':
      !supported?'basis':
      out.verdict==='hit'&&raw.level!=='full'?'level':'verdict';
    Object.assign(review,{stats:[],event:null,music:'keep',evidenceReason:why,reason:'이번 행동의 결과를 확인하지 못했어요.'});
  }
  if(focus==='moved'&&!solved&&!failed){
    review.reason=uncertain?'이전 결과는 미확인 · 새 장면으로 이어져요.':('“'+out.focusQuote.slice(0,40)+'”');
  }
  return review;
}
function assess(out,input,prior){
  const raw=out.context;
  const c=inspect(raw,input,prior);
  const held=read(prior);
  const reversed=held&&held.actor!=='unknown'&&c.actor!=='unknown'&&
    held.actor!==c.actor&&held.issue===c.issue&&raw?.continuity!=='new';
  if(!(out.focus==='moved'&&quoted(input.text,out.focusQuote))&&(reversed||incompatible(c,raw,input.current,input.criteria))){
    return {...repair(c),verdict:'shift',progress:0,event:null,stats:[],music:'keep',
      reason:'상황에 맞게 목표를 바로잡았어요. 이번 턴은 채점하지 않았어요.'};
  }
  const result={context:c};
  if(['self','observed','none'].includes(out.basis)){
    if(held?.requirement)c.requirement=held.requirement;
    return assessOutcome(out,input,c);
  }
  if(input.criteria.length!==2)return result;
  if(!raw||!read(raw)||!proof.channel.enum.includes(raw.channel)||!roles.includes(raw.speaker)||
     !proof.level.enum.includes(raw.level)||typeof raw.action!=='string'||typeof raw.reaction!=='string'){
    return {...result,verdict:'stay',progress:Math.min(75,Number(input.prevProgress)||0),event:null,
      stats:[],music:'keep',reason:'역할과 반응을 확인하지 못해 진행도를 유지했어요.'};
  }
  const activeAction=quoted(input.user,raw.action)&&
    !(c.issue==='silence'&&c.actor==='partner'&&c.aim==='ask'&&
      /(?:바빴어|미안해|죄송해)/.test(raw.action)&&!/[?？]|왜|무슨|어떻게/.test(raw.action));
  const acted=activeAction||Number(input.prevProgress)>=50;
  const spoken=raw.channel==='speech';
  const publicReply=quoted(input.text,raw.reaction)&&raw.speaker==='partner'&&
    (spoken||raw.channel==='visible')&&!/속으로|마음속|생각했다|상상했다|라고 회상/.test(raw.reaction);
  const needsWords=c.aim==='ask'||/답하|설명|사정|들려|말하|대답/.test(input.criteria[1]);
  const response=publicReply&&(!needsWords||spoken);
  const privateTurn=['private','past','hypothetical'].includes(raw.channel);
  if(privateTurn||!publicReply&&raw.level!=='none')Object.assign(result,{stats:[],event:null,music:'keep'});
  if(out.verdict==='shift')return result;
  if(out.verdict==='fail'&&response)return result;
  const apologyOnly=c.issue==='silence'&&needsWords&&/^(?:정말|진짜|너무)?(?:미안해?|죄송해요|미안하다|미안합니다)[.!…]*$/.test(norm(raw.reaction));
  const satisfied=acted&&response&&!apologyOnly&&raw.level==='full';
  if(out.verdict==='hit'&&satisfied)return result;
  const partial=acted&&response&&!apologyOnly&&['partial','full'].includes(raw.level);
  const progress=!acted?0:partial?75:Math.min(75,Math.max(50,Number(input.prevProgress)||0));
  const adjusted=out.verdict!=='stay'||progress!==Number(out.progress);
  if(adjusted||privateTurn||(!publicReply&&raw.level!=='none')){
    Object.assign(result,{verdict:'stay',progress,event:null,reason:!acted?'아직 내 행동이 확인되지 않았어요.':
      partial?'상대가 일부 답했어요. 아직 확인할 내용이 남았어요.':'내 행동은 확인됐어요. 상대의 직접적인 답을 기다려요.'});
  }
  return result;
}
module.exports={schema,read,direct,assess};
