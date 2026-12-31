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
