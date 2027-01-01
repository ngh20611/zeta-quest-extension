// A single transparent stage reused for the reveal, card and export.
(function (ZQ) {
  const T = ZQThree;
  ZQ.chapterModels = {
    'morning-3':'두 잔의 커피', 'letter-3':'봉인 편지',
    'photo-3':'기념사진', 'ticket-3':'기차표',
    'cake-3':'생일 케이크',
    'audio-3':'헤드폰',
    'housekey-3':'집 열쇠',
    'mirror-3':'손거울',
    'bear-3':'테디베어',
    'dagger-3':'의식용 단검',
    'grimoire-3':'마도서',
    'tiara-3':'티아라',
    'binary-3':'쌍성',
    'mended-3':'금이음 도자기',
    'glasswing-3':'유리 나비',
    'navigator-3':'여정의 나침반',
    'sands-3':'유리 모래시계',
    'beacon-3':'희망의 랜턴',
    'bouquet-3':'꽃다발',
    'umbrella-3':'우산',
    'vow-3':'약속의 반지',
    'watch-3':'회중시계',
    'musicbox-3':'오르골',
    'potion-3':'마법 물약',
    'thread-3':'붉은 실',
    'bloom-3':'수정 꽃봉오리'
  };
  const tau = Math.PI * 2;

  ZQ.createCoffeeTable = function() {
    const steam = [];
    const table = new T.Group();
    const group=parent=>{const g=new T.Group();parent.add(g);return g};

    const reactive = color => new T.MeshPhysicalMaterial({color,roughness:.27,clearcoat:.72,clearcoatRoughness:.21});
    const porcelain = reactive(0xe6caa2);
    const teal = reactive(0x155d59);
    const clay = reactive(0x8d5039);
    const brass = new T.MeshStandardMaterial({color:0xb88045,metalness:.84,roughness:.32});
    const coffee = new T.MeshPhysicalMaterial({color:0x381509,roughness:.32,clearcoat:.16,envMapIntensity:.42});
    const crema = new T.MeshStandardMaterial({color:0xb36a37,roughness:.38});
    function put(parent,shape,mat,x=0,y=0,z=0){
      const obj=new T.Mesh(shape,mat);obj.position.set(x,y,z);parent.add(obj);return obj;
    }
    function lathe(parent,points,mat){
      return put(parent,new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),100),mat);
    }
    function line(parent,pts,mat,w){
      const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));
      return put(parent,new T.TubeGeometry(path,56,w,12),mat);
    }
    function rim(parent,r,y,mat,t){
      const part=put(parent,new T.TorusGeometry(r,t,12,100),mat,0,y);
      part.rotation.x=Math.PI/2;
    }
    function cup(glaze, saucer, tall){
      const g=group(table);
      lathe(g,[[0,.015],[.6,.015],[.66,.044],[.82,.073],[.92,.128],[.956,.16],[.947,.187],[.907,.195],[.82,.144],[.58,.094],[0,.094]],saucer);
      rim(g,.89,.176,brass,.008);
      const body=group(g);
      if(tall)body.scale.set(.93,1.09,.93);
      lathe(body,[[0,.095],[.37,.095],[.39,.12],[.39,.19],[.46,.215],[.55,.29],[.63,.42],[.68,.59],[.691,.76],[.69,.91],[.677,.934],[.652,.937],[.633,.916],[.631,.76],[.611,.58],[.565,.43],[.49,.321],[.39,.26],[0,.252]],glaze);
      lathe(body,[[.39,.256],[.49,.324],[.565,.435],[.611,.585],[.631,.76],[.633,.918],[.656,.935]],porcelain);
      rim(body,.663,.931,brass,.012);
      rim(body,.399,.167,clay,.013);
      for(let i=0;i<44;i++){
        const a=tau*i/44;
        line(body,[[.48*Math.cos(a),.237,.48*Math.sin(a)],[.573*Math.cos(a),.339,.573*Math.sin(a)],
          [.64*Math.cos(a),.46,.64*Math.sin(a)],[.677*Math.cos(a),.58,.677*Math.sin(a)]],glaze,.012);
      }
      const handle=group(body);
      line(handle,[[.674,.75,0],[.885,.788,0],[1.02,.661,0],[.983,.49,0],[.831,.381,0],[.56,.33,0]],glaze,.068);
      const fill=group(body);
      put(fill,new T.CylinderGeometry(.615,.613,.022,80),coffee,0,.794);
      rim(fill,.582,.806,crema,.012);
      for(let i=0;i<13;i++){
        const a=i*.48;
        const r=.524+.023*Math.sin(i*4);
        put(fill,new T.SphereGeometry(.014+(i%3)*.005,10,6),crema,Math.cos(a)*r,.803,Math.sin(a)*r).scale.y=.18;
      }
      if(!tall){
        const milk=new T.MeshBasicMaterial({color:0xffebca});
        line(fill,[[0,.809,-.36],[.016,.809,0],[0,.809,.42]],milk,.014);
        for(let i=0;i<6;i++)for(const side of [-1,1]){
          const length=.105+.018*i;
          const leaf=put(fill,new T.SphereGeometry(1,24,12),milk,side*length*.77,.809,-.30+i*.113);
          leaf.scale.set(length,.004,.041);leaf.rotation.y=side*.58;
        }
      }
      for(let j=0;j<2;j++){
        const mist=new T.MeshBasicMaterial({color:0xffecd7,transparent:true,opacity:.15,depthWrite:false});
        const curl=line(fill,[[0,-.12,0],[.045,-.01,.018],[-.065,.15,0],[.024,.29,-.024]],mist,.010);
        curl.position.x=j*.17-.14;curl.scale.y=j?.75:1;
        steam.push({curl,j});
      }
      return {g,fill,handle};
    }
    const first=cup(teal,porcelain,true);
    const second=cup(porcelain,teal,false);
    return {table, first, second, steam};
  };

  function coffeeReward(palette) {
    const model = new T.Group();
    const {table, first, second, steam} = ZQ.createCoffeeTable();
    first.handle.scale.x = -1;
    first.g.position.set(-.79, 0, .47);
    second.g.position.set(.91, 0, -.45);
    first.g.rotation.y = .14;
    second.g.rotation.y = -.12;
    table.scale.setScalar(.61);
    table.position.y = -.38;
    model.add(table);
    if (palette) {
      table.traverse(part => {
        if (part.material?.metalness > .8) part.material.color.setHex(palette[0]);
      });
    }
    model.userData.pose = (ease, seconds) => {
      model.rotation.x += .44;
      model.rotation.y -= .21;
      second.g.position.x = .91 + (1 - ease) * .5;
      for (const {curl, j} of steam) {
        curl.position.y = 1.13 + .04 * Math.sin(seconds * 1.75 + j);
        curl.rotation.z = .14 * Math.sin(seconds * 1.6 + j);
        curl.material.opacity = .15 + .07 * Math.sin(seconds * 2 + j);
      }
    };
    return model;
  };

  // Chapter miniatures share a small set of turned, cast and curved surfaces.
  function miniature(kind,stage,palette){
    const root=new T.Group(), chosen=stage>=2, done=stage===3;
    const finish=(color,metalness=.08,roughness=.31)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
    const gold=finish(palette?.[0]??0xe5a457,.86,.23), pearl=finish(0xffe8c8,.26);
    const navy=finish(0x112240), teal=finish(0x116358), rose=finish(0xa41842);
    const crystal=new T.MeshPhysicalMaterial({color:palette?.[1]??0x77e3e8,metalness:.38,roughness:.12,clearcoat:1,flatShading:true,side:T.DoubleSide});
    const ball=new T.SphereGeometry(1,24,16);
    function add(parent,object,x=0,y=0,z=0){
      parent.add(object);object.position.set(x,y,z);return object;
    }
    const group=(p,...pos)=>add(p,new T.Group(),...pos);
    const cast=(p,geo,m,...pos)=>add(p,new T.Mesh(geo,m),...pos);
    function oval(p,m,x,y,z,r,h=r,d=r){
      const o=cast(p,ball,m,x,y,z);o.scale.set(r,h,d);return o;
    }
    function hoop(p,m,r,w,y=0,z=0,flat=false){
      const o=cast(p,new T.TorusGeometry(r,w,10,72),m,0,y,z);
      if(flat)o.rotation.x=Math.PI/2;
      return o;
    }
    function turn(p,m,profile){
      return cast(p,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),64),m);
    }
    function cord(p,m,r,points){
      const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
      return cast(p,new T.TubeGeometry(path,64,r,10),m);
    }
    function surface(p,m,fn,cols=16,rows=14){
      const g=new T.PlaneGeometry(1,1,cols,rows),a=g.attributes.position;
      for(let i=0;i<a.count;i++)a.setXYZ(i,...fn((i%(cols+1))/cols,Math.floor(i/(cols+1))/rows));
      g.computeVertexNormals();return cast(p,g,m);
    }
    function arc(p,n,r,y,fn){
      for(let i=0;i<n;i++){
        const s=group(p);s.rotation.y=tau*i/n;
        fn(group(s,0,y,r),i);
      }
    }
    function sparkle(p,x,y,z,r,m=gold){
      const s=group(p,x,y,z);
      for(let i=0;i<2;i++){
        const ray=cast(s,new T.OctahedronGeometry(r),m);
        ray.scale.set(.24,i?.74:1,.22);ray.rotation.z=i*Math.PI/2;
      }
    }
    let pitch=.18, roll=-.12, yaw=.12,animate=()=>{};
    if(kind==='bouquet'||kind==='bloom'){
      const bud=kind==='bloom';
      const colors=bud?[crystal,finish(0x7177d6,.48),finish(0xc5edff,.46)]:
        [finish(0xe45465),finish(0xffa19c),finish(0xffd0ad)];
      function flower(p,index,openness){
        oval(p,gold,0,.12,0,.085);
        for(let layer=0;layer<3;layer++){
          arc(p,4+layer*2,.025+layer*.036,0,(base,i)=>{
            const petal=group(base);
            petal.rotation.x=(.12+layer*.5)*openness;
            const mat=colors[(index+layer)%3];
            surface(petal,mat,(u,v)=>{
              const t=u*2-1,w=Math.sin(v*2.5);
              return [t*w*(.133+layer*.044),v*(.39-.07*t*t),.082*w-.077*t*t*w+.054*v**6];
            },bud?4:14,bud?4:12);
            base.parent.rotation.y+=layer*1.4+i*.019;
          });
        }
      }
      if(bud){
        pitch=.34;roll=0;
        turn(root,navy,[[0,-.86],[.44,-.86],[.56,-.78],[.49,-.65],[.3,-.6],[.18,-.39],[0,-.39]]);
        for(const [r,y] of [[.53,-.78],[.48,-.65],[.19,-.4]])hoop(root,gold,r,.027,y,0,true);
        arc(root,9,.15,-.46,s=>{
          oval(s,gold,0,.13,.16,.083,.34,.048).rotation.x=.99;
        });
        const f=group(root,0,-.33);f.scale.setScalar(2.05);
        flower(f,0,[0,.18,.68,1.19][stage]);
        if(done){
          const core=group(root,0,.62);
          cast(core,new T.OctahedronGeometry(.234),gold).scale.y=1.36;
          hoop(core,gold,.34,.012,0,0,true).rotation.x=1.1;
          animate=t=>{core.rotation.y=t*.75;core.position.y=.62+.054*Math.sin(2*t)};
        }
      }else{
        pitch=.61;roll=-.28;
        const wrap=finish(0x255854);
        turn(root,wrap,[[.17,-1.04],[.13,-.53],[.64,.31],[.65,.33],[.59,.34],[.115,-.52],[.15,-1.04]]);
        for(const [r,y] of [[.165,-1.035],[.646,.329],[.15,-.5]])hoop(root,gold,r,.016,y,0,true);
        arc(root,9,.41,.04,(s,i)=>{
          oval(s,i%2?teal:wrap,0,.17,.117,.104,.329,.046).rotation.x=.54;
          if(done)for(let j=0;j<3;j++)oval(s,pearl,.08*j-.09,.48+.055*(j%2),.32,.048);
        });
        flower(group(root,0,.534),1,1);
        arc(root,chosen?6:3,.42,.43,(s,i)=>{
          s.rotation.x=.48;s.scale.setScalar(.83);flower(s,i%3,chosen?1:.5);
        });
        if(done){
          for(const sign of [-1,1]){
            cord(root,rose,.057,[[0,-.45,.22],[sign*.38,-.33,.31],[sign*.4,-.51,.28],[0,-.45,.22]]);
            cord(root,rose,.049,[[0,-.45,.2],[sign*.22,-.7,.23],[sign*.25,-.97,.3]]);
          }
          oval(root,gold,0,-.45,.264,.102);
        }
      }
    }
    if(kind==='umbrella'){
      pitch=.25;roll=-.38;
      const fabric=finish(0x56a8be,.25),light=finish(0xb5e9df,.22);
      const spread=[0,.19,.69,1][stage];
      const height=1.44-.85*spread;
      function point(i,u,v){
        const a=tau*(i+u)/10, r=1.146*spread*v*(1-.048*Math.sin(Math.PI*u));
        return [r*Math.cos(a),.86-height*(v*(1-spread)+v*v*spread)+.068*Math.sin(Math.PI*u)*v**4,r*Math.sin(a)];
      }
      for(let i=0;i<10;i++){
        surface(root,i%2?fabric:light,(u,v)=>point(i,u,v));
        cord(root,gold,.01,[0,.25,.5,.75,1].map(v=>point(i,0,v)));
        cord(root,gold,.014,[0,.25,.5,.75,1].map(u=>point(i,u,1)));
        oval(root,gold,...point(i,0,1),.034);
        if(done)for(let j=0;j<3;j++){
          const [x,y,z]=point(i,.22+j*.24,.55+((i+j)%4)*.12);
          oval(root,crystal,x,y+.012,z,.032);
        }
      }
      cord(root,gold,.025,[[0,1.04,0],[0,-.82,0]]);
      oval(root,gold,0,.904,0,.066,.134,.066);
      cord(root,navy,.062,[[0,-.64,0],[0,-.985,0],[.14,-1.096,0],[.3,-1.04,0],[.33,-.91,0]]);
      oval(root,gold,.33,-.905,0,.067);
      hoop(root,gold,.065,.019,-.68,0,true);
    }
    if(kind==='vow'||kind==='musicbox'){
      const music=kind==='musicbox',shell=music?navy:finish(0x741533);
      yaw=-.31;pitch=.32;roll=0;
      const box=group(root,0,chosen?-.38:-.08);
      box.scale.z=.84;
      turn(box,shell,[[0,-.5],[.65,-.5],[.84,-.4],[.89,-.09],[.87,0],[0,0]]);
      for(const [r,y] of [[.72,-.47],[.88,-.1],[.87,0]])hoop(box,gold,r,.025,y,0,true);
      arc(box,36,.875,-.213,(s,i)=>{if(i%3)oval(s,gold,0,0,0,.022);else sparkle(s,0,0,0,.102)});
      oval(box,gold,0,-.06,.883,.128,.111,.05);
      oval(box,crystal,0,-.06,.93,.066);
      const hinge=group(box,0,.02,-.8);
      hinge.rotation.x=chosen?(done?-1.27:-.91):0;
      const lid=group(hinge,0,0,.8);
      turn(lid,shell,[[0,0],[.87,0],[.878,.14],[.78,.235],[.48,.32],[0,.34]]);
      hoop(lid,gold,.866,.026,.029,0,true);
      hoop(lid,gold,.686,.014,.265,0,true);
      if(music){
        const crown=group(lid,0,.345);crown.rotation.x=-Math.PI/2;
        sparkle(crown,0,0,0,.327);oval(crown,pearl,0,0,.04,.068);
        arc(lid,12,.483,.323,(s,i)=>oval(s,i%3?gold:pearl,0,0,0,i%3?.023:.057));
        arc(box,12,.875,-.209,s=>oval(s,crystal,0,0,.023,.036));
      }else oval(lid,crystal,0,.344,0,.18,.085,.18);
      if(chosen){
        oval(lid,music?teal:pearl,0,0,0,.79,.076,.79);
        hoop(lid,gold,.69,.02,-.042,0,true);
        oval(box,music?teal:shell,0,.01,0,.8,.09,.79);
        if(music){
          const sky=group(box,0,.13);
          turn(sky,gold,[[0,0],[.51,0],[.51,.052],[0,.052]]);
          const moon=new T.Shape();
          moon.moveTo(.16,.38);moon.bezierCurveTo(-.61,.42,-.56,-.55,.22,-.28);
          moon.bezierCurveTo(-.17,-.22,-.22,.2,.16,.38);
          cast(sky,new T.ExtrudeGeometry(moon,{depth:.066,bevelSize:.024,bevelThickness:.022,bevelSegments:4}),gold,0,.418,0);
          if(done){
            sparkle(sky,.124,.48,.055,.163,pearl);sparkle(sky,.298,.695,0,.077);
            sparkle(sky,.382,.29,.08,.105);
            animate=t=>sky.rotation.y=.56*Math.sin(t*1.6);
          }
        }else{
          const band=group(box,0,.348,.1);
          band.rotation.x=-.24;
          hoop(band,gold,.356,.055);
          for(const d of [-1,1]){
            oval(band,gold,d*.143,.39,0,.071,.118,.064).rotation.z=-d*.56;
            if(done)oval(band,pearl,d*.228,.312,.034,.057);
          }
          if(done){
            cast(band,new T.CylinderGeometry(.139,.222,.106,10),crystal,0,.608,0);
            cast(band,new T.CylinderGeometry(.222,.015,.195,10),crystal,0,.458,0);
            hoop(band,gold,.218,.011,.555,0,true);
            for(const side of [-1,1])for(let i=0;i<5;i++){
              const a=side*(.79+i*.17);
              oval(band,pearl,.354*Math.sin(a),.354*Math.cos(a),.05,.028);
            }
            for(const x of [-.14,.14])oval(band,gold,x,.495,.139,.031);
          }
        }
      }
    }
    if(kind==='watch'){
      pitch=.02;roll=.24;yaw=-.21;
      const body=group(root,0,-.12);
      hoop(body,gold,.19,.04,1.068);
      cast(body,new T.CylinderGeometry(.124,.103,.18,16),gold,0,.905);
      oval(body,gold,0,0,0,.894,.894,.179);
      hoop(body,navy,.814,.046,0,.085);
      hoop(body,gold,.775,.028,0,.126);
      const face=document.createElement('canvas');face.width=face.height=768;
      const c=face.getContext('2d');c.translate(384,384);
      const bg=c.createRadialGradient(0,0,10,0,0,385);
      bg.addColorStop(0,'#254461');bg.addColorStop(1,'#090e23');
      c.fillStyle=bg;c.fillRect(-384,-384,768,768);
      c.fillStyle=c.strokeStyle='#ffdb93';c.textAlign='center';c.font='56px Georgia,serif';
      for(let i=0;i<60;i++){
        c.fillRect(-2,-368,i%5?3:6,i%5?12:27);
        if(chosen&&i%5===0)c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-259);
        c.rotate(tau/60);
      }
      for(const r of [214,225,335,376]){c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=3;c.stroke()}
      c.font='italic 36px Georgia,serif';c.fillText('Minuit',0,-97);
      const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;
      cast(body,new T.CircleGeometry(.758,96),new T.MeshBasicMaterial({map}),0,0,.182);
      if(!chosen){
        sparkle(body,0,0,.2,.39);
        hoop(body,gold,.482,.015,0,.2);
      }else{
        const hands=[1.035,-.94].map((angle,i)=>{
          const arm=group(body,0,0,.202+i*.04);
          arm.rotation.z=angle;
          oval(arm,i?pearl:gold,0,.224+i*.06,0,.03,.263+i*.105,.017);
          return arm;
        });
        oval(body,gold,0,0,.266,.067);
        if(done){
          const gear=group(body,0,-.241,.207);
          hoop(gear,gold,.104,.023);
          for(let i=0;i<12;i++){
            const spoke=group(gear);spoke.rotation.z=i*tau/12;
            cast(spoke,new T.BoxGeometry(.027,i%3?.04:.143,.026),gold,0,i%3?.121:.073);
          }
          animate=t=>{hands[1].rotation.z=-.94-t*.1;gear.rotation.z=t*.54};
        }
      }
    }
    if(kind==='potion'){
      roll=.21;
      const glass=finish(0xbdfaff,.22,.16);
      glass.transparent=true;glass.opacity=.26;glass.depthWrite=false;
      const liquid=finish(chosen?0x4430b3:0x125469,.38,.19);
      turn(root,glass,[[0,-.9],[.34,-.87],[.59,-.68],[.727,-.39],[.72,-.11],[.585,.16],[.28,.42],[.248,.56],[.25,.78],[.18,.78],[.18,.5]]);
      const pool=[[0,-.858],[.322,-.832],[.558,-.65],[.679,-.38]];
      if(chosen)pool.push([.673,-.126]);
      if(done)pool.push([.56,.12]);
      const [r,h]=pool.at(-1);
      turn(root,liquid,[...pool,[0,h]]);
      hoop(root,crystal,r,.021,h,0,true);
      turn(root,gold,[[0,.49],[.28,.49],[.299,.54],[.259,.6],[.26,.74],[.326,.79],[.3,.84],[0,.84]]);
      hoop(root,navy,.269,.034,.665,0,true);
      cast(root,new T.OctahedronGeometry(.245,1),crystal,0,.986).scale.y=.88;
      hoop(root,gold,.39,.047,-.844,0,true);
      arc(root,7,.312,-.819,s=>oval(s,gold,0,.124,.175,.057,.26,.029).rotation.x=.81);
      cord(root,gold,.017,[[-.279,.531,0],[-.302,.408,.29],[0,.16,.63],[.315,.403,.29],[.279,.531,0]]);
      sparkle(root,0,.085,.725,.204);oval(root,pearl,0,.085,.72,.047);
      if(done){
        const bubbles=group(root);
        for(let i=0;i<15;i++)oval(bubbles,i%2?pearl:crystal,.384*Math.cos(i*5),.138+.204*(i%5)/5,.33*Math.sin(i*5),.015+i%3*.012);
        animate=t=>{bubbles.rotation.y=t*.34;bubbles.position.y=.036*Math.sin(t*2)};
      }
    }
    if(kind==='thread'){
      pitch=.04;roll=.2;
      const silk=finish(0xd20725,.24,.27);
      for(const side of [-1,1]){
        const loop=group(root,side*(chosen?.352:.58),.133,side*.065);
        loop.rotation.z=side*-.49;
        for(let i=0;i<3;i++){
          const points=Array.from({length:65},(_,j)=>{
            const a=tau*j/64,b=12*a+i*tau/3;
            return [(.366+.038*Math.cos(b))*Math.cos(a),(.56+.038*Math.cos(b))*Math.sin(a),.038*Math.sin(b)];
          });
          cord(loop,i===2?rose:silk,.042,points);
        }
        for(let i=0;i<3;i++)oval(loop,i===1?pearl:gold,side*.366,.105*(i-1),0,i===1?.113:.078);
        const x=side*(chosen?.26:.57);
        cord(root,silk,.039,[[side*(chosen?.077:.33),-.354,0],[x,-.551,.014],[x+side*.072,-.814,0]]);
        oval(root,gold,x+side*.072,-.825,0,.068,.097,.069);
      }
      if(done){
        hoop(root,gold,.193,.034,.119,.17);
        const charm=group(root,0,.119,.19);
        sparkle(charm,0,0,0,.162);oval(charm,pearl,0,0,.03,.052);
        animate=t=>charm.rotation.y=.64*Math.sin(t);
      }
    }
    if(kind==='cake'){
      pitch=.33;roll=0;
      const cream=finish(0xffe1b7), jam=finish(0xb92040);
      turn(root,teal,[[0,-.834],[.74,-.834],[1.05,-.73],[1.068,-.664],[0,-.664]]);
      hoop(root,gold,1.055,.024,-.668,0,true);
      turn(root,cream,[[0,-.66],[.834,-.66],[.834,-.023],[.78,.056],[0,.056]]);
      for(const y of [-.476,-.314])hoop(root,jam,.822,.028,y,0,true);
      arc(root,22,.776,.017,(s,i)=>{
        oval(s,pearl,0,0,0,.133,.071,.106);
        oval(s,pearl,0,-.042,.047,.119,.083+.096*(i%3===0),.039);
      });
      if(chosen){
        arc(root,10,.584,.133,(s,i)=>{
          oval(s,i%2?jam:pearl,0,.05,0,.144,.172,.143);
          if(i%2){
            oval(s,teal,0,.211,0,.089,.023,.094);
            for(const x of [-.049,.049])oval(s,cream,x,.041,.134,.012,.021,.009);
          }
        });
        for(const x of [-.29,0,.29]){
          const y=x===0?.421:.34;
          cast(root,new T.CylinderGeometry(.052,.052,2*y,24),x===0?gold:rose,x,y);
          if(done){
            const flame=oval(root,gold,x,y*2+.133,0,.079,.138,.077);
            flame.material=flame.material.clone();
            flame.material.emissive.setHex(0xff8d25);
            oval(root,pearl,x,y*2+.081,.057,.043,.073,.038);
          }
        }
        if(done)animate=t=>{root.rotation.y+=.09*Math.sin(t*2)};
      }
    }
    if(kind==='audio'){
      roll=-.27;yaw=-.68;
      const leather=finish(0x372538,.03,.66);
      for(const [r,m,w] of [[.926,gold,.049],[.839,leather,.092],[.965,teal,.034]]){
        cord(root,m,w,Array.from({length:29},(_,i)=>{
          const a=i*Math.PI/28;return [Math.cos(a)*r,.069+Math.sin(a)*r,0];
        }));
      }
      for(const d of [-1,1]){
        const driver=group(root,d*.817,-.409);driver.rotation.z=-d*(chosen?.24:.55);
        driver.rotation.y=-d*.18;
        const pad=group(driver);pad.rotation.z=-d*Math.PI/2;
        turn(pad,leather,[[0,-.28],[.327,-.28],[.402,-.21],[.402,-.089],[0,-.073]]);
        hoop(pad,leather,.319,.11,-.253,0,true);
        turn(pad,chosen?teal:navy,[[0,-.13],[.388,-.13],[.421,0],[.39,.106],[.301,.19],[0,.211]]);
        for(const [r,y] of [[.389,-.115],[.406,.067],[.276,.194]])hoop(pad,gold,r,.021,y,0,true);
        if(done){
          const crest=group(pad,0,.223);crest.rotation.x=-Math.PI/2;
          gleamHeadset(crest);
        }
        cord(driver,gold,.033,[[0,.436,0],[0,.353,.24],[0,0,.403]]);
        oval(driver,gold,0,0,.406,.074);
      }
      function gleamHeadset(crest){
        for(let i=-2;i<=2;i++)oval(crest,pearl,i*.071,0,0,.019,.166-.049*Math.abs(i),.015);
      }
      if(done)animate=t=>root.rotation.y+=.29*Math.sin(t);
    }
    if(kind==='housekey'){
      roll=-.49;
      hoop(root,gold,.361,.06,.715);
      const blank=group(root,-.127,.279,.06);
      blank.rotation.z=chosen?-.152:0;
      oval(blank,gold,0,0,0,.339,.321,.067);
      oval(blank,teal,0,0,.052,.275,.251,.039);
      cast(blank,new T.BoxGeometry(.159,1.134,.082),gold,0,-.78);
      for(const [i,w] of [.24,.137,.244,.239].entries())cast(blank,new T.BoxGeometry(w,.11,.076),gold,w/2,-.893-i*.136);
      for(const d of [-1,1])cast(blank,new T.BoxGeometry(.014,.931,.018),navy,.043*d,-.784,.042);
      sparkle(blank,0,0,.11,.172);
      if(chosen){
        const tag=group(root,.251,.468,.168);tag.rotation.z=.41;
        hoop(tag,gold,.115,.023);
        const leather=finish(0x85352c);
        for(const [w,h,z,m] of [[.51,.772,0,gold],[.47,.73,.043,leather]]){
          cast(tag,new T.BoxGeometry(w,h,.062),m,0,-.475,z);
        }
        oval(tag,gold,0,-.167,.091,.046);
        if(done){
          cord(tag,gold,.023,[[-.182,-.49,.105],[0,-.342,.105],[.182,-.49,.105]]);
          cast(tag,new T.BoxGeometry(.268,.22,.031),pearl,0,-.575,.104);
          cast(tag,new T.BoxGeometry(.073,.125,.02),teal,0,-.62,.129);
        }
      }
    }
    if(kind==='mirror'){
      roll=-.29;
      const plate=group(root,0,.387);plate.scale.y=1.153;
      const silver=finish(chosen?0x96bacc:0x485778,.73,.17);
      oval(plate,navy,0,0,0,.679,.679,.126);
      oval(plate,silver,0,0,.056,.593,.593,.089);
      hoop(plate,gold,.654,.043);hoop(plate,gold,.574,.017,0,.08);
      for(let i=0;i<28;i++){
        const a=tau*i/28;
        oval(plate,i%2?pearl:crystal,.62*Math.cos(a),.62*Math.sin(a),.061,i%2?.026:.043);
      }
      if(chosen)for(const d of [-.25,-.13])oval(plate,pearl,d,.087,.145,d===-.25?.037:.016,.35,.006).rotation.z=-.52;
      if(done){
        sparkle(plate,.202,.062,.164,.185);sparkle(plate,.064,-.194,.157,.076,pearl);
        sparkle(plate,.314,.244,.159,.073,pearl);
      }
      turn(root,gold,[[0,-1.193],[.113,-1.1],[.068,-.781],[.101,-.483],[.184,-.346],[0,-.346]]);
      oval(root,crystal,0,-.541,.098,.087,.139,.047);
      for(const s of [-1,1])cord(root,gold,.023,[[0,-.58,0],[.309*s,-.41,0],[.414*s,-.292,0],[.309*s,-.217,0]]);
    }
    if(kind==='bear'){
      pitch=.07;roll=-.08;yaw=-.22;
      const fur=finish(0xb27042,0,.92),paw=finish(0xf3c58f,0,.81);
      const head=group(root,0,.383);
      oval(head,fur,0,0,0,.606,.536,.481);
      oval(root,fur,0,-.452,0,.511,.588,.448);
      oval(root,paw,0,-.507,.291,.314,.361,.195);
      for(const s of [-1,1]){
        oval(head,fur,s*.46,.397,0,.239);
        oval(head,paw,s*.463,.409,.123,.153,.157,.101);
        oval(head,navy,s*.219,.043,.444,.058,.069,.047);
        oval(head,pearl,s*.219-.014,.059,.484,.017);
        oval(root,fur,s*.548,-.365,.144,.201,.393,.19).rotation.z=s*(chosen?.675:.26);
        oval(root,fur,s*.394,-.813,.268,.287,.324,.331);
        oval(root,paw,s*.394,-.847,.506,.202,.221,.111);
        if(chosen)oval(root,rose,s*.14,-.181,.482,.169,.115,.074).rotation.z=s*.22;
      }
      oval(head,paw,0,-.132,.437,.249,.189,.109);
      oval(head,navy,0,-.062,.548,.096,.064,.041);
      cord(head,navy,.011,[[-.093,-.157,.541],[0,-.196,.541],[.093,-.157,.541]]);
      if(chosen)oval(root,gold,0,-.181,.549,.083);
      if(done){
        sparkle(root,0,-.493,.509,.161);
        animate=t=>head.rotation.z=.129+.04*Math.sin(t*2);
      }
    }
    if(kind==='dagger'){
      roll=.59;yaw=-.23;pitch=.08;
      const blade=new T.Shape();
      blade.moveTo(0,1.305);
      blade.bezierCurveTo(.396,.643,.074,.487,.244,-.204);
      blade.lineTo(-.244,-.204);blade.bezierCurveTo(-.074,.487,-.396,.643,0,1.305);
      cast(root,new T.ExtrudeGeometry(blade,{depth:.068,bevelThickness:.04,bevelSize:.017,bevelSegments:3}),chosen?pearl:navy,0,0,-.034);
      for(const d of [-1,1]){
        cord(root,gold,.027,[[0,1.275,.054],[.126*d,.764,.082],[.085*d,.245,.081],[.15*d,-.197,.08]]);
        cord(root,gold,.06,[[0,-.22,0],[d*.274,-.169,0],[d*.494,.063,0],[d*.56,-.017,0]]);
        oval(root,rose,d*.533,.015,.021,.073);
      }
      for(let j=0;j<5;j++)cast(root,new T.OctahedronGeometry(.043),done?rose:gold,0,.094+j*.167,.095).scale.y=1.85;
      cast(root,new T.CylinderGeometry(.102,.075,.768,16),navy,0,-.677);
      for(let j=0;j<7;j++)hoop(root,gold,.102,.016,-.421-j*.092,0,true).rotation.z=.255;
      hoop(root,gold,.21,.031,-.21,.084);
      cast(root,new T.OctahedronGeometry(.18,1),done?rose:navy,0,-.21,.115);
      cast(root,new T.OctahedronGeometry(.166,1),gold,0,-1.096);
      if(done)sparkle(root,0,-.21,.307,.108,pearl);
    }
    if(kind==='grimoire'){
      pitch=.15;roll=-.19;yaw=-.397;
      cast(root,new T.BoxGeometry(1.364,1.807,.339),pearl);
      for(const z of [-.128,-.098,-.039,.056,.13])cast(root,new T.BoxGeometry(1.371,1.809,.006),gold,0,0,z);
      cast(root,new T.CylinderGeometry(.234,.234,1.919,32),navy,-.686,0,0);
      for(const y of [-.849,-.678,.678,.849])cast(root,new T.CylinderGeometry(.246,.246,.053,32),gold,-.686,y,0);
      for(const d of [-1,1])cast(root,new T.BoxGeometry(1.48,1.922,.092),navy,0,0,d*.206);
      for(const d of [-1,1]){
        cast(root,new T.BoxGeometry(1.22,.025,.017),gold,.045,d*.881,.259);
        cast(root,new T.BoxGeometry(.023,1.771,.017),gold,.045+d*.598,0,.259);
        for(const s of [-1,1]){
          const x=.045+d*.582,y=s*.855;
          cast(root,new T.BoxGeometry(.174,.174,.059),gold,x,y,.27);
          oval(root,crystal,x,y,.315,.049);
          sparkle(root,x-d*.131,y-s*.185,.294,.086);
        }
      }
      const seal=group(root,.041,0,.295);
      for(const r of [.411,.477])hoop(seal,gold,r,.013);
      if(chosen)for(let j=0;j<8;j++){
        const ray=group(seal);ray.rotation.z=j*tau/8;
        cast(ray,new T.OctahedronGeometry(.17),j%2?crystal:gold,0,.207,0).scale.set(.323,1,.234);
        oval(ray,pearl,0,.444,0,.028);
      }
      cast(seal,new T.OctahedronGeometry(.148,1),crystal);
      if(done){
        sparkle(root,.043,.638,.28,.116,pearl);sparkle(root,.043,-.638,.28,.116,pearl);
        animate=t=>seal.rotation.z=.346*t;
      }else cast(root,new T.BoxGeometry(.309,.198,.138),gold,.606,0,.288);
      cast(root,new T.BoxGeometry(.145,.273,.024),rose,.309,-.961,.102);
    }
    if(kind==='tiara'){
      pitch=.27;roll=-.12;yaw=-.16;
      const band=(offset)=>Array.from({length:33},(_,i)=>{
        const a=(i-16)*.139;return [1.035*Math.sin(a),offset-.14*Math.cos(a),.68*Math.cos(a)];
      });
      for(const y of [-.376,-.251])cord(root,gold,.039,band(y));
      for(let i=-11;i<=11;i++){
        const a=i*.131;
        oval(root,i%2?pearl:crystal,1.041*Math.sin(a),-.314-.14*Math.cos(a),.69*Math.cos(a),.054);
      }
      for(let i=-3;i<=3;i++){
        const a=i*.364,x=1.03*Math.sin(a),z=.68*Math.cos(a);
        const height=(1.077-.226*Math.abs(i))*(chosen?1:.48);
        const point=group(root,x,-.379,z);
        point.rotation.y=a*.65;
        for(const sign of [-1,1]){
          cord(point,gold,.022,[[0,0,0],[.177*sign,height*.27,0],[.117*sign,height*.653,0],[0,height,0]]);
        }
        oval(point,pearl,0,height,0,.061);
        const stone=cast(point,new T.OctahedronGeometry(.108,1),done?crystal:pearl,0,height*.391,.033);
        stone.scale.y=height*2.72;
      }
      if(done){
        hoop(root,gold,.061,.017,-.563,.68);
        oval(root,crystal,0,-.719,.68,.093,.146,.091);
      }
    }
    if(kind==='binary'){
      roll=-.34;pitch=.26;
      const orbit=group(root);orbit.rotation.x=.96;
      for(const r of [.998,1.047])hoop(orbit,gold,r,.013);
      for(let i=0;i<18;i++){
        const a=i*tau/18;
        oval(orbit,i%3?pearl:gold,1.023*Math.cos(a),1.023*Math.sin(a),0,i%3?.023:.049);
      }
      const pair=group(root);
      for(const d of [-1,1]){
        const star=group(pair,d*(chosen?.427:.732),-d*(chosen?.22:.377),0);
        const mat=d>0?crystal:finish(0xff9161,.28);
        cast(star,new T.OctahedronGeometry(chosen?.287:.186,1),mat);
        for(let i=0;i<4;i++){
          const ray=cast(star,new T.OctahedronGeometry(i%2?.394:.531),i%2?gold:mat);
          ray.rotation.z=tau*i/8;ray.scale.set(.2,chosen?1:.61,.215);
        }
        hoop(star,gold,chosen?.311:.207,.016,0,.084);
        sparkle(star,0,0,.309,.108,pearl);
      }
      if(done){
        hoop(root,gold,.782,.014).rotation.y=.87;
        animate=t=>{pair.rotation.z=.436*t;orbit.rotation.z=-.16*t};
      }
    }
    if(kind==='mended'){
      pitch=.28;roll=.046;
      const glaze=finish(0x447d83,.19,.22);
      const wall=[[.414,-.851],[.453,-.69],[.698,-.48],[.832,-.214],[.836,.109],[.719,.358],[.416,.575],[.34,.722],[.421,.845]];
      turn(root,glaze,[[0,-.851],...wall,[.381,.845],[.29,.71],[.365,.563],[.69,.339],[.75,.033],[0,-.69]]);
      for(const [r,y] of [[.422,-.85],[.415,.848],[.349,.702]])hoop(root,gold,r,.023,y,0,true);
      for(let j=0;j<5;j++){
        const path=wall.map(([r,y],i)=>{
          const a=j*tau/5+.167*Math.sin(4*i+j)+.107*Math.cos(2*i-j);
          return new T.Vector3(r*Math.sin(a),y,r*Math.cos(a));
        });
        const pts=path.flatMap((v,i)=>i?[path[i-1].clone().lerp(v,.53).multiplyScalar(1.031),v]:[v]);
        const seam=done||chosen&&j%2===0?gold:navy;
        const fork=path[3].clone();
        const branch=[fork.toArray()];
        for(const [dy,da] of [[.073,-.146],[.134,-.202],[.18,-.31],[.265,-.387]]){
          const angle=Math.atan2(fork.x,fork.z)+da;
          branch.push([.846*Math.sin(angle),fork.y+dy,.846*Math.cos(angle)]);
        }
        cord(root,seam,.012,branch);
        for(let i=1;i<pts.length;i++){
          const a=pts[i-1],b=pts[i];
          cast(root,new T.TubeGeometry(new T.LineCurve3(a,b),1,.017,8),seam);
        }
      }
      if(done){
        arc(root,9,.84,-.157,s=>sparkle(s,0,0,0,.079));
        arc(root,12,.633,.395,s=>oval(s,gold,0,0,0,.023,.102,.019).rotation.x=-.905);
        for(const x of [-.32,.28])sparkle(root,x,.151,.788,.084);
      }
    }
    root.userData.pose=(ease,t)=>{
      root.rotation.x+=pitch;root.rotation.z+=roll;root.rotation.y+=yaw+(1-ease)*1.6;
      animate(t);
    };
    return root;
  }

  function sculpt(theme, failed, palette) {
    const variant=/^(cake|audio|housekey|mirror|bear|dagger|grimoire|tiara|binary|mended|bouquet|umbrella|vow|watch|musicbox|potion|thread|bloom)-([123])$/.exec(theme);
    if(variant)return miniature(variant[1],Number(variant[2]),palette);
    // The four story editions retain the base ornament's controls and materials.
    const edition=/^(glasswing|navigator|sands|beacon)-([123])$/.exec(theme);
    const phase=edition?Number(edition[2]):0;
    if(edition)theme={glasswing:'butterfly',navigator:'compass',sands:'hourglass',beacon:'lantern'}[edition[1]];
    if (theme === 'morning-3') return coffeeReward(palette);
    const model = new T.Group();
    const colors = {
      nova:[0xcafaff,0x3862fa],stage:[0xffd389,0xb72067],voyage:[0xffca78,0x07a395],nocturne:[0xe1b578,0x7745af],
      ring:[0xffce93,0xff569c],key:[0xffc990,0xd03762],sword:[0xe7c47f,0x15d4cf],
      home:[0xffc361,0xcd6237],star:[0xffd995,0x9671ff],cup:[0xffbc44,0x0fa77c],hourglass:[0xd1beff,0x8352ff],
      lantern:[0xffbf68,0xff8030],compass:[0xb9edf1,0x07e5be],
      tsundere: [0xffce96, 0xb62055],
      moon: [0xffd58d,0x5054cf],butterfly: [0xffdfb2,0x18b6b2],
      obsession: [0xd4bcaa, 0xab0027],
      ropan: [0xffbc50, 0x00b798],
      custom: [0xcacaff, 0x8452ff]
    };
    const storyFinish=phase&&{
      butterfly:[0xf1c685,0x418eda],compass:[0xe4a457,0xb52338],
      hourglass:[0xe5ad63,0x154766],lantern:[0xcb9052,0x6edffb]
    }[theme];
    const [alloy, stone] = palette || storyFinish || colors[theme] || colors.custom;
    const metal = new T.MeshStandardMaterial({
      color: failed ? 0x838499 : alloy, metalness: 1, roughness: .21
    });
    const gem = new T.MeshPhysicalMaterial({
      color: failed ? 0x55354b : stone, metalness: .36, roughness: .12,
      clearcoat: 1, flatShading: true, emissive: stone, emissiveIntensity: failed ? .02 : .17
    });
    const pearl = new T.MeshStandardMaterial({color: 0xfff1dc, roughness: .21, metalness: .4});
    const bead = new T.SphereGeometry(1, 16, 12);
    const jewel = new T.OctahedronGeometry(1, 1);
    function mesh(parent, shape, material, x=0, y=0, z=0) {
      const item = new T.Mesh(shape, material);
      item.position.set(x,y,z);
      parent.add(item);
      return item;
    }
    function ring(parent, r, width, y=0) {
      return mesh(parent, new T.TorusGeometry(r,width,10,96), metal,0,y);
    }
    function wire(parent, points, width) {
      const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
      mesh(parent, new T.TubeGeometry(path,32,width,8),metal);
    }
    function radial(count, build) {
      for (let i=0; i<count; i++) {
        const part = new T.Group();
        const angle = tau*i/count;
        if (theme==='ropan') part.rotation.y=angle;
        else part.rotation.z=angle;
        model.add(part);
        build(part,i);
      }
    }

    // Shared goldsmithing primitives. Each silhouette supplies its own kinetic detail.
    const disk=(r,h,y,mat=metal)=>mesh(model,new T.CylinderGeometry(r,r,h,48),mat,0,y);
    function facet(parent,x,y,z,r,material=gem){
      return mesh(parent,new T.OctahedronGeometry(r,0),material,x,y,z);
    }
    function cut(points,depth,material,z=0){
      const shape=new T.Shape();
      points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
      shape.closePath();
      return mesh(model,new T.ExtrudeGeometry(shape,{depth,bevelThickness:.025,bevelSize:.022,bevelSegments:3}),material,0,0,z-depth/2);
    }
    function profile(pairs,material){
      return mesh(model,new T.LatheGeometry(pairs.map(([r,y])=>new T.Vector2(r,y)),48),material);
    }
    const lacquer=new T.MeshPhysicalMaterial({color:failed?0x282536:0x112238,clearcoat:.61,roughness:.32});
    const antique=new T.MeshStandardMaterial({color:failed?0x665869:0xae6932,metalness:.75,roughness:.36});
    function cabochon(parent,mat,x,y,z,w,h=w,d=w){
      const o=mesh(parent,bead,mat,x,y,z);o.scale.set(w,h,d);return o;
    }
    function gleam(parent,x,y,z,r,mat=pearl){
      for(let i=0;i<2;i++){
        const point=mesh(parent,new T.OctahedronGeometry(r),mat,x,y,z);
        point.scale.set(.22,i?.75:1,.21);point.rotation.z=i*Math.PI/2;
      }
    }
    function trim(r,y,width=.018,mat=metal){
      const band=mesh(model,new T.TorusGeometry(r,width,10,72),mat,0,y);
      band.rotation.x=Math.PI/2;
    }
    const paper = String(theme).match(/^(letter|photo|ticket)-([123])$/);
    if (paper) {
      const kind = paper[1];
      const stage = Number(paper[2]);
      const enamel = color => new T.MeshPhysicalMaterial({
        color, roughness:.42, clearcoat:.28, metalness:.06
      });
      const gold = new T.MeshStandardMaterial({color:palette?.[0] ?? 0xd39754,metalness:.87,roughness:.29});
      const ink=enamel(0x112039), wine=enamel(0x51152d), ivory=enamel(0xdab783);
      function panel(w,h,x,y,z,mat,depth=.04){
        const a=w/2,b=h/2,r=.048;
        const plate=cut([[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]],depth,mat,z);
        plate.position.set(x,y,z-depth/2);
      }
      // Print on the inset only, leaving the bevel free to catch the room lights.
      function print(w,h,y,z,width,height,paint){
        const canvas=document.createElement('canvas');
        canvas.width=width;canvas.height=height;
        const ctx=canvas.getContext('2d');
        paint(ctx);
        const map=new T.CanvasTexture(canvas);
        map.colorSpace=T.SRGBColorSpace;
        mesh(model,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),0,y,z);
      }
      let seed=197;
      const rand=()=> (seed=seed*16807%2147483647)/2147483647;
      function circle(c,x,y,r,color){
        c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
      }
      function sea(c,night){
        const sky=c.createLinearGradient(0,0,0,1000);
        const shades=night?['#08132f','#17506b','#ebac79','#328796','#091736']:['#33417e','#d47c94','#ffcf91','#ba707e','#193f59'];
        [0,.36,.58,.581,1].forEach((stop,i)=>sky.addColorStop(stop,shades[i]));
        c.fillStyle=sky;c.fillRect(0,0,1000,1000);
        for(let i=0;i<100;i++)circle(c,rand()*1000,rand()*400,rand()*3,'#fff1cc');
        c.shadowBlur=64;c.shadowColor='#ffbd78';
        c.save();c.translate(684,night?308:456);if(night)c.scale(.66,1);
        circle(c,0,0,94,'#fff3c5');c.restore();c.shadowBlur=0;
        for(let i=0;i<3;i++){
          c.fillStyle=['#58385866','#362d5566','#202642'][i];
          c.beginPath();c.moveTo(0,580);
          for(let x=0;x<=1000;x+=5)c.lineTo(x,Math.min(581,362+i*53+220*Math.sin(x*.0037-.7)+31*Math.cos(x*.019+i)+rand()*7));
          c.lineTo(1000,580);c.fill();
        }
        for(let i=0;i<1450;i++){
          const d=rand(),x=rand()*1000;
          c.fillStyle=Math.abs(x-656)<rand()*(55+d*124)?'#ffdd98ce':i%2?'#fad7c64a':'#192d5154';
          c.fillRect(x,581+d*419,rand()*64,1+4*d);
        }
        c.fillStyle="#ffefb529";
        for(let i=0;i<13500;i++)c.fillRect(rand()*1000,rand()*1000,2,2);
      }
      if(kind==='letter'){
        const open=stage===3, y=open?-.27:0;
        panel(1.98,1.21,0,y,0,gold,.08);
        panel(1.95,1.18,0,y,.055,wine);
        if(open){
          cut([[-.96,.26],[0,1.03],[.96,.26]],.04,wine,.016);
          panel(1.57,1,0,.42,.11,ivory);
          print(1.54,.96,.42,.16,960,600,c=>{
            c.fillStyle='#f5dfb7';c.fillRect(0,0,960,600);
            c.strokeStyle='#bd8153';c.lineWidth=3;c.strokeRect(20,20,920,560);
            c.fillStyle='#602533';c.font='italic 78px Georgia,serif';c.fillText('My dearest,',74,128);
            c.font='italic 52px Georgia,serif';
            c.fillText('I kept every little moment',85,222);
            c.fillText('we shared, like pressed flowers.',85,298);
            c.fillText('Always yours',490,404);
          });
        }
        const plum=enamel(0x832743);
        cut([[-.97,y-.58],[-.97,y+.55],[.49,y-.58]],.02,plum,.18);
        cut([[.97,y-.58],[.97,y+.55],[-.49,y-.58]],.02,plum,.18);
        cut([[-.97,y-.58],[0,y+.09],[.97,y-.58]],.02,gold,.219);
        cut([[-.96,y-.586],[0,y+.06],[.96,y-.586]],.02,wine,.244);
        if(!open){
          cut([[-.976,.56],[0,-.18],[.976,.56]],.02,gold,.28);
          cut([[-.961,.58],[0,-.143],[.961,.58]],.02,plum,.301);
        }
        const sy=y-.109;
        const wax=new T.MeshPhysicalMaterial({color:0xa40920,roughness:.33,clearcoat:.65});
        const edge=Array.from({length:80},(_,i)=>{
          const a=tau*i/80,r=.243+.012*Math.cos(a*7)+.014*Math.sin(a*4);
          return [r*Math.cos(a),sy+r*Math.sin(a)];
        });
        cut(edge,.055,wax,.366);
        mesh(model,new T.TorusGeometry(.206,.024,12,72),wax,0,sy,.418);
        mesh(model,new T.TorusGeometry(.174,.007,8,72),gold,0,sy,.423);
        const stem=mesh(model,new T.BoxGeometry(.009,.246,.014),gold,0,sy,.426);
        stem.rotation.z=-.45;
        for(let i=0;i<7;i++){
          const side=i%2?1:-1,h=i*.032-.075;
          const leaf=mesh(model,bead,gold,h*.46+side*.039,sy+h,.431);
          leaf.scale.set(.022,.052,.013);leaf.rotation.z=-side*.96;
        }
        if(stage>1){
          for(const side of [-1,1]){
            const tail=cut([[-.07,0],[.07,0],[.068,-.49],[0,-.41],[-.07,-.49]],.012,gold,.31);
            tail.position.y=sy;tail.rotation.z=side*.55;
          }
        }
      }
      if(kind==='photo'){
        panel(1.56,1.88,0,-.049,0,gold,.088);
        panel(1.51,1.83,0,-.049,.055,ink);
        panel(1.42,1.74,0,-.049,.098,gold);
        panel(1.36,1.68,0,-.049,.14,ivory);
        mesh(model,new T.TorusGeometry(.108,.027,12,64),gold,0,.971,0);
        print(1.33,1.64,-.049,.19,1000,1230,c=>{
          c.fillStyle='#ffebc7';c.fillRect(0,0,1000,1230);
          sea(c,false);
          const couple=stage===3;
          for(const x of couple?[429,590]:stage===1?[455]:[]){
            c.save();c.translate(x,x===590?759:710);c.rotate(x===590?-.108:.12);
            const shadow='#1c1a32';
            circle(c,0,0,65,shadow);
            c.fillRect(-34,35,68,61);
            c.beginPath();c.moveTo(-133,336);c.quadraticCurveTo(-132,62,-76,89);
            c.quadraticCurveTo(0,48,90,90);c.lineTo(132,336);c.fill();
            if(x===590){c.beginPath();c.moveTo(-64,-18);c.lineTo(-88,150);c.lineTo(109,168);c.lineTo(56,-20);c.fill()}
            c.restore();
          }
          c.fillStyle='#ffebc7';c.fillRect(0,1000,1000,230);
          c.font='italic 94px Georgia,serif';c.textAlign='center';c.fillStyle='#663c31';
          c.fillText(['','By the sea','See you there','You & me'][stage],500,1150);
          if(stage===2){c.fillStyle='#ffd19230';c.fillRect(0,0,1000,1000)}
          const gloss=c.createLinearGradient(0,0,990,445);
          [0,.29,.3,.54,.55,.62,1].forEach((t,i)=>gloss.addColorStop(t,i===2||i===5?'#fff3':'#fff0'));
          c.fillStyle=gloss;c.fillRect(0,0,1000,1000);
        });
        for(const x of [-.72,.72])for(const y of [-.92,.82])mesh(model,bead,gold,x,y,.18).scale.setScalar(.046);
      }
      if(kind==='ticket'){
        panel(2.22,1.13,0,0,0,gold,.074);
        panel(2.17,1.08,0,0,.057,ink);
        print(2.13,1.04,0,.107,1600,780,c=>{
          c.fillStyle='#ffeac3';c.fillRect(0,0,1600,780);
          c.save();c.scale(1.18,.78);sea(c,true);c.restore();
          c.fillStyle='#ffdf9f';c.font='bold 39px Georgia,serif';c.fillText('★   C O A S T A L    R A I L   ★',56,89);
          c.font='italic bold 132px Georgia,serif';c.fillText('Night',54,240);c.fillText('Express',54,362);
          c.fillStyle='#0b2034';c.fillRect(0,595,1180,185);
          c.fillStyle='#ffeac3';c.font='bold 62px Georgia,serif';c.fillText('21:45     SEOUL   →   SEA',66,715);
          c.strokeStyle='#e6b675';c.lineWidth=5;c.strokeRect(20,20,1140,740);
          c.fillStyle='#172842';c.textAlign='center';c.font='bold 48px Georgia,serif';c.fillText('SEAT',1390,103);
          c.font='bold 88px Georgia,serif';c.fillText(stage===1?'—':'A1·2',1390,214);
          for(let i=0;i<53;i++)c.fillRect(1232+6*i,567,rand()*5+1,139);
          if(stage===3){
            c.translate(1187,435);c.rotate(-.38);
            c.strokeStyle=c.fillStyle='#bc2334';c.lineWidth=14;
            for(const r of [164,187]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
            c.fillRect(-206,-60,412,120);c.fillStyle='#ffe4ae';c.font='bold 68px Georgia,serif';c.fillText('VALID',0,25);
            c.font='bold 48px Georgia,serif';c.fillText('★',0,125);c.fillText('★',0,-86);
          }
        });
        for(let i=0;i<14;i++){
          if(stage===3&&i>=4&&i<=10)continue;
          mesh(model,new T.BoxGeometry(.014,.045,.008),gold,.504,.482-i*.074,.113);
        }
      }
      model.userData.pose=(ease,t)=>{
        model.rotation.z += kind==='photo' ? -.14 : .14;
        model.rotation.y += .16 + (1-ease)*.9;
        model.rotation.x -= .1;
      };
    } else if(theme==='nova'){
      const globe=mesh(model,new T.SphereGeometry(.61,64,40),gem);
      gem.flatShading=false;
      const bands=globe.geometry.attributes.position,tints=[];
      for(let i=0;i<bands.count;i++){
        const y=bands.getY(i)+.035*Math.sin(8*bands.getX(i)+2*bands.getZ(i));
        const k=.52+.26*Math.sin(y*18)+.12*Math.cos(y*63)+.08*Math.sin(y*111);
        tints.push(.28+1.42*k,.35+1.4*k,.4+.64*k);
      }
      gem.vertexColors=true;
      globe.geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
      for(const [x,y,r] of [[.78,.49,.127],[.57,.75,.061],[-.86,-.03,.08],[-.6,-.7,.128]])gleam(model,x,y,.031,r);
      model.scale.setScalar(1.12);
      const orbit=new T.Group();model.add(orbit);
      for(const [radius,width] of [[.78,.015],[.86,.047],[.96,.012],[1.04,.009]])ring(orbit,radius,width);
      for(const y of [-.39,-.34,.21,.25,.42]){
        const line=ring(model,Math.sqrt(.61**2-y*y),.009,y);
        line.rotation.x=Math.PI/2;
      }
      ring(orbit,.924,.021).material=antique;
      const moon=mesh(orbit,bead,pearl);moon.scale.setScalar(.105);
      facet(model,-.65,.61,.1,.092,pearl);
      model.userData.pose=(p,t)=>{
        model.rotation.z+=.42;
        orbit.rotation.x=1.29+.12*Math.sin(t*.7);
        orbit.rotation.z=t*.78+3*p;
        moon.position.x=.96;
        globe.scale.setScalar(failed?1-.29*p:.76+.24*p);
        orbit.rotation.y=failed?p*.85:0;
      };
    }else if(theme==='stage'){
      profile([[0,-.52],[.19,-.49],[.38,-.28],[.39,.56],[.31,.75],[.18,.83],[0,.85]],metal);
      disk(.406,.811,.204,lacquer);
      for(let i=0;i<36;i++){
        const a=tau*i/36;
        mesh(model,new T.CylinderGeometry(.005,.005,.794,6),antique,.408*Math.cos(a),.209,.408*Math.sin(a));
      }
      trim(.4,.626,.029);trim(.4,-.215,.028);
      trim(.354,-.894,.032,antique);disk(.307,.064,-.849,lacquer);
      cabochon(model,gem,0,-.33,.35,.13,.13,.062);
      for(let i=-3;i<=3;i++){
        const hoop=ring(model,.408,.031,.2+i*.112);hoop.rotation.x=Math.PI/2;
      }
      wire(model,[[0,-.28,.37],[0,.2,.43],[0,.7,.34]],.048);
      wire(model,[[-.58,.19,0],[-.56,-.39,0],[0,-.66,0],[.56,-.39,0],[.58,.19,0]],.056);
      for(const x of [-.54,.54])mesh(model,bead,metal,x,.13,0).scale.set(.14,.123,.123);
      disk(.081,.25,-.78);disk(.37,.09,-.92);
      const light=facet(model,0,-.34,.36,.115,pearl);
      model.userData.pose=(p,t)=>{
        model.rotation.z+=failed?p*.87:-.23+.055*Math.sin(t*2);
        light.scale.setScalar(failed?1-p:.94+.19*Math.sin(5*t));
      };
    }else if(theme==='voyage'){
      const box=[[-.8,-.44],[-.68,-.57],[.68,-.57],[.8,-.44],[.8,.43],[.7,.54],[-.7,.54],[-.8,.43]];
      cut(box,.48,metal);
      const leather=new T.MeshStandardMaterial({color:failed?0x362d37:0x15443f,roughness:.65});
      cut(box.map(a=>a.map(v=>v*.94)),.53,palette?gem:leather);
      for(const y of [-.494,.486])for(let i=-10;i<=10;i++){
        mesh(model,new T.BoxGeometry(.033,.008,.009),antique,i*.062,y,.293);
      }
      for(const x of [-.69,.69])for(const y of [-.43,.41]){
        cabochon(model,antique,x,y,.296,.124,.12,.036);
        cabochon(model,metal,x,y,.338,.027);
      }
      for(const s of [-1,1]){
        mesh(model,new T.BoxGeometry(.123,1.009,.019),antique,.49*s,0,.314);
        for(let j=0;j<4;j++)cabochon(model,lacquer,.49*s,-.026-j*.085,.331,.018);
        const buckle=ring(model,.071,.015);buckle.position.set(.49*s,.184,.366);
      }
      const tag=mesh(model,new T.BoxGeometry(.186,.314,.045),pearl,.338,.319,.39);tag.rotation.z=.32;
      cabochon(model,antique,.37,.427,.42,.031);
      wire(model,[[.369,.427,.42],[.354,.591,.23],[.289,.625,.033]],.011);
      gleam(model,.325,.289,.421,.076,antique);
      wire(model,[[-.3,.53,0],[-.25,.79,0],[.25,.79,0],[.3,.53,0]],.056);
      for(const x of [-.49,.49]){
        mesh(model,new T.BoxGeometry(.102,1.12,.61),metal,x,0,0);
        mesh(model,new T.BoxGeometry(.186,.17,.06),metal,x,.19,.32);
        for(const y of [-.43,.43])mesh(model,bead,pearl,x,y,.33).scale.setScalar(.033);
        mesh(model,bead,metal,x,-.63,0).scale.setScalar(.095);
      }
      cabochon(model,lacquer,0,0,.292,.284,.284,.028);
      ring(model,.27,.015).position.z=.32;
      ring(model,.243,.006).position.z=.325;
      for(let j=0;j<4;j++){
        const a=tau*(j+.5)/4;
        cabochon(model,metal,.13*Math.sin(a),.13*Math.cos(a),.344,.022);
      }
      cut([[0,.22],[.046,.04],[.22,0],[.046,-.04],[0,-.22],[-.046,-.04],[-.22,0],[-.046,.04]],.035,pearl,.34);
      model.userData.pose=(p,t)=>{
        model.rotation.z+=failed?-1.4*p:.18+.06*Math.sin(t*2);
        model.rotation.y+=(1-p)*3+.24;
      };
    }else if(theme==='nocturne'){
      profile([[0,-.93],[.52,-.93],[.49,-.84],[.19,-.69],[.15,-.51],[.53,-.37],[.56,-.3],[0,-.3]],metal);
      const wax=new T.MeshStandardMaterial({color:failed?0x766276:0xffdfad,roughness:.56});
      disk(.31,.77,.075,palette?gem:wax);
      disk(.497,.083,-.882,lacquer);
      trim(.509,-.92);trim(.54,-.32,.029);
      disk(.323,.11,-.206,lacquer);
      for(const y of [-.264,-.155])trim(.319,y,.015);
      for(let i=0;i<24;i++){
        const a=i*tau/24;
        cabochon(model,metal,.489*Math.cos(a),-.366,.489*Math.sin(a),.027);
      }
      gleam(model,0,-.206,.339,.079);
      for(let i=0;i<7;i++){
        const a=(i-3)*.414;
        gleam(model,.49*Math.sin(a),.55+.49*Math.cos(a),-.213,i%2?.049:.084,metal);
      }
      for(let i=0;i<12;i++){
        const h=.09+.17*(1+Math.sin(4*i))/2;
        mesh(model,bead,palette?gem:wax,.298*Math.sin(tau*i/12),.46-h,.298*Math.cos(tau*i/12)).scale.set(.067,h,.067);
      }
      const flame=profile([[0,.46],[.105,.49],[.157,.62],[.13,.73],[0,1.04]],pearl);
      pearl.emissive.setHex(0xff952a);
      ring(model,.49,.018,.55).position.z=-.22;
      facet(model,0,-.54,.28,.145);
      model.userData.pose=(p,t)=>{
        flame.rotation.z=.047*Math.sin(t*6)+.022*Math.sin(t*13);
        flame.scale.setScalar(failed?1-p:.96+.035*Math.sin(t*5));
        pearl.emissiveIntensity=.69+.26*Math.sin(t*7);
      };
    }else if(theme==='star'){
      const star=Array.from({length:10},(_,i)=>{
        const a=tau*i/10,r=i%2 ? .41:.91;
        return [r*Math.sin(a),r*Math.cos(a)];
      });
      cut(star,.13,metal);
      cut(star.map(([x,y])=>[x*.88,y*.88]),.14,gem,.06);
      for(let i=0;i<5;i++){
        const a=tau*i/5;
        const ray=facet(model,.37*Math.sin(a),.37*Math.cos(a),.18,.16,pearl);
        ray.scale.set(.63,2,.5);ray.rotation.z=-a;
      }
      cabochon(model,metal,0,0,.206,.238,.238,.069);
      ring(model,.189,.013).position.z=.269;
      mesh(model,jewel,gem,0,0,.277).scale.set(.167,.167,.129);
      for(let j=0;j<5;j++){
        const a=tau*j/5;
        for(const s of [-1,1]){
          const x=Math.sin(a+s*.232),y=Math.cos(a+s*.232);
          cabochon(model,metal,x*.409,y*.409,.17,.034);
          cabochon(model,pearl,x*.478,y*.478,.17,.021);
        }
        gleam(model,.719*Math.sin(a+.628),.719*Math.cos(a+.628),0,.091);
      }
      const orbit=ring(model,1.13,.029);orbit.rotation.set(1.12,.29,-.4);
      const moon=facet(model,0,0,0,.165);
      model.userData.pose=(p,t)=>{
        moon.position.set(1.13*Math.cos(t-.96),1.13*Math.sin(t-.96),0).applyQuaternion(orbit.quaternion);
        orbit.rotation.x=1.1+.21*Math.sin(t);
        model.rotation.z+=failed?-.68*p:.17*Math.sin(t);
      };
    } else if(theme==='ring'){
      const band=ring(model,.76,.1,-.25);band.scale.z=1.42;
      for(let i=0;i<17;i++){
        const a=(i-8)*.31;
        mesh(model,bead,pearl,.76*Math.sin(a),.76*Math.cos(a)-.25,.13).scale.setScalar(.05);
      }
      for(const s of [-1,1]){
        wire(model,[[.71*s,.06,0],[.56*s,.26,.07],[.33*s,.41,.14],[.23*s,.71,.15]],.048);
        facet(model,.5*s,.39,.09,.135,pearl);
      }
      for(const radius of [.693,.828])ring(model,radius,.017,-.25).position.z=.102;
      for(const s of [-1,1]){
        wire(model,[[.496*s,.27,0],[.178*s,.367,.109],[.316*s,.728,.329],[.328*s,.868,.334]],.027);
        cabochon(model,metal,.328*s,.867,.331,.042);
        for(let j=0;j<4;j++)cabochon(model,pearl,s*(.6-j*.063),.272+j*.035,.127,.026);
      }
      const stone=mesh(model,new T.CylinderGeometry(.48,.04,.43,9),gem,0,.65);
      const table=mesh(model,new T.CylinderGeometry(.29,.48,.18,9),gem,0,.955);
      model.userData.pose=(p,t)=>{
        stone.rotation.y=table.rotation.y=t*.65;
        stone.position.y=.65+(failed ? .26*p:0);table.position.y=stone.position.y+.305;
        model.rotation.z-=.34;model.rotation.x+=.24;
      };
    } else if(theme==='key'){
      ring(model,.4,.088,.62);
      ring(model,.295,.025,.62);
      disk(.074,1.33,-.42);
      for(const y of [.22,.08,-.55,-1.04])disk(.132,.066,y);
      cut([[0,-.64],[.41,-.64],[.41,-.98],[.27,-.98],[.27,-.82],[.16,-.82],[.16,-.98],[0,-.98]],.105,metal);
      for(const s of [-1,1]){
        wire(model,[[0,.239,0],[s*.274,.114,0],[s*.455,.256,0],[s*.376,.385,0],[s*.299,.333,0]],.026);
        wire(model,[[0,.99,0],[s*.177,1.087,0],[s*.225,1.207,0],[0,1.117,0]],.024);
        cabochon(model,gem,s*.313,.302,.045,.052);
      }
      for(let i=0;i<5;i++)trim(.079,-.033-i*.093,.014,antique);
      for(const y of [.15,-.578])disk(.093,.094,y,lacquer);
      const drop=facet(model,0,.62,0,.235);drop.scale.y=1.2;
      for(let i=0;i<12;i++)mesh(model,bead,pearl,.405*Math.sin(tau*i/12),.62+.405*Math.cos(tau*i/12),.08).scale.setScalar(.044);
      model.userData.pose=(p,t)=>{model.rotation.z-=.64;drop.rotation.y=t;drop.position.y=.62-(failed?p*.58:0);};
    } else if(theme==='sword'){
      cut([[0,1.24],[.176,.81],[.143,-.45],[-.143,-.45],[-.176,.81]],.1,pearl);
      cut([[0,1.05],[.047,.76],[.038,-.41],[-.038,-.41],[-.047,.76]],.02,gem,.08);
      disk(.095,.61,-.77,lacquer);
      for(const s of [-1,1]){
        wire(model,[[0,-.43,.1],[s*.346,-.51,.097],[s*.493,-.374,.068],[s*.478,-.238,.045]],.025);
        wire(model,[[s*.24,-.401,.084],[s*.113,-.168,.123],[s*.085,.09,.103]],.016);
        for(let i=0;i<4;i++)cabochon(model,metal,s*.106,.284+i*.116,.082,.015);
      }
      for(let i=0;i<3;i++)facet(model,0,.05+i*.17,.122,.036,metal).scale.y=1.65;
      ring(model,.2,.021,-.41).position.z=.17;
      for(let i=0;i<6;i++)disk(.105,.045,-.55-i*.093);
      for(const s of [-1,1]){
        wire(model,[[0,-.44,0],[s*.32,-.36,0],[s*.54,-.19,0],[s*.62,-.28,0]],.08);
        facet(model,s*.62,-.28,0,.106);
      }
      facet(model,0,-1.13,0,.166,metal);
      const ruby=facet(model,0,-.41,.15,.209);
      model.userData.pose=(p,t)=>{model.rotation.z+=failed?p*1.47:-.51; ruby.rotation.y=t;};
    } else if(theme==='cup'){
      disk(.56,.2,-.94,gem);disk(.6,.06,-1.04);disk(.49,.08,-.79);
      profile([[.4,-.76],[.14,-.56],[.103,-.34],[.15,-.25],[.41,-.1],[.6,.23],[.675,.84],[.628,.84],[.52,.24],[.01,.02]],metal);
      trim(.665,.83,.045);disk(.558,.016,.428,lacquer);
      disk(.657,.146,.64,lacquer);
      disk(.568,.178,-.938,lacquer);
      mesh(model,new T.BoxGeometry(.52,.126,.043),metal,0,-.939,.565);
      for(const s of [-1,1]){
        wire(model,[[s*.615,.542,0],[s*.89,.524,0],[s*.819,.18,0],[s*.489,.017,0]],.024);
        for(let i=0;i<6;i++){
          const leaf=cabochon(model,antique,s*(.131+.271*Math.sin(i*.28)),.032+.076*i,.501,.04,.104,.031);
          leaf.rotation.z=s*(i%2?.25:-.65);
        }
      }
      ring(model,.218,.029,.289).position.z=.584;
      cabochon(model,lacquer,0,.289,.58,.214,.214,.049);
      for(const s of [-1,1])wire(model,[[.56*s,.6,0],[1*s,.73,0],[.94*s,.24,0],[.44*s,-.08,0]],.069);
      for(let i=0;i<18;i++)mesh(model,bead,pearl,.66*Math.sin(tau*i/18),.65,.66*Math.cos(tau*i/18)).scale.setScalar(.045);
      facet(model,0,.28,.62,.226).scale.y=1.25;
      model.userData.pose=(p,t)=>{model.rotation.x+=.12;model.rotation.z+=failed?p*.59:0;model.rotation.y+=.18*Math.sin(t);};
    } else if(theme==='home'){
      cut([[-.74,-.81],[.74,-.81],[.74,.17],[0,.87],[-.74,.17]],.87,pearl);
      cut([[-1,.12],[0,1.1],[1,.12],[.88,-.01],[0,.83],[-.88,-.01]],1.12,gem);
      mesh(model,new T.BoxGeometry(.29,.75,.29),metal,.49,.58,-.11);
      disk(1,.1,-.9,lacquer);
      trim(.989,-.901,.022);trim(.92,-.839,.024,antique);
      const shingle=new T.MeshStandardMaterial({color:failed?0x625661:0x8c3930,roughness:.54});
      const glass=new T.MeshStandardMaterial({color:0xffbf60,emissive:failed?0:0xff8c24,emissiveIntensity:.48});
      const foliage=new T.MeshStandardMaterial({color:0x245843});
      for(const s of [-1,1]){
        const roof=mesh(model,new T.BoxGeometry(1.426,.065,1.21),shingle,s*.505,.64,.012);
        roof.rotation.z=-s*.785;
        for(let i=0;i<6;i++){
          mesh(model,new T.BoxGeometry(.043,.058,1.242),antique,s*(.065+.179*i),1.133-.179*i,.011).rotation.z=-s*.785;
        }
        mesh(model,new T.BoxGeometry(.066,.986,.073),antique,s*.707,-.326,.485);
        mesh(model,new T.BoxGeometry(.394,.103,.205),shingle,s*.467,-.544,.557);
        for(let i=0;i<4;i++)cabochon(model,foliage,s*.464+.086*i-.13,-.472,.639,.06,.083,.052);
        for(let i=0;i<3;i++)cabochon(model,i%2?pearl:gem,s*.464+.11*i-.11,-.423,.67,.042);
        for(let i=0;i<2;i++)cabochon(model,foliage,s*(.669+.104*i),-.739,.414,.132,.179,.133);
      }
      mesh(model,new T.BoxGeometry(.36,.108,.36),shingle,.49,.939,-.11);
      mesh(model,new T.BoxGeometry(.5,.083,.336),antique,0,-.795,.65);
      mesh(model,new T.BoxGeometry(.48,.056,.16),antique,0,-.099,.509);
      mesh(model,new T.BoxGeometry(.4,.72,.09),lacquer,0,-.47,.5);
      ring(model,.082,.016,-.281).position.z=.551;
      cabochon(model,glass,0,-.281,.548,.074,.074,.012);
      mesh(model,bead,gem,.109,-.46,.595).scale.setScalar(.052);
      for(const x of [-.46,.46]){
        mesh(model,new T.BoxGeometry(.286,.34,.077),glass,x,-.33,.5);
        mesh(model,new T.BoxGeometry(.03,.35,.03),metal,x,-.33,.56);
        mesh(model,new T.BoxGeometry(.3,.03,.03),metal,x,-.33,.56);
      }
      ring(model,.175,.036,.36).position.z=.462;
      facet(model,0,.36,.47,.14);
      model.userData.pose=(p,t)=>{model.rotation.x+=.22;model.rotation.y-=.31;glass.emissiveIntensity=failed ? .01:.42+.25*Math.sin(t*2);};
    } else if(theme==='hourglass'){
      const glass=new T.MeshPhysicalMaterial({color:stone,transparent:true,opacity:.18,depthWrite:false,roughness:.12,side:T.DoubleSide});
      for(const s of [-1,1]){
        disk(.72,.12,s*.89,lacquer);disk(.58,.077,s*1,gem);
        for(const y of [.838,.948])trim(.72,s*y,.018);
        trim(.579,s*1.039,.02,antique);
        for(let i=0;i<20;i++)cabochon(model,metal,.724*Math.sin(tau*i/20),s*.889,.724*Math.cos(tau*i/20),.025);
        profile([[.05,0],[.1,.13],[.45,.45],[.52,.62],[.5,.84]],glass).rotation.z=s<0?Math.PI:0;
      }
      for(let i=0;i<4;i++){
        const a=tau*i/4+Math.PI/4;
        disk(.043,1.74,0).position.set(.639*Math.cos(a),0,.639*Math.sin(a));
        for(const y of [-.753,-.65,0,.65,.753]){
          cabochon(model,y===0?gem:antique,.639*Math.cos(a),y,.639*Math.sin(a),.069,.087,.069);
        }
      }
      const sand=new T.MeshStandardMaterial({color:failed?0x675576:0xf29e51,roughness:.57});
      const upper=mesh(model,new T.ConeGeometry(.41,.39,40),sand,0,.46);upper.rotation.z=Math.PI;
      const lower=mesh(model,new T.ConeGeometry(.47,.41,40),sand,0,-.62);
      if(phase!==3)disk(.014,1,0,sand);
      trim(.073,0,.021);
      if(phase!==3)for(let i=0;i<9;i++)cabochon(model,pearl,.034*Math.cos(i*4),.24-.074*i,.027*Math.sin(i*4),.015);
      model.userData.pose=(p,t)=>{
        const amount=phase?[0,.09,.5,.98][phase]:failed?p:.48+.18*Math.sin(t);
        upper.scale.setScalar(1-amount*.88);
        lower.scale.y=.7+amount*.82;lower.position.y=-.84+.205*lower.scale.y;
        model.rotation.z+=phase?[0,-.39,.16,.04][phase]:.2;
        if(phase){
          upper.position.y=.236+.201*upper.scale.y;
          upper.visible=phase!==3;
        }
      };
      if(phase===3){
        gleam(model,0,-.414,.521,.176);
        trim(.58,-.843,.042,antique);
      }
    } else if(theme==='compass'){
      const dial=new T.MeshStandardMaterial({color:failed?0x232131:0x053342,roughness:.35,metalness:.46});
      const disc=mesh(model,new T.CylinderGeometry(1,1,.22,80),dial);
      disc.rotation.x=Math.PI/2;
      for(const [r,w,z] of [[1.02,.067,.08],[.92,.015,.12],[.7,.012,.125],[.36,.009,.126]])
        ring(model,r,w).position.z=z;
      ring(model,.133,.037,1.16);
      ring(model,.956,.017).position.z=.143;
      const dialArt=document.createElement('canvas');dialArt.width=dialArt.height=512;
      const ctx=dialArt.getContext('2d');
      ctx.translate(256,256);
      ctx.font='bold 47px Georgia,serif';ctx.textAlign='center';ctx.fillStyle='#ffd29a';
      for(const label of ['N','E','S','W']){
        ctx.fillText(label,0,-179);ctx.rotate(Math.PI/2);
      }
      const letters=new T.CanvasTexture(dialArt);letters.colorSpace=T.SRGBColorSpace;
      mesh(model,new T.PlaneGeometry(1.84,1.84),new T.MeshBasicMaterial({map:letters,transparent:true,depthWrite:false}),0,0,.151);
      radial(16,(s,i)=>{
        if(i%2)mesh(s,new T.OctahedronGeometry(.1),antique,0,.447,.144).scale.set(.362,1.47,.1);
        if(i%4===0)cabochon(s,pearl,0,.957,.153,.034);
      });
      radial(48,(part,i)=>{
        if(i%12===0)return;
        const major=i%6===0;
        mesh(part,new T.BoxGeometry(major?.04:.017,major?.16:.066,.028),major?pearl:metal,0,.815,.135);
        if(major) mesh(part,new T.OctahedronGeometry(1),metal,0,.41,.145).scale.set(.085,i%12?.2:.29,.025);
      });
      const needle=new T.Group();model.add(needle);
      for(const s of [-1,1]){
        const point=mesh(needle,new T.ConeGeometry(.145,.86,4),s===1?gem:pearl,0,s*.43,.215);
        point.rotation.z=s===1?0:Math.PI;point.scale.z=.46;
      }
      mesh(model,bead,metal,0,0,.29).scale.setScalar(.155);
      mesh(model,jewel,gem,0,0,.4).scale.setScalar(.09);
      if(phase===3){
        for(const d of [-1,1])wire(model,[[0,1.24,0],[d*.301,1.103,.02],[d*.533,.949,.083],[d*.794,.646,.108]],.021);
        gleam(model,.594,.6,.243,.145);
        for(let i=0;i<4;i++)gleam(model,-.389+i*.188,-.323+i*.14,.224,.041);
      }
      model.userData.pose=(p,t)=>{model.rotation.x+=.19;needle.rotation.z=failed?t*3.4+Math.sin(t*5)*.9:Math.pow(1-p,2)*9+Math.sin(p*22)*(1-p)*.52-.56+.069*Math.sin(t*2);
        if(phase)needle.rotation.z=[0,1.793+t*1.8,.293+.19*Math.sin(t*2),-.789][phase];
      };
    } else if(theme==='lantern'){
      const glow=new T.MeshStandardMaterial({color:stone,emissive:stone,roughness:.15});
      const pane=new T.MeshPhysicalMaterial({color:alloy,transparent:true,opacity:.17,depthWrite:false,roughness:.12});
      mesh(model,new T.CylinderGeometry(.54,.42,1.19,8),pane,0,-.1);
      ring(model,.255,.045,1.02);
      for(const [r,h,y] of [[.6,.09,.51],[.66,.08,.59],[.51,.12,-.72],[.43,.07,-.82],[.15,.105,.87]]){
        mesh(model,new T.CylinderGeometry(r,r,h,8),metal,0,y);
      }
      mesh(model,new T.CylinderGeometry(.16,.63,.26,8),lacquer,0,.73);
      mesh(model,new T.CylinderGeometry(.523,.523,.09,8),lacquer,0,-.727);
      trim(.15,.89,.033);trim(.413,-.851,.024);
      mesh(model,new T.CylinderGeometry(.42,.09,.19,8),metal,0,-.95);
      mesh(model,jewel,gem,0,-1.105).scale.set(.107,.16,.107);
      for(let i=0;i<8;i++){
        const arch=new T.Group();model.add(arch);arch.rotation.y=tau*i/8;
        wire(arch,[[0,-.72,.43],[0,-.15,.48],[0,.5,.55]],.029);
        wire(arch,[[0,.18,.52],[.093,.34,.48],[.19,.4,.46],[.3,.34,.39],[.36,.18,.36]],.018);
        wire(arch,[[0,.852,.16],[0,.731,.403],[0,.608,.629]],.019);
        wire(arch,[[0,-.388,.464],[.066,-.524,.409],[.176,-.585,.407],[.252,-.51,.336],[.317,-.388,.323]],.015);
        cabochon(arch,pearl,0,-.723,.52,.033);
        mesh(arch,bead,gem,0,.51,.595).scale.setScalar(.05);
      }
      const core=mesh(model,bead,glow,0,-.11);
      const fire=mesh(model,new T.ConeGeometry(.235,.57,24),glow,0,.1);
      const light=new T.PointLight(alloy,1,2);model.add(light);
      if(phase===3){
        for(let i=0;i<8;i++){
          const a=i*tau/8;
          gleam(model,.782*Math.sin(a),.713*Math.cos(a),.292,i%2?.095:.058);
        }
      }
      model.userData.pose=(p,t)=>{
        const v=(phase?[0,.038,.45,1][phase]:failed?1-.97*p:.32+.68*p)*(1+.05*Math.sin(t*7));
        glow.emissiveIntensity=2.7*v;light.intensity=v*2;pane.opacity=.08+v*.18;
        core.scale.set(.26*v,.38*v,.26*v);fire.scale.setScalar(v);
        fire.position.y=-.1+.21*v;fire.rotation.z=.12*Math.sin(t*4);
        model.rotation.y+=t*.48;model.rotation.z+=.09*Math.sin(t*2);
      };
    } else if (theme === 'ropan') {
      // Scalloped coronet with open filigree and alternating marquise stones.
      for (const y of [-.54,-.47,-.32,-.27]) ring(model,.95,.028,y).rotation.x=Math.PI/2;
      mesh(model,new T.CylinderGeometry(.95,.95,.26,96,1,true),metal,0,-.41);
      radial(12,(part,i)=>{
        const h = i%2 ? .32 : .77;
        for (const side of [-1,1]) {
          wire(part,[[0,h,1.04],[side*.07,h*.56,1],[side*.245,.01,.934],[side*.18,-.23,.946],[0,-.27,.96]],.028);
          wire(part,[[0,h*.77,1],[side*.132,.03,.99],[0,-.23,.97]],.017);
        }
        mesh(part,bead,pearl,0,h,1.04).scale.setScalar(.064);
        mesh(part,jewel,gem,0,.04,.992).scale.set(.098,h*.48,.094);
        mesh(part,jewel,gem,0,-.4,.965).scale.set(.105,.081,.068);
      });
      mesh(model,new T.CylinderGeometry(.958,.958,.168,96,1,true),lacquer,0,-.396);
      radial(12,part=>{
        for(const side of [-1,1]){
          wire(part,[[0,-.4,.99],[side*.119,-.329,.984],[side*.24,-.401,.935]],.011);
          cabochon(part,pearl,side*.159,-.417,.959,.021);
        }
        cabochon(part,metal,0,.033,1,.042,.052,.12);
      });
      radial(48,part=>mesh(part,bead,pearl,0,-.54,.966).scale.setScalar(.037));
    } else if (theme === 'tsundere') {
      // Oval cloisonné locket. The shallow hinge keeps the flower in frame.
      const lid=new T.Group(), hinge=new T.Group();
      model.add(hinge);hinge.add(lid);
      hinge.position.set(-.72,0,.05);lid.position.x=.72;
      const enamel=new T.MeshPhysicalMaterial({color:failed?0x363345:stone,roughness:.24,clearcoat:1,metalness:.24});
      mesh(model,bead,metal).scale.set(.79,.94,.19);
      mesh(lid,bead,enamel,0,0,.09).scale.set(.72,.86,.25);
      for(const [r,w,z] of [[.74,.047,.12],[.63,.019,.225]]){
        const rim=ring(lid,r,w);
        rim.scale.y=1.19;rim.position.z=z;
      }
      for(let i=0;i<32;i++){
        const a=i*tau/32;
        mesh(lid,bead,pearl,.69*Math.cos(a),.82*Math.sin(a),.178).scale.setScalar(i%4?.029:.049);
      }
      for(let i=0;i<5;i++){
        const petal=new T.Group();lid.add(petal);petal.rotation.z=i*tau/5;
        mesh(petal,bead,metal,0,.265,.315).scale.set(.17,.267,.056);
        mesh(petal,bead,pearl,0,.27,.345).scale.set(.147,.239,.082);
        mesh(petal,bead,metal,0,.15,.418).scale.set(.015,.127,.012);
        for(const s of [-1,1]){
          wire(petal,[[s*.047,.105,.39],[s*.17,.26,.343],[s*.074,.466,.346],[0,.514,.324]],.012);
          cabochon(petal,pearl,s*.265,.48,.283,.031);
        }
        cabochon(petal,gem,0,.365,.42,.038,.056,.024);
        mesh(petal,jewel,metal,.302,.41,.295).scale.set(.046,.111,.044);
      }
      mesh(lid,bead,metal,0,0,.42).scale.setScalar(.148);
      mesh(lid,jewel,gem,0,0,.475).scale.setScalar(.119);
      ring(model,.135,.04,1.045);
      mesh(model,bead,metal,0,.89).scale.set(.14,.1,.14);
      ring(model,.067,.022,-.95);
      const drop=mesh(model,jewel,gem,0,-1.104);
      drop.scale.set(.102,.156,.102);
      model.rotation.z=-.16;
      model.userData.pose=(p,t)=>{
        hinge.rotation.y=failed?-.34*(1-p):-.08-.075*Math.sin(t);
        model.rotation.z+=failed?-.32*p:.055*Math.sin(t);
        drop.rotation.z=.13*Math.sin(2*t);
      };
    } else if(theme==='moon'){
      gem.vertexColors=true;
      const crescent=new T.Shape();
      crescent.moveTo(.18,1.03);
      crescent.bezierCurveTo(-1.48,.9,-1.32,-1.4,.32,-.97);
      crescent.quadraticCurveTo(.75,-.85,.94,-.39);
      crescent.bezierCurveTo(-.06,-1.05,-.78,.41,.18,1.03);
      const shell=new T.ExtrudeGeometry(crescent,{depth:.105,bevelSize:.047,bevelThickness:.074,bevelSegments:5,curveSegments:40});
      mesh(model,shell,metal,0,0,-.06);
      const inlay=shell.clone(),tint=[];
      for(let i=0;i<inlay.attributes.position.count;i++){
        const k=(1+inlay.attributes.position.getY(i))*.5;
        tint.push(.27+k,.26+.84*k,.44+.87*k);
      }
      inlay.setAttribute('color',new T.Float32BufferAttribute(tint,3));
      const enamel=mesh(model,inlay,gem,.004,-.038,.044);
      enamel.scale.set(.91,.88,.64);
      const star=new T.Group();model.add(star);star.position.set(.355,.205,.1);
      for(let i=0;i<4;i++){
        const ray=mesh(star,jewel,metal);
        ray.scale.set(.085,i%2?.295:.455,.083);ray.rotation.z=i*Math.PI/4;
      }
      mesh(star,bead,pearl,0,0,.07).scale.setScalar(.115);
      for(let i=0;i<11;i++){
        const a=2.48+i*.205;
        mesh(model,bead,pearl,.765*Math.cos(a),.794*Math.sin(a),.19).scale.setScalar(i%2?.031:.06);
      }
      for(const [x,y,r] of [[-.58,.39,.079],[-.59,-.24,.138],[-.23,-.683,.068],[-.39,-.52,.041],[-.694,.05,.052]])gleam(model,x,y,.209,r);
      wire(model,[[.108,.928,-.021],[.286,.794,-.04],[.367,.652,0],[.356,.544,.04]],.011);
      for(let i=0;i<5;i++)cabochon(model,metal,.324+.037*Math.sin(i*.66),.69-i*.053,.044,.022);
      ring(model,.07,.018,-1.015);
      mesh(model,jewel,gem,0,-1.165).scale.set(.087,.15,.087);
      model.position.y=.09;
      model.userData.pose=(p,t)=>{
        star.rotation.z=.14*Math.sin(t)+p*Math.PI/2;
        star.position.y=.2+.05*Math.sin(2*t)-(failed?.56*p:0);
        star.scale.setScalar(failed?1-.7*p:.94+.06*Math.sin(t*3));
      };
    } else if(theme==='butterfly'){
      gem.vertexColors=true;
      if(phase){
        gem.transparent=true;gem.opacity=.58+.11*phase;gem.depthWrite=false;
        if(phase===3)for(const d of [-1,1]){
          gleam(model,.68*d,.846,.271,.101);
          gleam(model,.406*d,.761,.27,.046);
        }
      }
      const wings=[];
      for(const side of [-1,1]){
        const wing=new T.Group();model.add(wing);wing.scale.x=side;
        wings.push({side,wing});
        const top=new T.Shape(),bottom=new T.Shape();
        top.moveTo(.045,-.06);top.bezierCurveTo(.09,.56,.8,.92,1.13,.89);
        top.bezierCurveTo(1.15,.23,.95,-.19,.045,-.06);
        bottom.moveTo(.06,.01);bottom.bezierCurveTo(.92,.02,1.02,-.16,.62,-.8);
        bottom.bezierCurveTo(.28,-.85,.1,-.48,.06,.01);
        for(const outline of [top,bottom]){
          const plate=new T.ExtrudeGeometry(outline,{depth:.045,bevelThickness:.035,bevelSize:.028,bevelSegments:4,curveSegments:24});
          mesh(wing,plate,metal,0,0,-.035);
          const inlay=plate.clone(),tint=[];
          for(let i=0;i<inlay.attributes.position.count;i++){
            const k=inlay.attributes.position.getX(i);
            tint.push(.24+k,.16+k*k,.44+.91*k);
          }
          inlay.setAttribute('color',new T.Float32BufferAttribute(tint,3));
          mesh(wing,inlay,gem,.034,outline===top?.015:-.02,.026).scale.set(.9,.9,.58);
        }
        for(const [x,y] of [[1.08,.84],[1,.42],[.85,.16],[.69,-.33],[.58,-.73]]){
          wire(wing,[[.055,0,.09],[x*.53,y*.36,.1],[x,y,.08]],.016);
        }
        for(const [x,y,r] of [[.88,.58,.09],[.80,.29,.052],[.51,-.435,.105],[.42,-.245,.048]]){
          const mount=ring(wing,r+.008,.012);mount.position.set(x,y,.119);
          if(r>.07){
            for(let i=0;i<9;i++){
              const a=tau*i/9;
              cabochon(wing,metal,x+Math.cos(a)*r*1.36,y+Math.sin(a)*r*1.36,.109,.015);
            }
          }
          mesh(wing,bead,pearl,x,y,.106).scale.set(r,r,.05);
        }
        wire(wing,[[0,.23,0],[.095,.43,0],[.255,.56,0]],.016);
        mesh(wing,bead,metal,.255,.56).scale.setScalar(.042);
      }
      mesh(model,bead,metal).scale.set(.09,.48,.103);
      mesh(model,jewel,pearl,0,.06,.087).scale.set(.073,.215,.07);
      model.userData.pose=(p,t)=>{
        for(const {wing,side} of wings)wing.rotation.y=-side*(phase?[0,1.26,.77,.16+.15*Math.sin(t*2.4)][phase]:failed?.89*p:.31+.23*Math.sin(t*2.4));
        model.rotation.z+=.12+.07*Math.sin(t);
      };
    } else if (theme === 'obsession') {
      // Split garnet heart in a thorn setting.
      const heart=new T.Shape();
      heart.moveTo(0,-.89);
      heart.bezierCurveTo(-.29,-.51,-1.22,.05,-.79,.61);
      heart.bezierCurveTo(-.56,.92,-.18,.8,0,.5);
      heart.bezierCurveTo(.18,.8,.56,.92,.79,.61);
      heart.bezierCurveTo(1.22,.05,.29,-.51,0,-.89);
      if (!failed) {
        // Nested cuts give each facet its own normal and a deep garnet centre.
        const edge=heart.getSpacedPoints(28).slice(0,-1);
        const tiers=[[.005,-.44],[1,-.052],[1,.04],[.76,.285],[.47,.392],[0,.42]];
        const positions=[],tints=[];
        function point(layer,i){
          const [scale,z]=tiers[layer],v=edge[i%edge.length];
          return [v.x*scale,v.y*scale+.035*(1-scale),z];
        }
        function face(a,b,c,brightness){
          positions.push(...a,...b,...c);
          for(let j=0;j<3;j++)tints.push(brightness,brightness,brightness);
        }
        for(let n=0;n<tiers.length-1;n++)for(let i=0;i<edge.length;i++){
          const a=point(n,i),b=point(n,i+1),c=point(n+1,i+1),d=point(n+1,i);
          face(a,c,b,.42+.52*Math.sin(i*13.73+n)**2);
          face(a,d,c,.48+.5*Math.cos(i*7.43+n)**2);
        }
        const cut=new T.BufferGeometry();
        cut.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        cut.setAttribute('color',new T.Float32BufferAttribute(tints,3));
        cut.computeVertexNormals();
        gem.vertexColors=true;gem.side=T.DoubleSide;gem.emissiveIntensity=.055;
        mesh(model,cut,gem);
      }
      else {
        const halves=[];
        for(const side of [-1,1]){
          const outline=new T.Shape();
          outline.moveTo(0,-.89);
          outline.bezierCurveTo(-.29,-.51,-1.22,.05,-.79,.61);
          outline.bezierCurveTo(-.56,.92,-.18,.8,0,.5);
          for(const [x,y] of [[-.12,.18],[.08,.02],[-.055,-.35],[0,-.89]]) outline.lineTo(x*side,y);
          const piece=mesh(model,new T.ExtrudeGeometry(outline,{depth:.16,bevelThickness:.1,bevelSize:.025,bevelSegments:4}),gem);
          piece.scale.x=side;
          halves.push({piece,side});
        }
        model.userData.pose=s=>halves.forEach(({piece,side})=>{
          piece.position.z=.19;
          piece.position.x=-side*(.03+.083*s);
          piece.rotation.z=side*s*.135;
          piece.position.y=side*s*.09;
        });
      }
      for(const sign of [-1,1]){
        const arc = new T.Group();
        model.add(arc);
        arc.scale.x=sign;
        wire(arc,[[0,-1.035,.01],[.55,-.475,.025],[.985,.31,0],[.61,.85,0],[0,.58,0]],.033);
        for(let i=0;i<4;i++){
          const bud=mesh(arc,bead,i%2?metal:pearl,.52+.115*i,-.56+.155*i,.078);
          bud.scale.set(.058,.116,.051);bud.rotation.z=-.8;
        }
        wire(arc,[[.12,.702,.13],[.47,.907,.11],[.842,.781,.097],[1.021,.421,.056],[.988,.17,.05]],.015);
        for(let i=0;i<9;i++){
          const a=.36+i*.251;
          cabochon(arc,i%2?metal:pearl,.563+.462*Math.cos(a),.43+.49*Math.sin(a),.118,i%2?.021:.039);
        }
        mesh(arc,bead,metal,.67,.7,.14).scale.setScalar(.069);
      }
      model.rotation.z=.105;
      if(!failed){
        ring(model,.065,.021,-1.016);
        mesh(model,bead,pearl,0,-1.156).scale.set(.095,.135,.095);
        model.position.y=.155;
      }
    } else {
      mesh(model,jewel,gem).scale.set(.66,1.05,.66);
      for(let i=0;i<3;i++) ring(model,1.04,.022).rotation.set(.8,i*.8,i);
      radial(8,(part,i)=>{
        cabochon(part,pearl,0,1.04,0,.052);
        if(i%2)return;
        gleam(part,0,.87,.326,.117);
        for(const s of [-1,1])wire(part,[[0,1.063,0],[s*.173,.766,.32],[s*.11,.581,.51],[0,.46,.575]],.018);
      });
      ring(model,.118,.026,1.165);
      ring(model,.091,.021,-1.091);
      cabochon(model,pearl,0,-1.228,0,.068,.106,.068);
      model.userData.pose=(_,t)=>{model.rotation.y+=t*.36;model.rotation.z+=.16};
    }
    return model;
  }

  ZQ.createRelic = function(theme, failed=false, palette=null, size=720) {
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
    if(!context) return null;
    const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    renderer.setSize(size,size,false);
    const scene=new T.Scene();
    const camera=new T.PerspectiveCamera(36,1,.1,20);
    const room=new T.RoomEnvironment();
    const pmrem=new T.PMREMGenerator(renderer);
    const env=pmrem.fromScene(room,.035);
    scene.environment=env.texture;
    room.dispose();
    pmrem.dispose();
    let model=sculpt(theme,failed,palette);
    const rim=new T.DirectionalLight(0xffdfc9,1.7);
    rim.position.set(-3,4,1);
    scene.add(model,rim);

    function draw(seconds, tilt=0, reveal=false){
      const p=reveal ? Math.min(1,seconds/1.65) : 1;
      const ease=p*p*(3-2*p);
      camera.position.z=4.55;
      model.rotation.set((theme==='ropan'?.26:0)+Math.sin(seconds*1.4)*.065,
        Math.sin(seconds*1.4)*.23+tilt,Math.sin(seconds)*.05);
      rim.position.x=Math.sin(seconds*2.2)*4;
      if(failed && theme==='ropan'){
        model.rotation.z-=ease*.46;
        model.rotation.x+=ease*.21;
      }
      if(failed && theme==='custom'){
        for(let i=1;i<=3;i++){
          model.children[i].rotation.x=.8+ease*i*.78;
          model.children[i].position.y=-ease*.14*i;
        }
      }
      model.userData.pose?.(ease,seconds);
      renderer.render(scene,camera);
    }
    function releaseModel(){
      const resources=new Set();
      scene.traverse(obj=>{
        if(obj.isMesh){ resources.add(obj.geometry); resources.add(obj.material); if(obj.material.map)resources.add(obj.material.map); }
      });
      resources.forEach(resource=>resource.dispose());
    }
    function swap(next,broken,finish){
      const replacement=sculpt(next,broken,finish);
      releaseModel();
      scene.remove(model);
      model=replacement;
      theme=next;
      failed=broken;
      scene.add(model);
    }
    function dispose(){
      releaseModel();
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
    return {canvas,draw,swap,dispose};
  };
})(window.ZetaQuest);
