// A single transparent stage reused for the reveal, card and export.
(function (ZQ) {
  const T = ZQThree;
  const tau = Math.PI * 2;

  function sculpt(theme, failed, palette) {
    const model = new T.Group();
    const colors = {
      nova:[0xcafaff,0x3862fa],stage:[0xffd389,0xb72067],voyage:[0xffca78,0x07a395],nocturne:[0xe1b578,0x7745af],
      ring:[0xffce93,0xff569c],key:[0xffc990,0xd03762],sword:[0xe7c47f,0x15d4cf],
      home:[0xffc361,0xcd6237],star:[0xffd995,0x9671ff],cup:[0xffbc44,0x0fa77c],hourglass:[0xd1beff,0x8352ff],
      lantern:[0xffbf68,0xff8030],compass:[0xb9edf1,0x07e5be],
      tsundere: [0xffbe93, 0xff548a],
      obsession: [0xd4bcaa, 0xab0027],
      ropan: [0xffbc50, 0x00b798],
      custom: [0xcacaff, 0x8452ff]
    };
    const [alloy, stone] = palette || colors[theme] || colors.custom;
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
    if(theme==='nova'){
      const globe=mesh(model,new T.SphereGeometry(.61,64,40),gem);
      gem.flatShading=false;
      const orbit=new T.Group();model.add(orbit);
      for(const [radius,width] of [[.78,.015],[.86,.047],[.96,.012],[1.04,.009]])ring(orbit,radius,width);
      for(const y of [-.39,-.34,.21,.25,.42]){
        const line=ring(model,Math.sqrt(.61**2-y*y),.009,y);
        line.rotation.x=Math.PI/2;
      }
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
      mesh(model,bead,gem,0,.2,0).scale.set(.409,.62,.409);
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
      cut(box.map(a=>a.map(v=>v*.94)),.53,gem);
      wire(model,[[-.3,.53,0],[-.25,.79,0],[.25,.79,0],[.3,.53,0]],.056);
      for(const x of [-.49,.49]){
        mesh(model,new T.BoxGeometry(.102,1.12,.61),metal,x,0,0);
        mesh(model,new T.BoxGeometry(.186,.17,.06),metal,x,.19,.32);
        for(const y of [-.43,.43])mesh(model,bead,pearl,x,y,.33).scale.setScalar(.033);
        mesh(model,bead,metal,x,-.63,0).scale.setScalar(.095);
      }
      ring(model,.27,.015).position.z=.32;
      cut([[0,.22],[.046,.04],[.22,0],[.046,-.04],[0,-.22],[-.046,-.04],[-.22,0],[-.046,.04]],.035,pearl,.34);
      model.userData.pose=(p,t)=>{
        model.rotation.z+=failed?-1.4*p:.18+.06*Math.sin(t*2);
        model.rotation.y+=(1-p)*3+.24;
      };
    }else if(theme==='nocturne'){
      profile([[0,-.93],[.52,-.93],[.49,-.84],[.19,-.69],[.15,-.51],[.53,-.37],[.56,-.3],[0,-.3]],metal);
      disk(.31,.77,.075,gem);
      for(let i=0;i<12;i++){
        const h=.09+.17*(1+Math.sin(4*i))/2;
        mesh(model,bead,gem,.298*Math.sin(tau*i/12),.46-h,.298*Math.cos(tau*i/12)).scale.set(.067,h,.067);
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
      const orbit=ring(model,1.13,.029);orbit.rotation.set(1.12,.29,-.4);
      const moon=facet(model,0,0,0,.165);
      model.userData.pose=(p,t)=>{
        moon.position.set(1.13*Math.cos(t),1.13*Math.sin(t),0).applyQuaternion(orbit.quaternion);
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
      const drop=facet(model,0,.62,0,.235);drop.scale.y=1.2;
      for(let i=0;i<12;i++)mesh(model,bead,pearl,.405*Math.sin(tau*i/12),.62+.405*Math.cos(tau*i/12),.08).scale.setScalar(.044);
      model.userData.pose=(p,t)=>{model.rotation.z-=.64;drop.rotation.y=t;drop.position.y=.62-(failed?p*.58:0);};
    } else if(theme==='sword'){
      cut([[0,1.24],[.176,.81],[.143,-.45],[-.143,-.45],[-.176,.81]],.1,pearl);
      cut([[0,1.05],[.047,.76],[.038,-.41],[-.038,-.41],[-.047,.76]],.02,gem,.08);
      disk(.095,.61,-.77,gem);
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
      disk(.7,.08,.84);disk(.65,.16,.64,gem);
      for(const s of [-1,1])wire(model,[[.56*s,.6,0],[1*s,.73,0],[.94*s,.24,0],[.44*s,-.08,0]],.069);
      for(let i=0;i<18;i++)mesh(model,bead,pearl,.66*Math.sin(tau*i/18),.65,.66*Math.cos(tau*i/18)).scale.setScalar(.045);
      facet(model,0,.28,.62,.226).scale.y=1.25;
      model.userData.pose=(p,t)=>{model.rotation.x+=.12;model.rotation.z+=failed?p*.59:0;model.rotation.y+=.18*Math.sin(t);};
    } else if(theme==='home'){
      cut([[-.74,-.81],[.74,-.81],[.74,.17],[0,.87],[-.74,.17]],.87,pearl);
      cut([[-1,.12],[0,1.1],[1,.12],[.88,-.01],[0,.83],[-.88,-.01]],1.12,gem);
      mesh(model,new T.BoxGeometry(.29,.75,.29),metal,.49,.58,-.11);
      disk(1,.1,-.9);
      mesh(model,new T.BoxGeometry(.4,.72,.09),metal,0,-.47,.5);
      mesh(model,bead,gem,.109,-.46,.595).scale.setScalar(.052);
      for(const x of [-.46,.46]){
        mesh(model,new T.BoxGeometry(.286,.34,.077),gem,x,-.33,.5);
        mesh(model,new T.BoxGeometry(.03,.35,.03),metal,x,-.33,.56);
        mesh(model,new T.BoxGeometry(.3,.03,.03),metal,x,-.33,.56);
      }
      ring(model,.175,.036,.36).position.z=.462;
      facet(model,0,.36,.47,.14);
      model.userData.pose=(p,t)=>{model.rotation.x+=.18;gem.emissiveIntensity=failed ? .02:.32+.25*Math.sin(t*2);};
    } else if(theme==='hourglass'){
      const glass=new T.MeshPhysicalMaterial({color:stone,transparent:true,opacity:.18,depthWrite:false,roughness:.12,side:T.DoubleSide});
      for(const s of [-1,1]){
        disk(.72,.12,s*.89);disk(.58,.077,s*1,gem);
        profile([[.05,0],[.1,.13],[.45,.45],[.52,.62],[.5,.84]],glass).rotation.z=s<0?Math.PI:0;
      }
      for(let i=0;i<4;i++){
        const a=tau*i/4+Math.PI/4;
        disk(.043,1.74,0).position.set(.639*Math.cos(a),0,.639*Math.sin(a));
      }
      const upper=mesh(model,new T.ConeGeometry(.41,.39,40),gem,0,.46);upper.rotation.z=Math.PI;
      const lower=mesh(model,new T.ConeGeometry(.47,.41,40),gem,0,-.62);
      disk(.019,1,0,pearl);
      model.userData.pose=(p,t)=>{
        const amount=failed?p:.48+.18*Math.sin(t);
        upper.scale.setScalar(1-amount*.88);
        lower.scale.y=.7+amount*.82;lower.position.y=-.84+.205*lower.scale.y;
        model.rotation.z+=.2;
      };
    } else if(theme==='compass'){
      const dial=new T.MeshStandardMaterial({color:failed?0x232131:0x053342,roughness:.35,metalness:.46});
      const disc=mesh(model,new T.CylinderGeometry(1,1,.22,80),dial);
      disc.rotation.x=Math.PI/2;
      for(const [r,w,z] of [[1.02,.067,.08],[.92,.015,.12],[.7,.012,.125],[.36,.009,.126]])
        ring(model,r,w).position.z=z;
      ring(model,.133,.037,1.16);
      radial(48,(part,i)=>{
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
      model.userData.pose=(p,t)=>{needle.rotation.z=failed?t*3.4+Math.sin(t*5)*.9:Math.pow(1-p,2)*9+Math.sin(p*22)*(1-p)*.52;};
    } else if(theme==='lantern'){
      const glow=new T.MeshStandardMaterial({color:stone,emissive:stone,roughness:.15});
      const pane=new T.MeshPhysicalMaterial({color:alloy,transparent:true,opacity:.17,depthWrite:false,roughness:.12});
      mesh(model,new T.CylinderGeometry(.54,.42,1.19,8),pane,0,-.1);
      ring(model,.255,.045,1.02);
      for(const [r,h,y] of [[.6,.09,.51],[.66,.08,.59],[.51,.12,-.72],[.43,.07,-.82],[.15,.105,.87]]){
        mesh(model,new T.CylinderGeometry(r,r,h,8),metal,0,y);
      }
      mesh(model,new T.CylinderGeometry(.16,.63,.26,8),metal,0,.73);
      mesh(model,new T.CylinderGeometry(.42,.09,.19,8),metal,0,-.95);
      mesh(model,jewel,gem,0,-1.105).scale.set(.107,.16,.107);
      for(let i=0;i<8;i++){
        const arch=new T.Group();model.add(arch);arch.rotation.y=tau*i/8;
        wire(arch,[[0,-.72,.43],[0,-.15,.48],[0,.5,.55]],.029);
        wire(arch,[[0,.18,.52],[.093,.34,.48],[.19,.4,.46],[.3,.34,.39],[.36,.18,.36]],.018);
        mesh(arch,bead,gem,0,.51,.595).scale.setScalar(.05);
      }
      const core=mesh(model,bead,glow,0,-.11);
      const fire=mesh(model,new T.ConeGeometry(.235,.57,24),glow,0,.1);
      const light=new T.PointLight(alloy,1,2);model.add(light);
      model.userData.pose=(p,t)=>{
        const v=(failed?1-.97*p:.32+.68*p)*(1+.05*Math.sin(t*7));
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
      radial(48,part=>mesh(part,bead,pearl,0,-.54,.966).scale.setScalar(.037));
    } else if (theme === 'tsundere') {
      // Hinged rose-gold keepsake, scalloped pearls and an enamel heart.
      const outline=new T.Shape();
      outline.moveTo(0,-.93);
      outline.bezierCurveTo(-.29,-.66,-1.02,-.28,-.97,.32);
      outline.bezierCurveTo(-.93,.92,-.32,.97,0,.56);
      outline.bezierCurveTo(.32,.97,.93,.92,.97,.32);
      outline.bezierCurveTo(1.02,-.28,.29,-.66,0,-.93);
      const shell=new T.ExtrudeGeometry(outline,{depth:.065,bevelThickness:.052,bevelSize:.045,bevelSegments:5,curveSegments:20});
      const enamel=new T.MeshPhysicalMaterial({color:failed?0x30283c:stone,metalness:.22,roughness:.23,clearcoat:1,emissive:stone,emissiveIntensity:failed?.015:.07});
      const wine=new T.MeshStandardMaterial({color:failed?0x151522:0x610f30,metalness:.28,roughness:.4});
      const body=new T.Group();
      model.add(body);
      const lid=new T.Group(),hinge=new T.Group();
      body.add(hinge);hinge.add(lid);
      hinge.position.set(-.92,.06,.155);lid.position.set(.92,-.06,0);
      const contour=outline.getSpacedPoints(56);
      function rimOf(parent,k,z,r){
        wire(parent,contour.map(v=>[v.x*k,v.y*k,z]),r);
      }
      mesh(body,shell,metal,0,0,-.11);
      mesh(body,shell,wine,0,0,-.04).scale.set(.92,.92,.65);
      rimOf(body,.92,.065,.023);
      mesh(body,shell,gem,0,-.01,.042).scale.set(.62,.62,.45);
      mesh(lid,shell,metal);
      const dome=shell.clone(),pos=dome.attributes.position,colors=[];
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        const depth=Math.max(0,1-x*x-y*y);
        const engraving=.72+.18*Math.cos(48*Math.atan2(y,x)+depth*3);
        const strength=(.47+.52*depth)*engraving;
        colors.push(strength,strength*.86,strength*.95);
        if(z>0)pos.setZ(i,z+.11*depth);
      }
      dome.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      dome.computeVertexNormals();
      enamel.vertexColors=true;
      mesh(lid,dome,enamel,0,0,.062).scale.set(.88,.88,.78);
      rimOf(lid,.84,.151,.017);
      rimOf(lid,.98,.117,.024);
      for(let i=0;i<56;i+=2){
        const v=contour[i];
        mesh(lid,bead,pearl,v.x*.93,v.y*.93,.124).scale.setScalar(.032);
      }
      const bail=ring(body,.164,.041,1.01);
      bail.position.z=.012;
      mesh(body,bead,metal,0,.81,.02).scale.set(.125,.16,.105);
      for(const x of [-.94,.94])mesh(body,new T.CylinderGeometry(.064,.064,.28,20),metal,x,.06,.13);
      // Guilloché rays and a brilliant-cut marquise at the clasp.
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,r=i%2?.29:.405;
        const ray=mesh(lid,jewel,metal,Math.sin(a)*r*.64,Math.cos(a)*r*.64,.247);
        ray.scale.set(.046,r*.63,.028);ray.rotation.z=-a;
      }
      mesh(lid,bead,metal,0,0,.25).scale.set(.19,.235,.068);
      mesh(lid,jewel,pearl,0,0,.29).scale.set(.146,.19,.096);
      const drop=new T.Group();body.add(drop);drop.position.y=-.94;
      ring(drop,.065,.018,-.048);
      mesh(drop,jewel,gem,0,-.21,0).scale.set(.092,.15,.081);
      body.position.y=.08;
      body.scale.setScalar(.91);
      model.userData.pose=(p,t)=>{
        const open=failed?.45*(1-p):p*(.78+.18*Math.sin(t*1.24));
        hinge.rotation.y=-open;
        body.rotation.y=-.05+open*.12;
        body.rotation.z=failed?-.25*p:.09;
        drop.rotation.z=Math.sin(t*2.15)*.17;
        enamel.emissiveIntensity=failed?.01:.08+.055*Math.sin(t*1.35);
      };
    } else if (theme === 'obsession') {
      // Split garnet heart in a thorn setting.
      const heart=new T.Shape();
      heart.moveTo(0,-.89);
      heart.bezierCurveTo(-.29,-.51,-1.22,.05,-.79,.61);
      heart.bezierCurveTo(-.56,.92,-.18,.8,0,.5);
      heart.bezierCurveTo(.18,.8,.56,.92,.79,.61);
      heart.bezierCurveTo(1.22,.05,.29,-.51,0,-.89);
      const shape = new T.ExtrudeGeometry(heart,{depth:.13,bevelThickness:.24,bevelSize:.084,bevelSegments:4,curveSegments:10});
      shape.center();
      const faces = shape.attributes.position;
      for(let i=0;i<faces.count;i++){
        const x=faces.getX(i), y=faces.getY(i);
        faces.setZ(i,faces.getZ(i)*(1.28-.59*(x*x+y*y)));
      }
      shape.computeVertexNormals();
      if (!failed) mesh(model,shape,gem);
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
        wire(arc,[[0,-1.12,.02],[.82,-.24,.12],[1,.57,.03],[.59,.97,0],[.04,.61,.06]],.046);
        wire(arc,[[0,-.96,.22],[.65,-.35,.3],[1.18,.4,-.12],[.89,.9,-.22]],.019);
        for(let i=0;i<5;i++){
          const spike=mesh(arc,new T.ConeGeometry(.08,.42-i*.04,7),metal,.33+i*.17,-.94+i*.2,.12);
          spike.rotation.z=-2.15+i*.21;
        }
      }
      if (!failed) mesh(model,bead,metal,0,.19,.415).scale.set(.127,.127,.042);
      if (!failed) mesh(model,new T.ConeGeometry(.12,.4,12),metal,0,-.064,.415).scale.z=.36;
    } else {
      mesh(model,jewel,gem).scale.set(.66,1.05,.66);
      for(let i=0;i<3;i++) ring(model,1.04,.022).rotation.set(.8,i*.8,i);
      radial(8,part=>mesh(part,bead,pearl,0,1.04,0).scale.setScalar(.055));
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
        if(obj.isMesh){ resources.add(obj.geometry); resources.add(obj.material); }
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
