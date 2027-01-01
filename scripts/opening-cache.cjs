// The on-disk cache holds identifiers and offsets, never conversation text.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
module.exports=function createOpeningCache(folder){
  const file=path.join(folder,'opening-cache.local.json');
  let entries=new Map(),recent;
  try{entries=new Map(JSON.parse(fs.readFileSync(file,'utf8')));}catch{}
  return {
    key(parts){return createHash('sha256').update(JSON.stringify(parts)).digest('hex');},
    get(key,persistent,ids,text){
      if(recent && recent.until>Date.now() && recent.key===key)return recent.data;
      const entry=persistent && entries.get(key);
      if(entry && (entry.title || ids.includes(entry.id)) && Number.isInteger(entry.offset) && entry.offset>=0 && entry.length>=2 && entry.length<=64){
        return {challenge:entry.challenge,context:entry.context,corrected:entry.corrected,id:entry.id,title:entry.title||'',hint:entry.hint||'',criteria:entry.criteria||[],stats:entry.stats||[],theme:entry.theme||'',progress:entry.progress,music:entry.music,verdict:'next',memory:'',anchor:text.slice(entry.offset,entry.offset+entry.length)};
      }
    },
    set(key,persistent,data,text){
      recent={data,key,until:Date.now()+90000};
      if(!persistent)return;
      const offset=text.indexOf(data.anchor);
      if(offset<0)return;
      const item={id:data.id,offset,length:data.anchor.length,music:data.music};
      if(data.challenge)item.challenge=data.challenge;
      if(data.context)item.context=data.context;
      if(data.corrected)item.corrected=true;
      if(data.title)item.title=data.title;
      if(data.hint)item.hint=data.hint;
      if(data.criteria?.length)item.criteria=data.criteria;
      if(data.stats?.length)item.stats=data.stats;
      if(data.theme)item.theme=data.theme;
      if(Number.isFinite(data.progress))item.progress=data.progress;
      entries.set(key,item);
      if(entries.size>500)entries.delete(entries.keys().next().value);
      try{fs.writeFileSync(file+'.tmp',JSON.stringify([...entries]));fs.renameSync(file+'.tmp',file);}
      catch{console.warn('Opening cache unavailable');}
    }
  };
};
