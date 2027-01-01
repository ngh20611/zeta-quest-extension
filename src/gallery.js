// Room-specific collection. One reusable WebGL viewport; thumbnails use packaged renders.
(function(ZQ){
  ZQ.showShelf=function(cards,openCard,{sample=false,selected=0}={}){
    const host=document.createElement('div');
    host.id='zq-gallery';
    const root=host.attachShadow({mode:'open'});
    root.innerHTML=`<style>
      :host{all:initial;font:15px/1.5 "Pretendard","Malgun Gothic",sans-serif;color:#fff}
      *{box-sizing:border-box}dialog{padding:0;color:inherit;width:min(850px,94vw);max-height:90dvh;background:#12111c;border:1px solid #ffffff26;border-radius:25px;box-shadow:0 35px 120px #000a}
      dialog::backdrop{background:#080711cb;backdrop-filter:blur(8px)}
      header{display:flex;justify-content:space-between;align-items:center;padding:23px 28px;border-bottom:1px solid #ffffff17}
      small{color:#eac992;font-size:11px;letter-spacing:2px;font-weight:700}
      h2{font-size:23px;margin:4px 0 0;letter-spacing:-.8px}button{font:inherit;color:inherit;cursor:pointer;border:1px solid #ffffff20;background:#ffffff07;border-radius:12px;padding:9px 15px}
      button:hover,button:focus-visible{background:#ffffff14;outline:1px solid #ffe1a3}
      section{display:grid;grid-template-columns:1fr 1.14fr}
      article{text-align:center;min-width:0;padding:22px;background:radial-gradient(ellipse at 50% 41%,#524069,#221e33 52%,#151423 80%)}
      figure{margin:0;position:relative;touch-action:pan-y;cursor:grab}
      figure:after{content:"";position:absolute;bottom:3%;left:20%;right:20%;height:8%;border-radius:50%;border:1px solid #f8d5a99e;box-shadow:0 4px #2b2339,0 6px #9d7e59,0 9px 32px #ffc97d44;background:#fff1cb16}
      canvas,figure img{width:100%;max-width:280px;aspect-ratio:1;display:block;margin:auto}
      h3{margin:7px 0 18px;word-break:keep-all;font-size:19px}
      article button{background:#f6dfb4;color:#24172c;font-weight:750}article button:hover{background:#fff0ca}
      aside{padding:21px;max-height:480px;overflow:auto}p{margin:0 0 15px;color:#c2bdce;font-size:13px}
      nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
      nav button{padding:9px 5px;background:linear-gradient(160deg,#28253a,#181623);font-size:12px;word-break:keep-all;display:flex;flex-direction:column;align-items:center;gap:7px}
      nav button[aria-pressed=true]{border-color:#ecc98a;background:linear-gradient(160deg,#534164,#2f2734)}
      nav img{width:85%;aspect-ratio:1;filter:drop-shadow(0 6px 8px #0006)}nav small{font-size:10px}
      @media(max-width:640px){section{display:block}header{padding:16px}aside{max-height:32dvh;padding:13px}article{padding:10px}canvas,figure img{width:155px}figure{max-width:200px;margin:auto}h3{margin:3px 0 9px;font-size:16px}h2{font-size:19px}}
      nav button{transition:transform .2s,border-color .2s}
      nav button:hover{transform:translateY(-2px)}
      .hint{margin:4px 0 12px;color:#dad2e8;font-size:12px}
      </style><dialog aria-label="대화 트로피 전시실"><header><div><small>ZETA QUEST　 /　 COLLECTION</small><h2>${sample?'트로피 전시실 미리보기':'이 대화에서 얻은 트로피'}</h2></div><button>닫기</button></header>
      <section><article><figure></figure><small></small><h3></h3><button>포토카드 열기</button></article>
      <aside><p></p><nav></nav></aside></section></dialog>`;
    document.body.append(host);
    const get=q=>root.querySelector(q),dialog=get('dialog'),figure=get('figure'),nav=get('nav');
    let view,index,frame,angle=0,drag=null;
    const hint=document.createElement('div');
    hint.className='hint';
    figure.after(hint);
    const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    function dispose(){cancelAnimationFrame(frame);view?.dispose();view=null;host.remove();}
    function draw(t){if(!view)return;view.draw(reduced?0:t/1000,angle);if(!reduced)frame=requestAnimationFrame(draw);}
    function select(i){
      const card=cards[i],{id,palette}=card.ornament;
      index=i;angle=0;
      get('article small').textContent='NO. '+String(cards.length-i).padStart(2,'0')+'　·　'+(ZQ.chapterModels?.[id] || ZQ.ornaments[id]);
      get('h3').textContent=card.quest.title;
      [...nav.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
      cancelAnimationFrame(frame);
      try{
        if(view)view.swap(id,false,palette);
        else view=ZQ.createRelic(id,false,palette,512);
        figure.replaceChildren(view.canvas);draw(performance.now());
      }catch{view?.dispose();view=null;figure.replaceChildren(nav.children[i].querySelector('img').cloneNode());}
      hint.textContent=view?'좌우로 드래그해 돌려보세요':'';
    }
    get('p').textContent='장식 '+new Set(cards.map(c=>c.ornament.id)).size+'종　·　포토카드 '+cards.length+'장'+(sample?'　 /　 예시 기록':'');
    cards.forEach((card,i)=>{
      const btn=document.createElement('button'),image=document.createElement('img'),label=document.createElement('small');
      label.textContent=String(cards.length-i).padStart(2,'0');
      const path='assets/'+card.ornament.id+'.webp';
      image.src=window.chrome?.runtime?.getURL?.(path)||'../'+path;
      image.alt='';image.loading='lazy';
      btn.append(label,image,card.quest.title);btn.onclick=()=>select(i);nav.append(btn);
    });
    figure.onpointerdown=e=>{drag=e.clientX;figure.setPointerCapture(e.pointerId);};
    figure.onlostpointercapture=()=>drag=null;
    figure.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.018;drag=e.clientX;if(reduced)draw(0);}};
    get('header button').onclick=dispose;
    dialog.oncancel=dispose;
    get('article button').onclick=()=>{dispose();openCard(cards[index],index);};
    dialog.showModal();select(selected);
    nav.children[selected].scrollIntoView({block:'nearest'});
    return dispose;
  };
})(window.ZetaQuest);
