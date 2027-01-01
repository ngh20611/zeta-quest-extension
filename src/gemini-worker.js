// This file runs only in the extension worker. No session or API key goes to page scripts.
async function query(msg){
  const pair=await fetch(chrome.runtime.getURL('local-pair.json'),{cache:'no-store'});
  if(!pair.ok)return {error:'offline'};
  const token=(await pair.json())['x-zq-session'];
  if(!/^[a-f0-9]{64}$/.test(token))return {error:'offline'};
  const {text,exclude,current,user,memory,openingKey,criteria,prevProgress,stats,prior,history,firstTurn,pattern,sceneTheme,themeConfirmed,chapterProp}=msg;
  const res=await fetch('http://127.0.0.1:17841/scene',{
    method:'POST',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(16000),
    headers:{'Content-Type':'application/json','x-zq-session':token},
    body:JSON.stringify({text,exclude,current,user,memory,openingKey,criteria,prevProgress,stats,prior,history,firstTurn,pattern,sceneTheme,themeConfirmed,chapterProp,kind:current?'turn':memory!==undefined?'opening':'manual'})
  });
  return res.json();
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(sender.id!==chrome.runtime.id || sender.frameId!==0 || !/^https:\/\/(?:[\w-]+\.)*zeta-ai\.io\//i.test(sender.url||'') ||
    msg?.type!=='zq-scene'||typeof msg.text!=='string'||msg.text.length>2400)return;
  query(msg).then(respond).catch(()=>respond({error:'offline'}));
  return true;
});
