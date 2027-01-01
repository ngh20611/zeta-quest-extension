// One reusable WebGL stage for the chapter concept. No scene or player data leaves this page.
window.morningStage=(()=>{
  const T=window.ZQThree;
  let renderer,scene,camera,table,first,second,frame,tilt=0,goal=0;
  const steam=[],motion=matchMedia('(prefers-reduced-motion: reduce)');
  function build(){
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!context)return;
    renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    renderer.setSize(840,480,false);
    scene=new T.Scene();
    camera=new T.OrthographicCamera(-2.45,2.45,1.4,-1.4,.1,40);
    camera.position.set(0,3.5,8);camera.lookAt(0,.65,0);
    const room=new T.RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
    scene.environment=pm.fromScene(room,.035).texture;room.dispose();pm.dispose();
    const light=new T.DirectionalLight(0xffd5a9,1.55);
    light.position.set(-3,4,-3);scene.add(light);
    const cups = window.ZetaQuest.createCoffeeTable();
    ({table, first, second} = cups);
    steam.push(...cups.steam);
    scene.add(table);
    first.g.rotation.y=.33;second.g.rotation.y=-.23;
    canvas.onpointermove=e=>{goal=((e.clientX-canvas.getBoundingClientRect().left)/canvas.clientWidth-.5)*.56};
    canvas.onpointerleave=()=>{goal=0};
  }
  function stop(){cancelAnimationFrame(frame)}
  function show(host,n){
    stop();if(!host)return;
    if(T && window.ZetaQuest?.createCoffeeTable && !renderer) build();
    if(!renderer){host.innerHTML='<img src="../assets/morning-'+n+'.webp" alt="">';return}
    host.append(renderer.domElement);
    const pair=n>=2;
    first.g.position.set(pair?-.79:0,0,pair?.47:0);
    first.handle.scale.x=pair?-1:1;
    first.g.rotation.y=pair?.14:.12;
    second.g.visible=pair;second.g.position.set(.91,0,-.45);
    second.fill.visible=n===3;
    first.fill.visible=n>0;
    table.scale.setScalar(pair?1.02:1.36);
    table.position.y=pair?.03:-.24;
    goal=tilt=0;
    function paint(ms){
      const t=ms/1000;
      tilt+=(goal-tilt)*.09;
      table.rotation.y=tilt+.06*Math.sin(t*.84);
      for(const {curl,j} of steam){
        curl.position.y=1.13+.04*Math.sin(t*1.75+j);
        curl.rotation.z=.14*Math.sin(t*1.6+j);
        curl.material.opacity=.15+.07*Math.sin(t*2+j);
      }
      renderer.render(scene,camera);
      if(!motion.matches&&!document.hidden&&host.isConnected)frame=requestAnimationFrame(paint);
    }
    paint(0);
  }
  return {stop,show};
})();
