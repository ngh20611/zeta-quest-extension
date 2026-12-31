const assert=require('node:assert/strict'),fs=require('node:fs'),{Readable}=require('node:stream');
fs.mkdirSync('dist',{recursive:true});
const folder=fs.mkdtempSync('dist/test-opening-'),create=require('./gemini.cjs');
let calls=0;
const mock=async(_,opts)=>{
 assert.ok(!opts.body.includes('private@example.org'));
 assert.ok(!opts.body.includes('010-1234-5678'));
 calls++;
 return {ok:true,json:async()=>({usageMetadata:{promptTokenCount:707,candidatesTokenCount:56,thoughtsTokenCount:9},candidates:[{content:{parts:[{text:JSON.stringify({id:'seating',verdict:'next',music:'keep',memory:'공항',anchor:'좌석'})}]}}]})};
};
const query=async (key,text='공항 좌석 private@example.org 010-1234-5678')=>{
 const access=require('./local-policy.cjs').issue();
 const server=create('test',mock,folder,access);
 const req=Readable.from([JSON.stringify({text,kind:'opening',openingKey:key.repeat(64)})]);
 Object.assign(req,{method:'POST',url:'/scene',headers:{...access.headers,origin:'chrome-extension://'+'a'.repeat(32),host:'127.0.0.1:17841','content-type':'application/json'}});
 let response;
 await server.listeners('request')[0](req,{writeHead(n){assert.equal(n,200);return this},end(s){response=JSON.parse(s)}});
 return response;
};
(async()=>{
 assert.equal((await query('e')).output,65);
 const repeat=await query('e');
 assert.equal(repeat.cached,true);assert.equal(repeat.input,0);assert.equal(calls,1);
 await query('e','새 좌석');await query('f');assert.equal(calls,3);
 assert.ok(!fs.readFileSync(folder+'/opening-cache.local.json','utf8').includes('좌석'));
 console.log('Persistent cache, input changes and usage OK');
})();