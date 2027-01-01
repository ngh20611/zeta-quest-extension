// Shared by the loopback agent and the extension. Persist only bounded role codes.
(function(root){
  'use strict';
  const roles=['player','partner','third','unknown'];
  const issues=['silence','breach','secret','request','other'];
  const aims=['ask','explain','apologize','express','other'];
  function read(value){
    if(!value || !issues.includes(value.issue)||!roles.includes(value.actor)||
      !roles.includes(value.affected)||!aims.includes(value.aim))return null;
    const state={issue:value.issue,actor:value.actor,affected:value.affected,aim:value.aim};
    if(['personal','world','reply','agreement'].includes(value.requirement))state.requirement=value.requirement;
    if(value.pendingTopic===true)state.pendingTopic=true;
    return state;
  }
  // Only use explicit directional clues from the scene, never the suggested player line.
  function clue(text){
    const s=String(text||'').replace(/\s+/g,' ');
    const player='(?:유저|플레이어|Guest)';
    const silence='(?:답장|연락|답변)(?:을|도|이)?\\s*(?:하지\\s*않|안\\s*(?:하|한|했)|못|없|하지\\s*못)';
    const partner=new RegExp(player+'(?:가|는|이)\\s*연락을?\\s*(?:해도|했지만|보냈지만)[^.!?]{0,24}'+silence,'i').test(s)
      || /(?:네|너의|유저의|플레이어의) (?:문자|연락|메시지)[^.!?]{0,32}(?:답장|답변)(?:을)? (?:못|하지 못)/.test(s)
      || /(?:유저|플레이어)의 (?:메시지|문자)[\s\S]{0,180}(?:답장을? 못했|연락이 (?:아예 )?없었던)/.test(s);
    const self=new RegExp(player+'(?:가|는|이)\\s*(?:[^.!?]{0,16})?'+silence,'i').test(s)
      && !new RegExp(player+'(?:가|는|이)\\s*연락을?\\s*(?:해도|했지만|보냈지만)','i').test(s);
    if(self===partner||/회상|꿈속|상상|라고 착각|라면|인 줄 알/.test(s))return null;
    return {issue:'silence',actor:self?'player':'partner',affected:self?'partner':'player',aim:'other'};
  }
  function goal(title,hint,action,response,aim){
    return {title,hint,criteria:[action,response],aim};
  }
  function options(c){
    if(c?.issue!=='silence')return [];
    if(c.actor==='partner'&&c.affected==='player')return [
      goal('연락이 뜸했던 이유 듣기','“한동안 답이 없어서 걱정했어. 무슨 일 있었어?”','연락이 뜸했던 이유 묻기','상대가 답하지 못한 구체적인 사정 말하기','ask'),
      goal('기다리며 느낀 마음 전하기','답을 기다리면서 어떤 기분이었는지 말해 보세요.','기다리며 느낀 감정 전하기','상대가 내 감정에 답하기','express'),
      goal('앞으로의 연락 방법 정하기','“바쁠 때는 어떻게 연락하면 좋을까?”','연락 방법을 제안하거나 묻기','상대가 구체적인 방법에 동의하거나 제안하기','other'),
      goal('연락을 잠시 쉴 뜻 전하기','혼자 생각할 시간이 필요하다면 그렇게 말해 보세요.','잠시 거리를 두고 싶다고 말하기','상대가 내 의사에 답하기','express')
    ];
    if(c.actor==='player'&&c.affected==='partner')return [
      goal('답장이 늦어진 사정 전하기','연락하기 어려웠던 이유를 내 말로 설명해 보세요.','내가 답하지 못한 이유 말하기','상대가 설명에 답하기','explain'),
      goal('기다린 마음 물어보기','“답이 없어서 어떤 기분이었어?”','기다리며 느낀 감정 묻기','상대가 자기 마음을 이야기하기','ask')
    ];
    return [];
  }
  function clarify(){
    return goal('서로 아는 상황 확인하기','“무슨 일이 있었는지 먼저 들려줄래?”','상대가 겪은 일 묻기','상대가 자신이 겪은 일 말하기','ask');
  }
  (root.ZetaQuest||={}).sceneContext={read,clue,options,clarify,roles,issues,aims};
})(typeof window!=='undefined'?window:globalThis);
