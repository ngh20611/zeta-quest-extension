'use strict';
const fs=require('node:fs'),path=require('node:path');
require('../src/story-manager.js');
const {props}=globalThis.ZetaQuest.storyManager;
const read=name=>fs.readFileSync(path.join(__dirname,name+'.md'),'utf8');
const common=read('scene-brief').trim();
const director=read('director-brief').trim();
const evaluator=read('evaluator-brief').trim();
const legacy=read('scene-context')+'\n';
const fullDirector=legacy+read('scene-director');
const fullEvaluator=legacy+read('scene-evaluator');
const THEMES_GUIDE='테마: tsundere(혐관·츤데레)|obsession(집착·피폐·질투)|ropan(로판·황실·궁정)|adventure(판타지·모험·헌터)|mystery(추리·비밀·킬러·범죄)|friends(우정·학원·유쾌한 소동·티키타카)|rival(경쟁·스포츠·승부)|repair(오해·화해·재회)|romance(연애·설렘·일상)|work(직장·오피스·협업)|family(가족·일상)|lantern(위로·치유·따뜻함)|compass(탐험·방향찾기)|voyage(여행·공항·이동)|nova(우주·SF)|stage(공연·아이돌·음악)|nocturne(괴담·공포·스릴러)|custom(일반 자유대화)';
const version='q04-1';

// Theme is a tie breaker. Each row is [parent pattern, scene cue, suggested approach].
const themes={
  tsundere:['혐관·츤데레','관계 선택 추리'],obsession:['집착·질투','선택 관계 전략'],
  ropan:['로판·황실','협상 선택 추리'],adventure:['판타지·모험','전략 협동 실행'],
  mystery:['추리·비밀','추리 전략 협상'],friends:['청춘·우정','관계 협동 창의'],
  rival:['경쟁·스포츠','전략 선택 실행'],repair:['오해·화해','관계 협상 실행'],
  romance:['연애·일상','관계 창의 선택'],work:['직장·업무','협상 협동 전략'],
  family:['가족·일상','관계 선택 협동'],lantern:['위로·치유','관계 선택 실행'],
  compass:['탐험·방향','추리 전략 선택'],voyage:['여행·이동','전략 창의 협동'],
  nova:['우주·SF','전략 협동 추리'],stage:['무대·공연','창의 협동 실행'],
  nocturne:['괴담·스릴러','추리 전략 협동'],custom:['자유 장면','선택 협동 실행']
};
const patterns=[
  ['관계',/못 들은 척|듣지 못한 척|소외|말을 끊|외면|중얼거/,'묻힌 의견을 대화에 연결'],
  ['관계',/오해|잘못 알|억울/,'서로 다른 해석 확인'],
  ['관계',/신뢰|의심하|경계하/,'행동으로 신뢰 쌓기'],
  ['관계',/다투|갈등|화해|사과/,'갈등 뒤 다음 행동 합의'],
  ['협상',/시간을 맞|일정|약속 시간|언제 만/,'가능한 시간 조율'],
  ['협상',/거래|대가|가격|계약/,'서로 받아들일 조건 찾기'],
  ['협상',/동맹|휴전|협정/,'공동 이익으로 협력안 마련'],
  ['협상',/의견이 갈|타협|반대하/,'다른 선호의 접점 찾기'],
  ['추리',/사라졌|분실|잃어버|도난|없어졌/,'마지막 위치와 흔적 대조'],
  ['추리',/증언|목격|알리바이|모순/,'공개된 증언 교차 확인'],
  ['추리',/기억|회상|떠올리/,'기억과 남은 단서 연결'],
  ['추리',/비밀|의도|정체|진실/,'추측을 검증할 근거 찾기'],
  ['전략',/폭우|위험|붕괴|침수|대피|화재/,'위험을 줄일 경로 확보'],
  ['전략',/부족|산소|식량|남은 물자/,'한정된 자원 배분'],
  ['전략',/고장|오작동|장비|두절/,'대체 수단으로 기능 회복'],
  ['전략',/승부|시합|상대 팀|맞대결/,'상대의 강점에 대응'],
  ['창의',/사진|카메라|셀카/,'함께 남길 장면 연출'],
  ['창의',/공연|무대|안무/,'다른 아이디어를 한 무대에 반영'],
  ['창의',/놀이|축제|파티/,'참여할 수 있는 놀이 만들기'],
  ['창의',/선물|기념일|생일/,'상대가 드러낸 취향을 반영'],
  ['선택',/거절|부담|싫어|거리 두/,'서로의 경계를 존중할 방법 선택'],
  ['선택',/우선|둘 중|포기|동시에/,'양립하기 어려운 목적 조율'],
  ['선택',/책임|대신|맡아/,'책임 범위와 대가 결정'],
  ['선택',/망설|고민|결정/,'선택의 결과에 대응'],
  ['협동',/역할|분담|한 팀|팀원/,'강점에 맞게 역할 나누기'],
  ['협동',/구조|도와|일행|동료/,'공동으로 난관 해결'],
  ['협동',/셋이|다 같이|다 함께|모두/,'다른 의견을 모아 공동 활동 성사'],
  ['협동',/탐색|수색|조사/,'나누어 확인한 정보 종합'],
  ['실행',/약속했|전달|건네기로/,'이미 정한 약속 이행'],
  ['실행',/마감|기한|막차|시간이 없/,'기한 안에 핵심 일 마무리'],
  ['실행',/실패|다시 도전|재도전/,'이전 실패를 다른 방법으로 극복'],
  ['실행',/출발|여정|도착지|목적지/,'계획을 실제 이동으로 연결']
];
const evidence={
  personal:'본인 표현·결정 자체가 목적일 때만 self로 달성 가능. 타인의 동의까지 대신 쓰지 않는다.',
  reply:'당사자 발언만 인정한다. 이유를 물었다면 사과만으로는 none, 모호한 설명은 partial, 구체적 경위는 full.',
  agreement:'당사자의 공개된 동의나 명확한 수락 행동 필수. 혼자 한 제안, 제삼자의 대답은 제외한다.',
  world:'대상·소유자·장소를 대조하고 text에서 결과를 확인한다. 시도와 실제 변화는 구별한다.'
};
const details={
  coffee:'커피를 마시자는 제안, 준비한 컵은 이행이 아니다. 함께 마셔야 완결.',
  letter:'역에서 편지를 전한다면 기차표보다 편지 전달이 핵심이다.',
  ticket:'승차권·탑승 자체가 목적일 때만 선택한다.',
  photo:'촬영·사진 속 기억이 중심일 때만 선택한다. 포즈만 정하면 촬영 전이다.',
  vow:'실제 반지가 있어야 한다. 약속 자체는 반지가 아니다.',
  thread:'인연의 단절과 재회',bloom:'속마음을 털어놓음',binary:'서로 가까워짐',
  mended:'불화 뒤 화해는 재회보다 우선',glasswing:'두려움을 극복하고 독립함',
  sands:'기한이 있는 기다림',beacon:'절망 속 희망을 되찾음'
};
const propGuide=Object.entries(props).map(([id,p])=>id+'='+p.name).join(', ');
const themeApproach={
  관계:'인물의 반응을 살펴 관계 조율',선택:'상충하는 목적과 대가 비교',
  협동:'서로 다른 역할을 살린 공동 해결',추리:'공개 단서로 가설 검증',
  협상:'각자의 제약을 만족할 합의',전략:'가용 수단으로 제약 해결',
  창의:'다른 아이디어를 결합',실행:'확정한 일을 실제로 완수'
};
const themeGuide=Object.entries(themes).map(([id,[name]])=>id+'='+name).join(', ');
function codes(theme,prop){
  return {theme:typeof theme==='string'&&Object.hasOwn(themes,theme)?theme:null,
    prop:typeof prop==='string'&&Object.hasOwn(props,prop)?prop:null};
}
function shortlist({theme,focus='',text='',user='',memory='',recent=[]}){
  const preferred=Object.hasOwn(themes,theme)?themes[theme][1].split(' '):[];
  // A new incident outranks the activity or object that was present before it.
  const incident=/사라졌|분실|도난|없어졌|잃어버|폭우|화재|붕괴|대피|고장|오작동/;
  const ranked=patterns.map(([type,re,label],id)=>{
    // Use the strongest source only, even if its quote also occurs in the reply.
    const strength=re.test(focus)?12:re.test(text)||re.test(user)?8:!focus&&re.test(memory)?4:0;
    const index=preferred.indexOf(type);
    const bonus=index<0?0:3-index;
    const signal=(re.exec(focus)||re.exec(text)||re.exec(user))?.[0];
    const urgency=signal&&incident.test(signal)?6:0;
    return {id,type,label,strength,score:strength+urgency+bonus-(recent.slice(-2).includes(type)?2:0)};
  }).sort((a,b)=>b.score-a.score);
  const selected=[];
  for(const row of ranked){
    if(!row.strength||selected.some(x=>x.type===row.type))continue;
    selected.push(row);
    if(selected.length===3)break;
  }
  return selected;
}
function build(mode,opts={},enabled=process.env.ZETA_PROMPT_ROUTER!=='0'){
  const {theme,prop}=codes(opts.theme,opts.prop);
  if(!enabled)return {system:mode==='evaluator'?fullEvaluator:fullDirector+'\n'+THEMES_GUIDE,ids:['legacy']};
  const blocks=[common],ids=[version,mode];
  if(mode==='evaluator'){
    blocks.push(evaluator,propGuide);
    const requirement=opts.requirement;
    if(typeof requirement==='string'&&Object.hasOwn(evidence,requirement)){
      blocks.push(evidence[requirement]);ids.push(requirement);
    }else blocks.push('개인 행동만 self 허용. 동의·대답·상태 변화는 당사자나 실제 결과로 확인.');
    if(prop)blocks.push('진행 중인 소재 '+prop+'. 같은 선택을 이어가는 경우만 유지.');
    const scene=[opts.text,opts.user,opts.current].join(' ');
    const active=new Set(prop?[prop]:[]);
    for(const [id,p] of Object.entries(props))if(p.evidence.test(scene))active.add(id);
    for(const id of [...active].slice(0,3)){
      ids.push(id);
      blocks.push(id+' · '+(details[id]||props[id].name+' 자체가 실제 사건의 중심인지 확인.'));
    }
  }else{
    blocks.push(director);
    if(!theme||!opts.confirmed)blocks.push(themeGuide);
    if(theme){
      ids.push(theme);
      blocks.push((opts.confirmed?'기존 테마 유지 ':'입장 시 추정 ')+theme+' · '+themes[theme][0]+'. 사건의 근거가 우선이다.');
    }
    const selected=shortlist({...opts,theme});
    if(theme&&selected.length){
      for(const type of themes[theme][1].split(' ')){
        if(selected.length>=3)break;
        if(!selected.some(row=>row.type===type)&&!opts.recent?.slice(-2).includes(type)){
          selected.push({id:'-'+type,type,label:themeApproach[type]+' (근거가 있을 때만)'});
        }
      }
    }
    for(const row of selected){
      ids.push('p'+row.id);
      blocks.push(row.type+' · '+row.label);
    }
    if(!selected.length)blocks.push('공개된 미해결 문제에서 판단할 지점을 찾는다. 근거가 없으면 보류한다.');
  }
  return {system:blocks.join('\n'),ids};
}
module.exports={build,codes,version,shortlist,themes,patterns};
