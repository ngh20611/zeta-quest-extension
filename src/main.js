/**
 * main.js
 * Zeta Quest 엔트리포인트.
 * DomAdapter <-> QuestEngine <-> SoundStage <-> HudUI 를 단방향 데이터 흐름으로 연결한다.
 */
(function (root) {
  'use strict';

  const ZQ = (root.ZetaQuest = root.ZetaQuest || {});

  async function bootstrap() {
    if (root.__ZETA_QUEST_BOOTSTRAPPED__) return;
    root.__ZETA_QUEST_BOOTSTRAPPED__ = true;

    const engine = new ZQ.QuestEngine();
    engine.liveChat = /(^|\.)zeta-ai\.io$/.test(location.hostname);
    const sound = new ZQ.SoundStage();
    const studio = new ZQ.CinematicStudio(() => engine.extendQuest());

    studio.prepareSocketHit = (theme, failed) => sound.prepareSocketHit(theme, failed);
    studio.onEnding = (outcome, snapshot) => sound.playEnding(outcome, snapshot ? sound.scoreFor(snapshot) : sound.score);
    studio.onDismiss = () => sound.stopEnding();
    studio.onSocketHit = () => sound.playSocketHit();


    const coordinator=ZQ.createAiCoordinator(engine,()=>adapter);
    const {meter,account,startScene,judge}=coordinator;
    let gallery;
    const displayShelf=(id,selected=0)=>{
      const cards=engine.data.shelves[id]||[];
      if(!cards.length)return;
      gallery?.();
      gallery=ZQ.showShelf(cards,(card,index)=>studio.openStudio({...card,archive:true},{playCutscene:false,afterClose:()=>displayShelf(id,index)}),{selected});
    };
    const ui = new ZQ.HudUI({
      onSelectQuest: (id) => engine.selectQuest(id),
      onOrnament: (field,value) => engine.setOrnament(field,value),
      onDesign: id => engine.setDesign(id),
      onProfile:()=>adapter.isProfile(),
      onShelf:()=>displayShelf(engine.roomId),
      onChapter:(op,id)=>{
        if(op==='watch'){
          const card=engine.data.shelves[engine.roomId]?.find(x=>x.chapterId===id);
          if(card)studio.openStudio({...card,archive:true},{playCutscene:true,outcome:'cleared'});
          return;
        }
        if(engine.chapterAction(op,id))coordinator.invalidate();
      },
      getMeter:()=>meter,
      getEndingLabel:()=>sound.cues?.[0],
      onToggleAI:()=>{engine.updateSettings({autoAI:!engine.data.settings.autoAI});if(!engine.data.settings.autoAI)coordinator.cancel();else startScene(adapter.getRecentTexts(8),true);},
      onReroll:()=>engine.reroll(),
      onGoal: id=>engine.switchGoal(id),
      getContext:()=>['작품 소개\n'+adapter.description().slice(0,180),'최근 장면\n'+adapter.getRecentTexts(8).join('\n').slice(-900)].join('\n').trim(),
      onListen:outcome=>{
        if(outcome==='stop')return sound.stopEnding();
        if(!engine.getSnapshot().settings.bgmEnabled)engine.updateSettings({bgmEnabled:true});
        sound.playEnding(outcome);
      },
      onAI:async(text,active)=>{
        const room=engine.getRoomState(),turn=room.turnsUsed;
        try{
          const exclude=[...new Set([...(room.recentGoals||[]),...(room.skipped||[]),...(room.aiChosen?[room.target]:[])])].filter(id=>Object.hasOwn(ZQ.sceneGoals.goals,id)).slice(0,8);
          const t0=performance.now();
          const result=await chrome.runtime.sendMessage({type:'zq-scene',text,exclude});
          account('목표 변경',result,Math.round(performance.now()-t0));
          if(!active()||room!==engine.getRoomState()||turn!==room.turnsUsed||engine.pending)return '대화가 바뀌었어요. 최신 장면을 다시 확인해 주세요.';
          if(result?.error)return ({limit:'호출 한도에 도달했어요. 잠시 뒤 다시 시도하세요.',config:'키와 모델 설정을 확인해 주세요.',service:'응답을 확인하지 못했어요. 로컬 추천을 유지해요.'})[result.error]||'PC에서 node scripts/gemini.cjs 를 실행해 주세요.';

          if(result?.deferred)return '지금 장면에는 충분한 단서가 없어요. 대화를 조금 더 이어가세요.';
          if(!engine.applySuggestion(result))return '이미 확인한 장면이거나 사용할 수 없는 목표예요.';
        }catch{return '연결 서버와 확장 프로그램을 확인해 주세요.';}
      },
      onStory: () => engine.followStory(),
      onManual: (reply,user) => {
        adapter._baselineExistingMessages();
        engine.syncStory(reply,user);
      },
      onAuto: () => engine.autoSelect(adapter.getRecentTexts(6),adapter.description()),
      onExtend: () => engine.extendQuest(),
      onNext: () => engine.startNextQuest(),
      onRetry: () => engine.retryQuest(),
      onDemoTurn: () => engine.runDemoTurn(),
      onOpenStudio: (playCutscene, outcome) => {
        const snapshot=engine.getSnapshot();
        if(snapshot.room.story && snapshot.room.lastGoal && !playCutscene){
          const card=engine.data.shelves[engine.roomId]?.[0];
          if(card)return studio.openStudio({...card,archive:true},{playCutscene:false});
          snapshot.quest.title=snapshot.room.lastGoal;
          Object.assign(snapshot.room,{status:'cleared',progress:100,mvpTurn:snapshot.room.goalTurn,turnsUsed:snapshot.room.goalTurn.turnNumber});
          return studio.openStudio(snapshot,{playCutscene:true,outcome:'cleared',preview:true});
        }
        studio.openStudio(snapshot, { playCutscene, outcome, preview: Boolean(outcome) });
      },
      onAddCustomQuest: (payload) => engine.addCustomQuest(payload),
      onToggleBgm: () => {
        const next = !engine.getSnapshot().settings.bgmEnabled;
        engine.updateSettings({ bgmEnabled: next });
      },
      onToggleSfx: () => {
        const next = !engine.getSnapshot().settings.sfxEnabled;
        engine.updateSettings({ sfxEnabled: next });
      },
      onToggleGlow: () => {
        const next = !engine.getSnapshot().settings.glowEnabled;
        engine.updateSettings({ glowEnabled: next });
      }
    });

    studio.onClearClosed = () => ui._showToast('clear');

    let roomEnteredAt=performance.now(), roomReadyRecorded=false, turnSentAt=null;
    const adapter = new ZQ.DomAdapter({
      onUserTurn:text=>{
        if(engine.chapterBlocked())return;
        turnSentAt=performance.now();coordinator.cancel();engine.previewTurn(text);
      },
      onAiTurn:turn=>{
        if(engine.getRoomState().arc&&!engine.pending)return;
        return judge(turn);
      },
      onContext:(texts,description)=>{engine.refreshContext(texts,description);startScene(texts);},
      onRoomChange: (roomId, recentTexts, description) => {
        const last=engine.roomId;
        roomEnteredAt=performance.now();roomReadyRecorded=false;turnSentAt=null;
        coordinator.changeRoom();gallery?.();
        engine.setRoom(roomId, recentTexts, description);
        if(last!==roomId && (adapter.isProfile()||adapter.isCatalogue()))displayShelf(last);
        startScene(recentTexts);
      }
    });

    // 엔진 상태 변화 -> UI 렌더링 & 사운드/무드 & 시네마틱 스튜디오 동기화
    const lastCelebration = new WeakMap();
    engine.subscribe((snapshot, eventType, detail) => {
      if (['room_changed', 'quest_changed', 'quest_extended', 'chapter_started'].includes(eventType)) studio.close(false);
      if (eventType==='turn_processed'||eventType==='player_sent') sound.stopEnding();
      if (adapter.isCatalogue()) {
        ui.host.style.display = 'none';
        sound.setBgmEnabled(false);
        return;
      }
      ui.host.style.display = '';
      if (!snapshot.waiting && !roomReadyRecorded) {
        roomReadyRecorded = true;
        meter.timings.firstReadyMs = Math.round(performance.now() - roomEnteredAt);
      }
      if (turnSentAt !== null && ['turn_processed','story_turn','quest_cleared','quest_failed'].includes(eventType)) {
        meter.timings.lastTurnMs = Math.round(performance.now() - turnSentAt);
        turnSentAt = null;
      }
      if (eventType === 'player_sent') {
        ui.render(snapshot, eventType);
        ui.showChange(snapshot, detail, true);
        return;
      }
      sound.setSfxEnabled(snapshot.settings.sfxEnabled);
      sound.setScene(snapshot);
      const waitingProfile = adapter.isProfile() && !snapshot.room.fromIntro && !snapshot.room.sceneScore;
      sound.setBgmEnabled(!waitingProfile && snapshot.settings.bgmEnabled);

      if(eventType==='story_turn' && detail.outcome){
        const room=engine.getRoomState();
        const turn=room.turnsUsed;
        const {outcome,previous}=detail;
        if(outcome==='cleared'){
          const since=turn-(lastCelebration.get(room) ?? -Infinity);
          if(room.completed>1 && (room.completed%3!==0 || since<6)){
            ui.render(snapshot,eventType);
            studio.showTurnImpact({tone:'trust',label:previous.title,delta:'달성 · 이야기책에 기록'},snapshot.quest.theme);
            return;
          }
          lastCelebration.set(room,turn);
        }
        const result={...snapshot,design:detail.earned.design,ornament:detail.earned.ornament,quest:{...detail.earned.quest,title:previous.title,hints:[previous.hint]},
          room:{...snapshot.room,status:outcome,progress:detail.hit?100:0}};
        studio.openStudio(result,{outcome,afterClose:()=>{
          if(room===engine.getRoomState()&&room.turnsUsed===turn){
            ui.isOpen=true;
            ui.view='main';
            engine.emit('context_changed');
          }
        }});
        return;
      }
      if (eventType==='quest_cleared'||eventType==='quest_failed'){
        const room=engine.getRoomState();
        ui.render(snapshot,eventType);
        studio.openStudio(snapshot,{afterClose:()=>{
          if(room===engine.getRoomState()){
            engine.startNextQuest();
            if(engine.getRoomState()===room){
              if(engine.liveChat)engine.autoSelect(adapter.getRecentTexts(16),adapter.description());
              else studio.onEpilogue?.();
            }
          }
        }});
      } else if (eventType === 'turn_processed') {
        const topSignal = detail?.result?.signals?.[0];
        const gap = snapshot.quest.clearThreshold - snapshot.room.progress;
        const finalTurn = snapshot.turnsLeft === 1;
        const crossed = snapshot.climax && gap + (detail.change?.progress || 0) > 20;
        if (snapshot.quest.beats && detail.change?.progress > 0) {
          sound.playSignal('trust');
          studio.showTurnImpact({branch:true,tone:'branch',label:snapshot.quest.title,delta:snapshot.room.lastCommentary}, snapshot.quest.theme);
        } else if (finalTurn || crossed) {
          sound.playClimaxHeartbeat();
          studio.showTurnImpact(
            { branch:true, label:finalTurn ? '마지막 한 턴' : '마음이 흔들리기 시작했다',
              delta:snapshot.quest.beats ? snapshot.quest.goal : snapshot.quest.secondaryLabel+' '+snapshot.room.progress+'% · 목표까지 '+gap+'%p', tone:'branch' },
            snapshot.quest.theme
          );
        } else {
          sound.playSignal(topSignal?.tone || 'neutral');
          if (topSignal && topSignal.tone !== 'neutral') {
            studio.showTurnImpact(topSignal, snapshot.quest.theme);
          }
        }
      }

      ui.render(snapshot, eventType);
      if (eventType==='story_turn' && detail.hit && snapshot.room.arc?.status==='active') {
        if(snapshot.room.goalUpdate?.result==='solved')sound.playSignal('trust');
        else ui.showGoalComplete(detail.earned);
      }
      if (detail?.change && eventType!=='quest_failed') ui.showChange(snapshot, detail.change, false);
    });

    const initialSnapshot = await engine.init(
      adapter.getCurrentRoomId(),
      adapter.getRecentTexts(6), adapter.description()
    );
    sound.setSfxEnabled(initialSnapshot.settings.sfxEnabled);
    sound.setScene(initialSnapshot);
    const waitingInitialProfile = adapter.isProfile() && !initialSnapshot.room.fromIntro && !initialSnapshot.room.sceneScore;
    sound.setBgmEnabled(!adapter.isCatalogue() && !waitingInitialProfile && initialSnapshot.settings.bgmEnabled);
    ui.host.style.display = adapter.isCatalogue() ? 'none' : '';
    if (!adapter.isCatalogue() && !initialSnapshot.waiting && !roomReadyRecorded) {
      roomReadyRecorded = true;
      meter.timings.firstReadyMs = Math.round(performance.now() - roomEnteredAt);
    }
    ui.render(initialSnapshot, 'init');

    adapter.start();
    startScene(adapter.getRecentTexts(8));

    // 콘솔에서 현재 상태를 확인할 수 있도록 노출
    ZQ.runtime = { engine, sound, studio, ui, adapter, meter };
    document.dispatchEvent(new Event('zeta-quest-ready'));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(typeof window !== 'undefined' ? window : globalThis);
