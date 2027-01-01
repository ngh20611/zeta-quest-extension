// Authored choices pass through the same chapter reducer as the extension.
(()=>{
  const m=ZetaQuest.storyManager;
  const view=document.querySelector('#view');
  const button=(op,label,main=false)=>'<button data-op="'+op+'" class="'+(main?'primary ':'')+'wide">'+label+'</button>';
  const choices={
    ask:['편지에 왜 답이 없었어?','편지라니? 난 한 통도 못 받았어. 오늘 막차로 떠나는데…','discover','도착하지 않은 편지'],
    promise:['막차 전에 편지를 직접 줄게.','좋아. 막차가 떠나기 전까지 승강장에서 기다릴게.','choose','막차 전 직접 전달'],
    find:['역무실에 먼저 들를게.','여긴 분실물이 없대. 출발 안내 방송이 들린다.','none',''],
    give:['여기, 네게 쓰고 못 보낸 편지야.','그가 편지를 받아 조심스럽게 안주머니에 넣었다.','resolve','마지막 열차에 실린 마음'],
    late:['조금만 더 고쳐 쓰고 갈게.','막차가 떠났다. 전하지 못한 편지만 손에 남았다.','loss','전하지 못한 마음'],
    call:['직접 주는 대신 전화로 읽어 줄까?','좋아. 기차 안에서 네 목소리로 듣고 싶어.','redirect','전화로 편지 읽기'],
    read:['여보세요? 첫 줄부터 읽어 줄게.','마지막 문장까지 들은 그가 “이제야 네 마음을 알겠어.”라고 말했다.','resolve','선로 너머의 목소리']
  };
  let c,rows,stop,opened,model,raf;
  function reset(){
    c=m.create();rows=[];stop=opened=false;
  }
  function draw(){
    cancelAnimationFrame(raf);
    const marks=c.marks.map(x=>'<blockquote>'+x.turn+'턴 · '+x.label+'<br>“'+x.quote+'”</blockquote>').join('');
    let controls='';
    if(stop)controls='이야기를 중단해도 이 화면에 기록이 남아요.'+button('stop','중단 확정')+button('back','돌아가기');
    else if(c.status==='active'){
      const options=!c.ref?['ask']:!c.choice?['promise','call']:c.alternate&&c.marks.at(-1).type!=='redirect'?['call']:c.marks.at(-1).type==='redirect'?['read']:['give','late','call'];
      if(c.choice&&options.length>1&&!rows.some(x=>x==='find'))options.push('find');
      controls='<em>다음 한마디</em>'+options.map((key,i)=>button(key,choices[key][0],!i)).join('')+
        '<footer>'+button('pause','잠시 쉬기')+button('check','그만두기')+'</footer>';
    }else if(c.status==='paused'||c.status==='stopped'){
      controls='<h3>'+(c.status==='paused'?'잠시 쉬는 중':'중단한 이야기')+'</h3>'+button('resume','이어서 하기',true);
    }else if(c.status==='review'){
      controls='<h3>막차가 떠났어요</h3>직접 전할 기회를 놓쳤어요. 여기서 마무리할까요?'+button('confirm','이대로 마무리',true)+button('continue','다른 방법 찾기');
    }else if(c.status==='failed'){
      controls='<div class="line"><em>미달성 · 이야기 카드</em><h2>전하지 못한 마음</h2>“'+c.marks.at(-1).quote+'”</div>';
    }else if(c.status==='cleared'){
      controls=opened?'<div id="stage" tabindex="0" aria-label="기념품 회전"></div>'+button('close','기록으로'):'<em>챕터 완결</em>'+button('watch','기념품 보기',true);
    }
    view.innerHTML='<main><section><header><strong>마지막 열차</strong><small>선택형 예시 · '+rows.length+'턴</small></header><article><p>전역한 날 저녁, 역에서 그를 만났다. 주머니에는 반송된 편지가 들어 있다.</p>'+
      rows.map(key=>'<div class="bubble mine">'+choices[key][0]+'</div><div class="bubble">'+choices[key][1]+'</div>').join('')+
      '</article></section><aside><div class="panel"><small>CHAPTER 01　·　기록 '+c.marks.length+'개</small><h2>'+c.title+'</h2>'+controls+
      (marks?'<details open><summary>이야기 기록</summary>'+marks+'</details>':'')+button('reset','처음부터')+'</div></aside></main>';
    if(opened){
      const id=c.marks.some(x=>x.type==='redirect')?'butterfly':'tsundere';
      const stage=document.querySelector('#stage');
      if(!model)model=ZetaQuest.createRelic(id,false,null,480);
      else model.swap(id,false,null);
      if(!model){stage.innerHTML='<img alt="기념품" src="../assets/'+id+'.webp">';return;}
      stage.append(model.canvas);
      let tilt=0;
      stage.onpointerdown=e=>stage.setPointerCapture(e.pointerId);
      stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId)){tilt+=e.movementX*.02;model.draw(0,tilt)}};
      stage.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){tilt+=e.key==='ArrowLeft'?-.2:.2;model.draw(0,tilt)}};
      function paint(t){model.draw(t/1000,tilt);raf=requestAnimationFrame(paint)}
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)model.draw(0);else paint(0);
    }
  }
  view.onclick=e=>{
    const op=e.target.closest('[data-op]')?.dataset.op;
    if(!op)return;
    if(op==='reset')reset();
    else if(op==='check')stop=true;
    else if(op==='watch'||op==='close')opened=op==='watch';
    else if(Object.hasOwn(choices,op)){
      const [user,text,type,label]=choices[op];
      rows.push(op);
      m.advance(c,{type,label,ref:c.ref,action:user,quote:text},user,text,rows.length);
    }else{
      stop=false;
      if(op==='continue')c.alternate=true;
      m.change(c,op);
    }
    draw();
  };
  reset();draw();
})();
