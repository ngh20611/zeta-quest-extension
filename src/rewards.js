(function(root){
'use strict';
const ZQ=root.ZetaQuest=root.ZetaQuest||{};
ZQ.rewards={
 collect(data,roomId,shot,title,buildShare){
 const {room,quest,ornament}=shot;
 const {mvpTurn,known,affection,tension,turnsUsed}=room;
 if(room.arc && (room.arc.status!=='cleared'||data.shelves[roomId]?.some(item=>item.chapterId===room.arc.id)))return;
 const card={ornament,design:shot.design,quest:{id:quest.id,origin:quest.origin,sceneScore:quest.sceneScore,title,genre:quest.genre,theme:quest.theme,beats:quest.beats?[]:null},room:{status:'cleared',progress:100,mvpTurn,known,affection,tension,turnsUsed}};
 if(room.arc){
   card.chapterId=room.arc.id;
   const prop = ZQ.storyManager.chapterProp(room.arc);
   if (ornament.model === 'auto' && prop?.stage === 3) {
     card.ornament = {...ornament, id:prop.id};
   }
   card.moments=room.arc.marks.map(({turn,label,quote})=>({turn,label,quote}));
 }
 card.shareText=buildShare(card);
 (data.shelves[roomId]??=[]).unshift(card);
 },
 record(data,quest,room){
 const existing=data.achievements.find(a=>a.questId===quest.id);
 const record={questId:quest.id,title:quest.title,genre:quest.genre,bestTurns:existing?Math.min(existing.bestTurns,room.turnsUsed):room.turnsUsed,clearCount:existing?existing.clearCount+1:1,lastMvp:room.mvpTurn?room.mvpTurn.userText:'',clearedAt:new Date().toISOString()};
 if(existing)Object.assign(existing,record);else data.achievements.unshift(record);
 }
};
})(typeof window!=='undefined'?window:globalThis);
