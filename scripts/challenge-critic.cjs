'use strict';
const analyst=require('./context-analyst.cjs');
require('../src/scene-goals.js');
const patterns=['협상','추리','관계','전략','창의','선택','협동','실행'];
const string={type:'STRING'};
const fields={
  context:analyst.schema(false),pattern:{...string,enum:patterns},
  title:string,anchor:string,criteria:{type:'ARRAY',items:string},
  hint:string,extra:string,choice:string,alternative:string,constraint:string
};
const schema={type:'ARRAY',maxItems:3,items:{type:'OBJECT',properties:fields,required:Object.keys(fields)}};
const norm=s=>typeof s==='string'?s.replace(/[\s*.,!?“”"'·]/g,''):'';
function profile(value=[]){
  if(!Array.isArray(value)||value.length>5||value.some(x=>!patterns.includes(x?.pattern)||typeof x.easy!=='boolean'))return null;
  return {recent:value.map(x=>x.pattern),level:value.length>=2&&value.slice(-2).every(x=>x.easy)?'심화':'도전'};
}
function rank(c,text,exclude,pace){
  if(!patterns.includes(c?.pattern)||!analyst.read(c.context)?.requirement||c.context.fit!=='ok')return;
  if(!Array.isArray(c.criteria)||c.criteria.length!==2||
    [c.title,c.anchor,c.hint,c.extra,c.choice,...c.criteria].some(s=>norm(s).length<2||s.length>60))return;
  if(c.title.length>32||c.criteria.some(s=>s.length>40)||exclude.some(t=>norm(t)===norm(c.title)))return;
  if([c.title,c.hint,...c.criteria].some(globalThis.ZetaQuest.sceneGoals.profileSetup))return;
  if(!text.replace(/[\s*]+/g,' ').includes(c.anchor.replace(/[\s*]+/g,' ')))return;
  const scene=norm(text);
  const grounded=s=>norm(s).length>=2&&scene.includes(norm(s));
  if(/일정|약속시간|만날시간/.test(norm(c.title))&&!/일정|약속|만나|시간|내일|주말|다음주|몇시|요일|언제/.test(scene))return;
  if(!grounded(c.anchor))return;
  if(/(?:듣기|묻기|물어보기|인사하기|기다리기|대답하기|말걸기|받아주기|눈마주치기)$/.test(norm(c.title)))return;
  if([c.hint,c.extra].some(s=>/[?？“”]|라고\s*(말|물어)|해\s*줘/.test(s)||norm(s)===norm(c.title)))return;
  if(norm(c.criteria[0])===norm(c.criteria[1])||norm(c.hint)===norm(c.extra))return;
  const varied=norm(c.alternative).length>=3&&norm(c.alternative)!==norm(c.choice);
  const constrained=grounded(c.constraint)&&norm(c.constraint)!==norm(c.anchor);
  const fresh=!pace.recent.slice(-2).includes(c.pattern);
  // Scene evidence, agency, challenge, alternatives, outcome, novelty.
  const agency=norm(c.choice).length>=5&&norm(c.choice)!==norm(c.title)?20:5;
  const outcome=norm(c.criteria[1]).length>=5?10:4;
  const score=25+agency+(constrained?20:12)+(varied?15:0)+outcome+(fresh?10:0);
  if(score<75)return;
  const level=constrained&&pace.level==='심화'?'심화':'도전';
  return {score,priority:score+(level==='심화'?12:0),level};
}
function select(out,input,prior,exclude,pace){
  // Support previously recorded Director responses.
  if(!out||!Object.hasOwn(out,'candidates'))return out;
  const {candidates,...scene}=out;
  const ranked=[];
  for(const c of Array.isArray(candidates)?candidates.slice(0,3):[]){
    const r=rank(c,input.text,exclude,pace);
    if(!r||ranked.some(row=>norm(row.goal.title)===norm(c.title)))continue;
    if(analyst.direct(c,c.context,input,prior).corrected)continue;
    const {title,criteria,hint,context,anchor,pattern,extra}=c;
    const goal={title,criteria,hint,context,anchor,
      challenge:{pattern,extra,level:r.level,score:r.score,source:'director'}};
    ranked.push({goal,priority:r.priority});
  }
  const [best,...rest]=ranked.sort((a,b)=>b.priority-a.priority);
  if(!best)return {...scene,deferred:true};
  const alternatives=rest.map(({goal})=>{
    const {title,hint,criteria,context,challenge}=goal;
    return {title,hint,criteria,challenge,context:analyst.read(context)};
  });
  return {...scene,...best.goal,challenge:{...best.goal.challenge,alternatives}};
}
module.exports={schema,profile,select};
