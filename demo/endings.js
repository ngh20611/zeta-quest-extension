const titles={
 tsundere:['비가 그친 교문','빈 우산꽂이'],obsession:['한 걸음 물러서다','닫힌 사무실'],ropan:['북문의 마차','얼어붙은 인장'],
 repair:['두 번째 곡','막차'],romance:['토요일 첫 배','편도 표'],family:['식탁에 켜진 불','식어 버린 저녁'],
 work:['마지막 한 줄','보류된 초안'],friends:['열 초 타이머','비어 있는 자리'],rival:['마지막 슛','버저가 울린 뒤'],
 adventure:['다리 건너편','끊어진 밧줄'],mystery:['발자국의 주인','사라진 이름표'],voyage:['출발 안내','결항'],
 nova:['궤도 진입','교신 두절'],stage:['커튼콜','꺼진 조명'],nocturne:['동이 틀 무렵','복도 끝 발소리'],
 lantern:['창가의 등불','다 타 버린 심지'],compass:['북쪽을 향해','흔들리는 바늘'],custom:['짧은 산책','남은 말']
};
for(const [id,names] of Object.entries(titles)){
 const meta=ZetaQuest.themes.meta[id];
 const row=document.createElement('section');
 row.style.setProperty('--tone',meta.swatch);
 const heading=document.createElement('h2');
 heading.textContent=meta.label;
 row.append(heading);
 names.forEach((name,i)=>{
   const box=document.createElement('div'), badge=document.createElement('b'),audio=document.createElement('audio');
   badge.textContent=i?'실패':'성공';
   audio.controls=true;
   audio.preload='metadata';
   audio.src='../assets/end-'+id+(i?'-loss':'-win')+'.mp3';
   audio.setAttribute('aria-label',badge.textContent+' '+name);
   box.append(badge,name,audio);
   row.append(box);
 });
 document.body.append(row);
}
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
