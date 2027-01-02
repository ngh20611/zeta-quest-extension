const assert=require('node:assert/strict'),fs=require('node:fs'),{Readable}=require('node:stream');
fs.mkdirSync('dist',{recursive:true});
let folder=fs.mkdtempSync('dist/test-opening-');
const create=require('./gemini.cjs');
let calls=0;
const mock=async(_,opts)=>{
 assert.ok(!opts.body.includes('private@example.org'));
 assert.ok(!opts.body.includes('010-1234-5678'));
 calls++;
 return {ok:true,json:async()=>({usageMetadata:{promptTokenCount:707,candidatesTokenCount:56,thoughtsTokenCount:9},candidates:[{content:{parts:[{text:JSON.stringify({id:'seating',verdict:'next',music:'keep',memory:'공항',anchor:'좌석'})}]}}]})};
};
const query=async (key,text='공항 좌석 private@example.org 010-1234-5678',request=mock,turn=null)=>{
 const access=require('./local-policy.cjs').issue();
 const server=create('test',request,folder,access);
 const req=Readable.from([JSON.stringify(turn || {text,kind:'opening',openingKey:key.repeat(64)})]);
 Object.assign(req,{method:'POST',url:'/scene',headers:{...access.headers,origin:'chrome-extension://'+'a'.repeat(32),host:'127.0.0.1:17841','content-type':'application/json'}});
 let response;
 await server.listeners('request')[0](req,{writeHead(n){assert.equal(n,200);return this},end(s){response=JSON.parse(s)}});
 return response;
};
(async()=>{
 const first=await query('e');
 assert.equal(first.output,65);
 assert.equal(first.progress,0);
 const repeat=await query('e');
 assert.equal(repeat.cached,true);assert.equal(repeat.input,0);assert.equal(calls,1);
 await query('e','새 좌석');await query('f');assert.equal(calls,3);
 assert.ok(!fs.readFileSync(folder+'/opening-cache.local.json','utf8').includes('좌석'));
 console.log('Persistent cache, input changes and usage OK');
 let attempts=0;
 const hit=await query('a','',async()=>{
   if(++attempts===2)throw Error('next goal timeout');
   const text=JSON.stringify({verdict:'hit',anchor:'같이 앉자',reason:'좌석 합의',memory:'좌석 결정'});
   return {ok:true,json:async()=>({candidates:[{content:{parts:[{text}]}}]})};
 },{kind:'turn',current:'좌석 정하기',text:'같이 앉자!',user:'옆자리 어때?'});
 assert.deepEqual([attempts,hit.verdict,hit.progress,hit.title],[2,'hit',100,'']);
 console.log('Completed verdict survives director timeout OK');
 const requests=[];
 const linked=await query('a','',async(_,opts)=>{
   const req=JSON.parse(opts.body);
   requests.push(JSON.parse(req.contents[0].parts[0].text));
   const out=requests.length===1?{verdict:'hit',anchor:'기다릴게',memory:'승강장',event:{
     type:'choose',ref:2,action:'직접 줄게',label:'막차 전 직접 전달',quote:'기다릴게'
   }}:{title:'역에서 만나기',criteria:['찾아가기','상대가 맞이함'],anchor:'기다릴게'};
   return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(out)}]}}]})};
 },{kind:'turn',current:'약속 정하기',memory:'#2 발견 편지',text:'승강장에서 기다릴게',user:'막차 전에 직접 줄게'});
 assert.equal(linked.event.ref,2);
 assert.equal(requests[1].event.label,'막차 전 직접 전달');
 assert.equal(linked.title,'역에서 만나기');
 console.log('Evaluator and Director share chapter evidence OK');
 const role={issue:'other',actor:'partner',affected:'player',aim:'other'};
 async function evaluate(requirement,user,text,context,extra={}){
   const response={context:{...role,fit:'ok',speaker:'partner',channel:'visible',level:'full',reaction:text,...context},
     basis:'observed',focus:'same',anchor:'없는 근거',memory:'장면',verdict:'hit',progress:100,...extra};
   const request=async(_,opts)=>{
     const body=JSON.parse(opts.body);
     const out=body.generationConfig.responseSchema.properties.verdict?response:
       {title:'출발 시간 정하기',anchor:text,criteria:['시간을 정한다','합의 확인'],context:{...role,requirement:'agreement'}};
     return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(out)}]}}]})};
   };
   return query('a','',request,{kind:'turn',prior:{...role,requirement},current:'이전 목표',criteria:['목적','근거'],user,text});
 }
 const moved={focus:'moved',focusQuote:'함께 길을 나섰다'};
 const both=await evaluate('world','도로 가져왔다','가방을 되찾고 함께 길을 나섰다',{},moved);
 assert.deepEqual([both.verdict,both.focus,both.result,both.context.requirement],['hit','moved','solved','agreement']);
 const shift=await evaluate('world','가자','함께 길을 나섰다',{}, {...moved,verdict:'stay',basis:'none'});
 assert.deepEqual([shift.verdict,shift.result,shift.title],['shift','open','출발 시간 정하기']);
 const proposed=await evaluate('agreement','글쎄','새 경기를 할까?',{level:'none'},{focus:'candidate',focusQuote:'경기를 할까',verdict:'stay'});
 assert.equal(proposed.verdict,'stay');assert.equal(proposed.context.pendingTopic,true);
 const personal=await evaluate('personal','내가 잘못했어','고개를 들었다',{action:'내가 잘못했어',reaction:''},{basis:'self'});
 assert.equal(personal.anchorSource,'user');assert.equal(personal.verdict,'hit');
 for(const [requirement,context,extra] of [
   ['reply',{channel:'private'},{}],['reply',{speaker:'third',channel:'speech'},{}],
   ['agreement',{action:'동의했다'},{basis:'self'}],['world',{channel:'hypothetical'},{}],
   ['world',{reaction:'다른 문장'},{anchor:'눈을 감았다'}]
 ]){
   const r=await evaluate(requirement,'그가 동의했다','눈을 감았다',context,extra);
   assert.equal(r.verdict,'stay');assert.equal(r.result,'unknown');
 }
 const partial=await evaluate('world','문을 밀었다','문이 조금 열렸다',{level:'partial'},{verdict:'stay',progress:75});
 assert.equal(partial.progress,75);
 folder=fs.mkdtempSync('dist/test-evidence-');
 const punct=await evaluate('reply','만나러 왔어','Guest...!! 진짜 너 맞아?',{channel:'speech',reaction:'“Guest…!!”'},{anchor:'진짜 너 맞아?'});
 assert.equal(punct.verdict,'hit');assert.equal(punct.result,'solved');
 const anchorFallback=await evaluate('world','하원을 만난다','하원이 달려왔다',{reaction:''},{anchor:'하원이 달려왔다'});
 assert.equal(anchorFallback.verdict,'hit');assert.equal(anchorFallback.result,'solved');
 const personalObserved=await evaluate('personal','하원을 만난다','하원이 달려왔다',{action:'',reaction:'하원이 달려왔다',channel:'visible'},{basis:'self'});
 assert.equal(personalObserved.verdict,'hit');assert.equal(personalObserved.result,'solved');
 const stayNone=await evaluate('world','잠깐 기다린다','아무 말도 없었다',{channel:'none',level:'none',reaction:''},{verdict:'stay',anchor:'아무 말도 없었다',reason:'아직 반응이 없어요.'});
 assert.equal(stayNone.result,'open');assert.equal(stayNone.reason,'아직 반응이 없어요.');
 const partialHit=await evaluate('world','문을 밀었다','문이 조금 열렸다',{level:'partial'},{verdict:'hit',progress:100,reason:'문이 반쯤 열렸어요.'});
 assert.equal(partialHit.verdict,'stay');assert.equal(partialHit.result,'progress');assert.equal(partialHit.progress,75);assert.equal(partialHit.reason,'문이 반쯤 열렸어요.');
 console.log('Outcome evidence, speaker, topic changes and simultaneous resolution OK');
 folder=fs.mkdtempSync('dist/test-challenges-');
 const critic=require('./challenge-critic.cjs');
 const beach='한 사람이 말을 꺼냈다. 다른 친구는 못 들은 척 고개를 돌렸다.';
 const base={title:'세 사람이 함께 대화할 계기 만들기',criteria:['셋이 대화에 참여한다','소외됐던 친구가 대화에 합류한다'],
   context:{...role,fit:'ok',requirement:'world'},pattern:'관계',anchor:'못 들은 척',choice:'직접 반응할지 주제를 바꿀지 결정',
   alternative:'함께 할 일을 제안한다',constraint:'고개를 돌렸다',hint:'한 사람의 말이 묻혔어요.',extra:'대화에 참여한 사람 수를 살펴봐요.'};
 const routine={...base,title:'다음 일정 듣기',hint:'그럼 언제 어디서 볼까?'};
 const second={...base,title:'다 같이 할 활동 정하기',pattern:'협동',constraint:''};
 const choose=(candidates,history=[])=>critic.select({candidates},{text:beach},null,[],critic.profile(history));
 assert.ok(choose([routine,{...base,title:'다음 일정 조율하기'},{...base,anchor:'없는 장면'}]).deferred);
 assert.ok(choose([{...base,title:'공동 프로필 선택하기'}]).deferred);
 assert.equal(choose([{...base,title:'대화 프로필 고르기'},base]).title,base.title);
 assert.equal(choose([base,second],[{pattern:'관계',easy:false}]).title,second.title);
 assert.equal(choose([base],[{pattern:'전략',easy:true},{pattern:'협동',easy:true}]).challenge.level,'심화');
 assert.equal(choose([base],[{pattern:'전략',easy:true},{pattern:'협동',easy:false}]).challenge.level,'도전');
 assert.equal(critic.profile([{pattern:'bad',easy:false}]),null);
 assert.equal(ZetaQuest.sceneGoals.fallback(beach).id,'include');
 assert.equal(ZetaQuest.sceneGoals.fallback('바닷가에서 일행이 모래를 밟았다.'),undefined);
 assert.equal(ZetaQuest.sceneGoals.fallback('사진을 찍자고 했지만 거절했다.'),undefined);
 const generate=async(_,opts)=>{
   const schema=JSON.parse(opts.body).generationConfig.responseSchema;
   assert.equal(schema.properties.candidates.maxItems,3);
   return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({candidates:[routine,base,second],theme:'friends',memory:'해변'})}]}}]})};
 };
 const chosen=await query('b',beach,generate);
 assert.equal(chosen.title,base.title);
 assert.equal(chosen.challenge.alternatives[0].title,second.title);
 const cached=await query('b',beach,generate);
 assert.equal(cached.cached,true);
 assert.deepEqual(cached.challenge,chosen.challenge);
 console.log('Candidate rejection, adaptation, scene fallback and cached alternatives OK');
 const systems=[];
 const routed=async(_,options)=>{
   const body=JSON.parse(options.body);
   systems.push(body.systemInstruction.parts[0].text);
   const response=body.generationConfig.responseSchema.properties.verdict
     ?{verdict:'stay',basis:'none',context:{...role,fit:'ok'},anchor:'사진',focus:'moved',focusQuote:'카메라가 사라졌다',memory:'분실'}
     :{candidates:[],theme:'friends',memory:'미결'};
   return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(response)}]}}]})};
 };
 const switched=await query('c','',routed,{kind:'turn',sceneTheme:'friends',themeConfirmed:true,chapterProp:'coffee',
   prior:{...role,requirement:'reply'},current:'답변 확인하기',text:'사진을 찍다가 카메라가 사라졌다.'});
 assert.equal(switched.verdict,'shift');
 assert.equal(systems.length,2);
 assert.match(systems[0],/당사자 발언만/);
 assert.match(systems[0],/준비한 컵/);
 assert.match(systems[1],/추리 · 마지막 위치/);
 assert.ok(!systems[1].includes('nova=우주'));
 const other=await query('b',beach,generate,{kind:'opening',sceneTheme:'mystery',text:beach,openingKey:'b'.repeat(64)});
 assert.ok(!other.cached);
 console.log('Turn evidence, routed follow-up and cache isolation OK');
})();
