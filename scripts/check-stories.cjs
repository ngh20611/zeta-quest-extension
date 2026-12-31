const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
for(const name of ['roleplay-parser','scene-goals','themes','rewards','quest-engine'])require('../src/'+name);
const {stories,finales,bridges}=vm.runInNewContext(fs.readFileSync('demo/sandbox.stories.js','utf8')+';({stories,finales,bridges})');
(async()=>{
  for(const [id,story] of Object.entries(stories)){
    const all=[...story.turns,...story.ending];
    for(const i of [0,1])assert.equal(new Set(all.map(pair=>pair[i])).size,all.length,id);
    for(const [branch,expected] of [['turns','cleared'],['guarded','failed']]){
      if(!story[branch].length)continue;
      const engine=new ZetaQuest.QuestEngine();
      await engine.init('test-'+id+branch);
      engine.selectQuest(id);
      for(const [userText,aiText] of story[branch]){
        assert.equal(engine.getSnapshot().room.status,'active',id+' ended early');
        await engine.processTurn({userText,aiText});
      }
      const room=engine.getSnapshot().room;
      console.log(id,branch,room.status,room.beats);
      assert.equal(room.status,expected,id);
      if(expected==='failed'){
        engine.startNextQuest();
        const [userText,aiText]=bridges[id][0];
        await engine.processTurn({userText,aiText});
        assert.equal(engine.getSnapshot().room.status,'cleared','bridge '+id);
      }
    }
  }
  assert.equal(Object.keys(finales).length,3);
})().catch(e=>{console.error(e);process.exitCode=1});
