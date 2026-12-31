// Provider-specific transport and structured response handling.
const ledger=require('./usage-ledger.cjs');
const endpoint='https://generativelanguage.googleapis.com/v1beta/models/'+ledger.model+':generateContent';
const THEMES=['tsundere','obsession','ropan','adventure','mystery','friends','rival','repair','romance','work','family','lantern','compass','voyage','nova','stage','nocturne','custom'];
async function generate(request,key,system,payload,current){
  const response=await request(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(13000),
    headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:payload}]}],
      generationConfig:{responseMimeType:'application/json',responseSchema:{type:'OBJECT',required:['title','hint','theme','verdict','anchor','music','memory','progress'],properties:{title:{type:'STRING'},hint:{type:'STRING'},theme:{type:'STRING',enum:THEMES},music:{type:'STRING',enum:['keep','warm','tense','release']},verdict:{type:'STRING',enum:current?['hit','fail','stay','shift']:['next']},anchor:{type:'STRING'},memory:{type:'STRING'},progress:{type:'INTEGER'}}}}})});
  if(!response.ok){console.warn('[Gemini] HTTP',response.status);return {error:response.status===429?'limit':[400,401,403].includes(response.status)?'config':'service'};}
  const body=await response.json();
  const counts=ledger.measure(body.usageMetadata);
  try{return {out:JSON.parse(body.candidates[0].content.parts.at(-1).text),counts};}
  catch{return {error:'service',counts};}
}
module.exports={endpoint,generate};
