// usage.log contains provider usage only. No API key or conversation required.
const fs=require('node:fs'),path=require('node:path');
const file=path.join(__dirname,'../usage.log');
const rows=fs.existsSync(file)?fs.readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
const report=[];
for(const kind of ['opening','turn','manual','all']){
 const group=rows.filter(r=>kind==='all'||r.kind===kind);
 const known=group.filter(r=>Number.isFinite(r.usd));
 const sum=k=>known.reduce((a,b)=>a+b[k],0);
 const timed=group.filter(r=>!r.cached&&Number.isFinite(r.ms));
 const avgMs=timed.length?Math.round(timed.reduce((a,b)=>a+b.ms,0)/timed.length):'—';
 report.push({kind,calls:group.filter(r=>!r.cached).length,reused:group.filter(r=>r.cached).length,unknown:group.length-known.length,errors:group.filter(r=>!r.success).length,
   avgMs,input:sum('input'),outputIncludingThinking:sum('output'),thinking:sum('thinking'),
   estimatedUSD:sum('usd').toFixed(6),estimatedKRW:sum('krw').toFixed(2)});
}
console.table(report);
// Per-stage averages use only calls with measured token usage.
const stages=rows.flatMap(row=>(row.stages||[]).map(stage=>({
  ...stage,phase:stage.mode==='evaluator'?'turn':row.kind==='turn'?'next':row.kind,
  version:stage.ids[0]
})));
const groups=new Map();
for(const item of stages){
  const id=item.version+'/'+item.phase;
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(item);
}
if(groups.size)console.table([...groups].map(([route,group])=>{
  const mean=key=>{
    const values=group.map(entry=>entry[key]).filter(Number.isFinite);
    return values.length?Math.round(values.reduce((sum,n)=>sum+n,0)/values.length):'—';
  };
  return {route,calls:group.length,measured:group.filter(row=>Number.isFinite(row.input)).length,
    avgInstructions:mean('chars'),avgInput:mean('input'),avgOutput:mean('output'),avgMs:mean('ms')};
}));
