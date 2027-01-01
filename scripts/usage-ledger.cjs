const fs=require('node:fs'),path=require('node:path');
const model='gemini-3.5-flash-lite';
const prices={input:0.30,output:2.50,exchange:1400};
function measure(usage){
  if(!Number.isFinite(usage?.promptTokenCount)||!Number.isFinite(usage?.candidatesTokenCount))return {};
  const thinking=usage.thoughtsTokenCount||0;
  return {input:usage.promptTokenCount,output:usage.candidatesTokenCount+thinking,thinking};
}
function write(folder,kind,counts,success,cached,ms=null,failure=null,stages=[]){
  const usd=counts.input===undefined?null:(counts.input*prices.input+counts.output*prices.output)/1e6;
  const row={at:new Date().toISOString(),model,kind,success,cached,...counts,prices,usd,krw:usd===null?null:usd*prices.exchange};
  if(stages.length)row.stages=stages;
  if(failure)row.failure=failure;
  if(Number.isFinite(ms))row.ms=Math.round(ms);
  fs.appendFile(path.join(folder,'usage.log'),JSON.stringify(row)+'\n',err=>{if(err)console.warn('Usage log unavailable')});
}
module.exports={measure,write,model};
