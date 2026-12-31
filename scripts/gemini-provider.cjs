// Provider-specific transport and structured response handling.
const ledger=require('./usage-ledger.cjs');
const endpoint='https://generativelanguage.googleapis.com/v1beta/models/'+ledger.model+':generateContent';
const THEMES=['tsundere','obsession','ropan','adventure','mystery','friends','rival','repair','romance','work','family','lantern','compass','voyage','nova','stage','nocturne','custom'];
const STAT_ITEM={type:'OBJECT',required:['label','value'],properties:{label:{type:'STRING'},value:{type:'INTEGER'}}};
const DIRECTOR_SCHEMA={type:'OBJECT',required:['title','criteria','hint','theme','stats','anchor','music','memory','progress'],properties:{title:{type:'STRING'},criteria:{type:'ARRAY',items:{type:'STRING'}},hint:{type:'STRING'},theme:{type:'STRING',enum:THEMES},stats:{type:'ARRAY',items:STAT_ITEM},music:{type:'STRING',enum:['keep','warm','tense','release']},anchor:{type:'STRING'},memory:{type:'STRING'},progress:{type:'INTEGER'}}};
const EVALUATOR_SCHEMA={type:'OBJECT',required:['verdict','progress','stats','reason','anchor','music','memory'],properties:{verdict:{type:'STRING',enum:['hit','fail','stay','shift']},progress:{type:'INTEGER'},stats:{type:'ARRAY',items:STAT_ITEM},reason:{type:'STRING'},anchor:{type:'STRING'},music:{type:'STRING',enum:['keep','warm','tense','release']},memory:{type:'STRING'}}};
async function generate(request,key,system,payload,mode='director'){
  const schema=mode==='evaluator'?EVALUATOR_SCHEMA:DIRECTOR_SCHEMA;
  const response=await request(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(13000),
    headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:payload}]}],
      generationConfig:{responseMimeType:'application/json',responseSchema:schema}})});
  if(!response.ok){console.warn('[Gemini] HTTP',response.status);return {error:response.status===429?'limit':[400,401,403].includes(response.status)?'config':'service'};}
  const body=await response.json();
  const counts=ledger.measure(body.usageMetadata);
  try{return {out:JSON.parse(body.candidates[0].content.parts.at(-1).text),counts};}
  catch{return {error:'service',counts};}
}
module.exports={endpoint,generate};
