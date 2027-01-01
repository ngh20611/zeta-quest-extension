(function(root){
'use strict';
const ZQ=root.ZetaQuest=root.ZetaQuest||{};
ZQ.createAiCoordinator=function(engine,getAdapter){
    const meter={requests:0,reused:0,input:0,output:0,thinking:0,unknown:0,lastError:null,history:[],timings:{firstReadyMs:null,openingAiMs:null,turnAiMs:null,manualAiMs:null,lastTurnMs:null}};
    function account(kind,result,ms=null){
      const {cached,input,output,thinking,error}=result||{};
      const known=Number.isFinite(input)&&Number.isFinite(output);
      meter.lastError=error||(!cached&&!known?'offline':null);
      if(cached)meter.reused++;
      if(!cached){
        if(known){
          meter.requests++;meter.input+=input;meter.output+=output;meter.thinking+=thinking||0;
        }else meter.unknown++;
      }
      if(Number.isFinite(ms)){
        if(kind==='입장')meter.timings.openingAiMs=ms;
        else if(kind==='턴 판정')meter.timings.turnAiMs=ms;
        else if(kind==='목표 변경')meter.timings.manualAiMs=ms;
      }
      meter.history.unshift({kind,cached,input,output,thinking,known,ms:Number.isFinite(ms)?ms:null});
      meter.history.length=Math.min(meter.history.length,50);
    }
    function profileBrief(){
      const desc=getAdapter().description().replace(/\s+/g,' ').trim();
      const focus=desc.match(/.{0,24}(?:세계관|길드|공항|우주선|아이돌|폐교|생존|크리스마스|헌터).{0,80}/);
      return desc.length<=180?desc:desc.slice(0,65)+' '+(focus?.[0]||desc.slice(-110));
    }
    let opening, pendingTurn, route=0, opened=false;
    const auto=()=>engine.liveChat && engine.data.settings.autoAI && !engine.chapterBlocked() && !getAdapter().isProfile() && !getAdapter().isCatalogue() && engine.getRoomState().story && root.chrome?.runtime?.id;
    async function decide(room,text,current='',user=''){
      const exclude=[...new Set([...(room.arc?.goals||[]).slice(-5).reverse().map(g=>g.title),...(room.recentGoals||[]),...(room.skipped||[])])].slice(0,8);
      try{
        let openingKey;
        if(!current && root.crypto?.subtle){
          const source=JSON.stringify([getAdapter().workId||'',getAdapter().profileHint||getAdapter().description(),text]);
          const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source));
          openingKey=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
        }
        if(room!==engine.getRoomState()||!auto())return;
        const t0=performance.now();
        const answer=await chrome.runtime.sendMessage({type:'zq-scene',text:text.slice(-900),exclude,current,openingKey,
          sceneTheme:room.aiTheme||room.sceneScore||undefined,
          themeConfirmed:Boolean(room.aiTheme),
          chapterProp:ZQ.storyManager?.chapterProp(room.arc)?.key,
          history:(room.challengeHistory||[]).slice(-5).map(({pattern,easy})=>({pattern,easy})),
          pattern:room.challenge?.pattern,firstTurn:!room.attempts,
          prior:ZQ.sceneContext?.read(room.sceneContext)||undefined,
          criteria:current?(room.aiCriteria||[]):[],prevProgress:current?(room.progress||0):0,stats:current?(room.aiStats||[]):[],
          memory:room.arc?.ref?ZQ.storyManager.brief(room.arc,room.memory):(room.memory||profileBrief()).slice(0,180),user:user.slice(-160)});
        account(current?'턴 판정':'입장',answer,Math.round(performance.now()-t0));
        if(!current&&answer?.deferred)return {deferred:true,verdict:'next',fallbackReason:'no_candidate'};
        const norm=s=>String(s||'').replace(/[\*\s]+/g,' ').trim();
        if(!answer?.anchor||!norm(answer.anchor)||!norm(current&&answer.anchorSource==='user'?user:text).includes(norm(answer.anchor)))return;
        if(!current&&!answer.title&&!Object.hasOwn(ZQ.sceneGoals.goals,answer.id))return;
        if(current?['hit','fail','stay','shift'].includes(answer.verdict):answer.verdict==='next')return answer;
      }catch{meter.lastError='offline';}
    }
    function withFallback(room,answer,text){
      if(ZQ.sceneGoals.profileSetup(answer?.title)){
        answer={...answer,title:'',hint:'',criteria:[],challenge:null,fallbackReason:'profile_setup'};
      }
      if(!answer?.fallbackReason||answer.title)return answer;
      const exclude=[...(room.arc?.goals||[]).slice(-5).map(g=>g.title),room.aiTitle,room.turnsUsed&&!room.aiTitle?room.target:null,...(room.recentGoals||[])];
      const local=ZQ.sceneGoals.fallback(text.slice(-900),exclude);
      const next=local||{title:'다음 장면을 기다리는 중',hint:'',criteria:[],challenge:{source:'waiting'}};
      return {...answer,...next,challenge:{...next.challenge,reason:answer.fallbackReason}};
    }
    function startScene(texts, force=false){
      clearTimeout(opening);
      const room=engine.getRoomState(),epoch=route;
      if(force)opened=false;
      if(opened||!auto()||room.arc||(!force&&room.turnsUsed)||room.picked||room.aiChosen||!texts.length)return;
      opening=setTimeout(async()=>{
        if(epoch!==route||!auto()||engine.pending||room!==engine.getRoomState()||(!force&&room.turnsUsed)||room.picked)return;
        opened=true;
        const target=room.target,answer=await decide(room,texts.slice(-8).join('\n'));
        if(epoch!==route||room!==engine.getRoomState()||room.target!==target||(!force&&room.turnsUsed)||engine.pending||room.picked||!auto())return;
        if(!answer||!engine.applySuggestion(withFallback(room,answer,texts.slice(-8).join('\n')))){room.aiChosen=false;engine.emit('context_changed');}
      },force?10:120);
    }
    async function judge({aiText,userText}){
      if(engine.chapterBlocked())return;
      const room=engine.getRoomState(),epoch=route,target=room.target,aiTitle=room.aiTitle||'';
      const waiting=room.challenge?.source==='waiting';
      const current=waiting?'':aiTitle || ZQ.sceneGoals.goals[target]?.title || target || '';
      if(!auto()||(!current&&!waiting))return engine.processTurn({aiText,userText});
      const finish=answer=>{
        if(pendingTurn!==finish)return;
        pendingTurn=null;
        if(route!==epoch||room!==engine.getRoomState())return;
        const ai=auto()&&room.target===target&&(room.aiTitle||'')===aiTitle?answer:null;
        room.aiChosen=!!ai;
        engine.processTurn({aiText,userText,ai});
      };
      pendingTurn=finish;
      if(engine.pending?.room===room){
        engine.pending.judging=true;
        engine.emit('judging');
      }
      const answer=await decide(room,aiText,current,userText);
      const next=withFallback(room,answer,aiText);
      finish(waiting&&next?{...next,verdict:'shift',reason:'새로운 장면을 확인했어요.'}:next);
    }

    function invalidate(){
      pendingTurn=null;clearTimeout(opening);route++;opened=false;
    }
    return {meter,account,startScene,judge,cancel:()=>pendingTurn?.(),changeRoom:invalidate,invalidate};
};
})(typeof window!=='undefined'?window:globalThis);
