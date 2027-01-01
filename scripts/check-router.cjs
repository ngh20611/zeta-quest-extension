'use strict';
const assert=require('node:assert/strict');
const router=require('./prompt-router.cjs');
const {props}=globalThis.ZetaQuest.storyManager;
const {build,patterns,themes}=router;
assert.equal(patterns.length,32);
assert.equal(Object.keys(themes).length,18);
const scenes=[
  ['해변 MT','friends','셋이 해변에 왔다. 한 명이 중얼거렸지만 친구는 못 들은 척했다.','agreement',null],
  ['사무실','friends','형사가 내 아침을 가져갔다. 다시 가져와 먹는 모습을 지켜봤다.','world',null],
  ['분실 사건','friends','카메라가 사라졌다. 목격자가 나섰다.','reply','photo'],
  ['약속','romance','함께 커피를 마셨다. 사진에 편지와 기차표도 보였다.','world','coffee'],
  ['위기','nova','산소가 부족하다. 동료의 장비가 고장 났다.','world','beacon'],
  ['역할','repair','어제 왜 답장이 없었는지 물었다.','reply',null],
  ['경계','work','그 부탁은 부담스럽다고 거절했다.','personal',null],
  ['단서 부족',null,'바람이 분다.',null,null]
];
const samples={opening:[],next:[],turn:[]};
for(const [,theme,text,requirement,prop] of scenes){
  const opts={theme,text,requirement,prop};
  const opening=build('director',opts,true);
  const next=build('director',{...opts,confirmed:true},true);
  const turn=build('evaluator',opts,true);
  samples.opening.push(opening.system.length);
  samples.next.push(next.system.length);
  samples.turn.push(turn.system.length);
  assert.ok(opening.system.includes('nova=우주'));
  assert.equal(next.system.includes('nova=우주'),!theme);
  assert.ok(next.ids.filter(id=>/^p(?:-|\d)/.test(id)).length<=3);
  assert.ok(!turn.system.includes('candidates'));
  if(requirement)assert.ok(turn.ids.includes(requirement));
  if(prop)assert.ok(turn.ids.includes(prop));
  for(const word of ['boundary','resolve','action','focusQuote','거절','최소 턴','reverse'])assert.ok(turn.system.includes(word));
}
for(const prop of Object.keys(props)){
  const turn=build('evaluator',{prop,text:'커피와 편지와 사진과 막차'},true);
  assert.ok(turn.ids.includes(prop));
  assert.ok(turn.ids.filter(id=>Object.hasOwn(props,id)).length<=3);
}
for(const theme of Object.keys(themes)){
  const plan=build('director',{theme,confirmed:true,focus:'카메라가 사라졌다',text:'친구가 사진을 찍었다.'},true);
  assert.ok(plan.system.includes('추리 · 마지막 위치'));
  assert.equal(plan.ids[3],'p8');
  assert.ok(!plan.system.includes('nova=우주'));
}
const invalid={theme:'__proto__',prop:'constructor',requirement:'toString',text:'NOT_A_SYSTEM_INSTRUCTION'};
assert.deepEqual(build('director',invalid,true),build('director',{},true));
assert.deepEqual(build('evaluator',invalid,true),build('evaluator',{},true));
assert.ok(!build('evaluator',{text:'바다'},true).system.includes('준비한 컵'));
assert.ok(build('evaluator',{prop:'coffee'},true).system.includes('준비한 컵'));
assert.ok(build('evaluator',{text:'라떼를 마셨다.'},true).ids.includes('coffee'));
assert.ok(build('director',{theme:'friends',text:'바다'},true).system.includes('근거가 없으면 보류'));
assert.equal(router.shortlist({theme:'friends',text:'바다'}).length,0);
for(const [phase,lengths] of Object.entries(samples)){
  const original=build(phase==='turn'?'evaluator':'director',{},false).system.length;
  const mean=lengths.reduce((a,b)=>a+b,0)/lengths.length;
  assert.ok(Math.max(...lengths)<original*0.6);
  console.log(phase,{original,mean:mean.toFixed(1),min:Math.min(...lengths),max:Math.max(...lengths),reduction:(100*(1-mean/original)).toFixed(1)+'%'});
}
console.log('Router: 8 scenes, 18 themes, 32 approaches, 26 props OK');
