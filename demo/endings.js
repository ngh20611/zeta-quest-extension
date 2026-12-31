document.addEventListener('play',({target})=>{
  for(const audio of document.querySelectorAll('audio')){
    if(audio!==target && !audio.paused)audio.pause();
  }
},true);

const toggle=document.querySelector('#blind');
const note=document.querySelector('#note');
const normal=note.textContent;
const pairs=Array.from(document.querySelectorAll('section'),section=>{
  const tracks=Array.from(section.querySelectorAll('div'),box=>{
    const audio=box.querySelector('audio');
    return {box,audio,label:audio.getAttribute('aria-label'),badge:box.querySelector('b'),title:box.querySelector('b').nextSibling};
  });
  return {section,tracks};
});
toggle.onclick=()=>{
  const blind=toggle.getAttribute('aria-pressed')==='false';
  toggle.setAttribute('aria-pressed',String(blind));
  toggle.textContent=blind?'정답 보기':'제목 가리고 듣기';
  note.textContent=blind?'장면마다 순서를 섞었어요. A와 B를 듣고 어떤 쪽이 성공인지 맞혀 보세요.':normal;
  for(const {section,tracks} of pairs){
    if(blind){
      // Keep audio nodes in place so revealing the answer never interrupts playback.
      if(Math.random()<.5){
        const [a,b]=tracks;
        [a.audio.src,b.audio.src]=[b.audio.src,a.audio.src];
        [a.label,b.label]=[b.label,a.label];
      }
      for(const {audio} of tracks){audio.pause();audio.currentTime=0;}
    }
    tracks.forEach(({audio,label,badge,title},i)=>{
      const side=i?'B':'A';
      badge.textContent=blind?side:side+' · '+label.split(' ')[0];
      title.textContent=blind?'':label.slice(label.indexOf(' ')+1);
      audio.setAttribute('aria-label',section.querySelector('h2').textContent+' '+side+(blind?'':' '+label));
    });
  }
};
