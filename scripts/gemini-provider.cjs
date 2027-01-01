// Provider-specific transport and structured response handling.
const ledger=require('./usage-ledger.cjs');
const endpoint='https://generativelanguage.googleapis.com/v1beta/models/'+ledger.model+':generateContent';
const THEMES=['tsundere','obsession','ropan','adventure','mystery','friends','rival','repair','romance','work','family','lantern','compass','voyage','nova','stage','nocturne','custom'];
const STAT_ITEM={type:'OBJECT',required:['label','value'],properties:{label:{type:'STRING'},value:{type:'INTEGER'}}};
const DIRECTOR_SCHEMA={type:'OBJECT',required:['candidates','theme','stats','music','memory'],properties:{
  candidates:require('./challenge-critic.cjs').schema,theme:{type:'STRING',enum:THEMES},
  stats:{type:'ARRAY',items:STAT_ITEM},music:{type:'STRING',enum:['keep','warm','tense','release']},memory:{type:'STRING'}
}};
const EVALUATOR_SCHEMA={type:'OBJECT',required:['verdict','progress','stats','reason','anchor','music','memory'],properties:{verdict:{type:'STRING',enum:['hit','fail','stay','shift']},progress:{type:'INTEGER'},stats:{type:'ARRAY',items:STAT_ITEM},reason:{type:'STRING'},anchor:{type:'STRING'},music:{type:'STRING',enum:['keep','warm','tense','release']},memory:{type:'STRING'}}};
const analyst=require('./context-analyst.cjs');
EVALUATOR_SCHEMA.required.unshift('context','approach');
EVALUATOR_SCHEMA.properties={context:analyst.schema(true),approach:{type:'STRING',enum:['routine','creative','unknown']},...EVALUATOR_SCHEMA.properties};
require('../src/story-manager.js');
EVALUATOR_SCHEMA.required.push('event','basis','focus','focusQuote');
Object.assign(EVALUATOR_SCHEMA.properties,{
  basis:{type:'STRING',enum:['self','observed','none']},
  focus:{type:'STRING',enum:['same','candidate','moved']},
  focusQuote:{type:'STRING'}
});
EVALUATOR_SCHEMA.properties.event={
  type:'OBJECT',required:['type','ref','label','quote','action','prop'],
  properties:{type:{type:'STRING',enum:globalThis.ZetaQuest.storyManager.types},
    prop:{type:'STRING',enum:['none', ...Object.keys(globalThis.ZetaQuest.storyManager.props)]},ref:{type:'INTEGER'},label:{type:'STRING'},quote:{type:'STRING'},action:{type:'STRING'}}
};
async function generate(request,key,system,payload,mode='director',timeoutMs=13000){
  const schema=mode==='evaluator'?EVALUATOR_SCHEMA:DIRECTOR_SCHEMA;
  const response=await request(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(Math.min(13000,timeoutMs)),
    headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:payload}]}],
      generationConfig:{responseMimeType:'application/json',responseSchema:schema}})});
  if(!response.ok){console.warn('[Gemini] HTTP',response.status);return {error:response.status===429?'limit':[400,401,403].includes(response.status)?'config':'service'};}
  const body=await response.json();
  const counts=ledger.measure(body.usageMetadata);
  try{return {out:JSON.parse(body.candidates[0].content.parts.at(-1).text),counts};}
  catch{return {error:'format',counts};}
}
module.exports={endpoint,generate};
