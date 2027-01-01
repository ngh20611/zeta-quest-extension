// The model can propose one event per reply. Only this reducer changes a chapter.
(function(root){
  'use strict';
  const ZQ=root.ZetaQuest ||= {};
  const props = {
    cake: {name:'생일 케이크', model:'cake', evidence:/케이크|케익|cake/i},
    audio: {name:'헤드폰', model:'audio', evidence:/헤드폰|헤드셋|headphones?/i},
    housekey: {name:'집 열쇠', model:'housekey', evidence:/집\s*열쇠|현관\s*열쇠|house key/i},
    mirror: {name:'손거울', model:'mirror', evidence:/손거울|hand mirror/i},
    bear: {name:'테디베어', model:'bear', evidence:/곰\s*인형|테디\s*베어|teddy bear/i},
    dagger: {name:'의식용 단검', model:'dagger', evidence:/단검|dagger/i},
    grimoire: {name:'마도서', model:'grimoire', evidence:/마도서|마법서|마법책|grimoire/i},
    tiara: {name:'티아라', model:'tiara', evidence:/티아라|tiara/i},
    binary: {name:'쌍성', model:'binary', evidence:/우리 사이가 멀|서로.+다가|서로.+가까워|쌍성/i},
    mended: {name:'금이음 도자기', model:'mended', evidence:/금이 간|금이 갔|화해|사과를 받아|깨진 도자기/i},
    glasswing: {name:'유리 나비', model:'glasswing', evidence:/두려움에서 벗어|두려움을 극복|내 힘으로|유리 나비|자유를 찾/i},
    navigator: {name:'여정의 나침반', model:'navigator', evidence:/나침반|compass/i},
    sands: {name:'유리 모래시계', model:'sands', evidence:/모래시계|남은 시간|기다림이 끝|시간이 얼마 없/i},
    beacon: {name:'희망의 랜턴', model:'beacon', evidence:/희망|랜턴|등불|불을 밝혀/i},
    bouquet: {name:'꽃다발', model:'bouquet', evidence:/꽃다발|부케|bouquet/i},
    umbrella: {name:'우산', model:'umbrella', evidence:/우산|umbrella/i},
    vow: {name:'약속의 반지', model:'vow', evidence:/반지|약혼링|결혼링|\bring\b/i},
    watch: {name:'회중시계', model:'watch', evidence:/회중시계|회중 시계|태엽시계|pocket watch/i},
    musicbox: {name:'오르골', model:'musicbox', evidence:/오르골|뮤직박스|music box/i},
    potion: {name:'마법 물약', model:'potion', evidence:/물약|포션|영약|potion/i},
    thread: {name:'붉은 실', model:'thread', evidence:/붉은 실|운명의 실|인연|다시 만나|다시 만났|다시 이어/i},
    bloom: {name:'수정 꽃봉오리', model:'bloom', evidence:/수정 꽃봉오리|마음을 열|마음이 열|마음을 연|속마음을 털어|진심을 털어/i},
    coffee: {name:'커피', model:'morning', evidence:/커피|라떼|아메리카노|에스프레소|coffee|latte/i},
    letter: {name:'편지', model:'letter', evidence:/편지|서신|봉투|손글씨|letter\b/i},
    photo: {name:'사진', model:'photo', evidence:/사진|폴라로이드|앨범|photo/i},
    ticket: {name:'기차표', model:'ticket', evidence:/기차표|승차권|열차표|기차|막차|열차|승강장|train\b/i}
  };
  const types=['none','discover','choose','redirect','resolve','loss','cancel','detour','boundary'];
  const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
  const norm=s=>s.replace(/[\s*]+/g,'');
  const quoted=(text,quote)=>norm(quote).length>=2 && norm(text).includes(norm(quote));
  function validate(raw,user,text){
    if(!types.includes(raw?.type)||raw.type==='none')return null;
    const {type,ref}=raw;
    const label=clean(raw.label,24),quote=clean(raw.quote,60),action=clean(raw.action,48);
    if(!label || !Number.isSafeInteger(ref)||ref<0||!quoted(text,quote))return null;
    if((['choose','redirect','discover','detour'].includes(type)||action)&&!quoted(user,action))return null;
    if(type==='resolve' && /못했|않았|아직|예정|계획|상상|다면|할게|하자|거야|거예요/.test(quote))return null;
    const event = {type,label,ref,quote,action};
    if (Object.hasOwn(props,raw.prop) && ['discover','choose','redirect','resolve'].includes(type)) {
      event.prop = raw.prop;
    }
    return event;
  }
  // Rebuild from accepted marks so cancellation and room restoration agree.
  function chapterProp(c) {
    let current = null;
    let discovery = null;
    for (const mark of c?.marks || []) {
      if (mark.type === 'cancel') {
        current = discovery;
        continue;
      }
      const prop = Object.hasOwn(props,mark.prop) ? props[mark.prop] : null;
      if (!prop || (current?.key !== mark.prop && !prop.evidence.test(mark.action + ' ' + mark.quote))) {
        current = null;
        continue;
      }
      const stage = {discover:1, choose:2, redirect:2, resolve:3}[mark.type];
      if (!stage || (stage === 3 && (current?.key !== mark.prop || current.stage !== 2))) {
        current = null;
        continue;
      }
      current = {key:mark.prop, name:prop.name, stage, id:prop.model + '-' + stage};
      if (stage === 1) discovery = current;
    }
    return current;
  }
  function create(id=1){
    return {id,status:'active',title:'새로운 이야기',marks:[],ref:0,choice:0};
  }
  function brief(c,memory=''){
    if(!c?.ref)return memory.slice(0,80);
    const mark=c.marks.at(-1);
    const prop = chapterProp(c);
    return ('#'+c.ref+' '+(c.choice?'선택':'발견')+' '+c.title+' / '+mark.label+(prop?' ['+prop.name+']':'')+' / '+memory).slice(0,80);
  }
  function advance(c,raw,user,text,turn){
    if(c.status!=='active'||!Number.isSafeInteger(turn)||turn<1||turn<=(c.lastTurn||0))return;
    c.lastTurn=turn;
    const e=validate(raw,user,text);
    if(!e||e.ref!==c.ref)return;
    const mark={...e,turn};
    if(e.type==='boundary'){c.status='paused';c.notice=e.quote;return;}
    if(c.marks.some(m=>norm(m.quote)===norm(e.quote)))return;
    if(e.type==='discover'){
      if(c.ref)return;
      c.title=e.label;
    }else if(!c.ref)return;
    else if(e.type==='detour'||e.type==='loss'){
      if(e.type==='loss'&&!c.choice)return;
      if(c.dismissed===norm(e.quote))return;
      c.candidate=mark;c.status='review';return;
    }else if(e.type==='choose'||e.type==='redirect'){
      if(e.type==='choose'&&c.choice)return;
      c.choice=turn;
    }else if(e.type==='cancel'){
      if(!c.choice)return;
      c.choice=0;
    }else if(e.type==='resolve'){
      if(!c.choice||c.choice!==c.ref||c.marks.length<2)return;
      c.title=e.label;c.status='cleared';
    }
    c.marks.push(mark);c.ref=turn;
    return e.type;
  }
  function change(c,op){
    if(op==='pause'&&c.status==='active')c.status='paused';
    else if(op==='resume'&&['paused','stopped'].includes(c.status)){
      c.status='active';delete c.notice;
    }else if(op==='stop'&&['paused','active','review'].includes(c.status)){
      delete c.candidate;c.status='stopped';
    }else if(c.status==='review'&&op==='continue'){
      c.dismissed=norm(c.candidate.quote);delete c.candidate;c.status='active';
    }else if(c.status==='review'&&op==='confirm'&&c.candidate.type==='loss'){
      c.marks.push(c.candidate);c.title=c.candidate.label;delete c.candidate;c.status='failed';
    }else return false;
    return true;
  }
  ZQ.storyManager={create,brief,validate,advance,change,types,chapterProp,props};
})(globalThis);
