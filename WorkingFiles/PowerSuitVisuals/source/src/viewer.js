/* =====================================================================
   6. VIEWER
   ===================================================================== */
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.NoToneMapping;   // keep paint true to its hex value
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(0,0);renderer.autoClear=false;
const scene=new THREE.Scene();scene.add(root);
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(),0.03).texture;
const camera=new THREE.PerspectiveCamera(30,1,0.03,40),controls=new THREE.OrbitControls(camera,canvas);
Object.assign(controls,{enableDamping:true,dampingFactor:0.09,minDistance:0.16,maxDistance:9,maxPolarAngle:PI*0.54,zoomSpeed:0.9});
const key=new THREE.DirectionalLight(0xfff1e0,0.56);key.position.set(2.2,3.9,3.0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=3;key.shadow.bias=-0.0003;key.shadow.normalBias=0.006;
Object.assign(key.shadow.camera,{left:-1.35,right:1.35,top:1.6,bottom:-1.5,near:0.5,far:11});key.target.position.set(0,0.95,0);scene.add(key,key.target);
const rim=new THREE.DirectionalLight(0xbdd2ff,0.70);rim.position.set(-2.8,2.6,-3.4);scene.add(rim);
const rim2=new THREE.DirectionalLight(0xffe2c4,0.30);rim2.position.set(3.2,1.6,-2.6);scene.add(rim2);
scene.add(new THREE.HemisphereLight(0xe2e8f2,0x3a332c,0.12));
const lamp=new THREE.SpotLight(0xffeaf1,0.55,5,0.34,0.7,1),lampT=new THREE.Object3D();lamp.position.set(0.207,0.200,0.10);lampT.position.set(0.24,-1.3,2.2);B.clav_l.add(lamp,lampT);lamp.target=lampT;
const floor=new THREE.Mesh(new THREE.CircleGeometry(3.2,72),new THREE.MeshStandardMaterial({map:TX.floor,transparent:true,roughness:0.92,metalness:0,envMapIntensity:0.25}));
floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{redraws.forEach(f=>f());dirty=true;});

/* ambient occlusion: a half-cost screen pass multiplied over the anti-aliased render */
const AO=(function(){
  const nm=new THREE.MeshNormalMaterial(),rt=new THREE.WebGLRenderTarget(4,4,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});rt.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
  const ra=new THREE.WebGLRenderTarget(4,4),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;qs.add(q);
  const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const ao=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tN:{value:rt.texture},tD:{value:rt.depthTexture},P:{value:new THREE.Matrix4()},I:{value:new THREE.Matrix4()},R:{value:0.075}},vertexShader:vs,
    fragmentShader:'varying vec2 u;uniform sampler2D tN,tD;uniform mat4 P,I;uniform float R;vec3 vp(vec2 c){vec4 q=I*vec4(c*2.-1.,texture2D(tD,c).x*2.-1.,1.);return q.xyz/q.w;}void main(){float d=texture2D(tD,u).x;if(d>=1.){gl_FragColor=vec4(1.);return;}vec3 p=vp(u),n=normalize(texture2D(tN,u).xyz*2.-1.);float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,o=0.;vec2 s=vec2(P[0][0],P[1][1])*.5*R/max(.05,-p.z);s=min(s,vec2(.12));for(int i=0;i<18;i++){float f=(float(i)+.5)/18.;float t=a+float(i)*2.3999632;vec2 c=u+vec2(cos(t),sin(t))*sqrt(f)*s;if(texture2D(tD,c).x>=1.)continue;vec3 v=vp(c)-p;float l=length(v)+1e-5;o+=max(0.,dot(n,v/l)-.09)*smoothstep(R*1.7,R*.25,l);}o=clamp(1.-o/18.*2.5,0.,1.);gl_FragColor=vec4(vec3(o),1.);}'});
  const bl=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{t:{value:ra.texture},s:{value:new THREE.Vector2()}},vertexShader:vs,
    fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 s;void main(){float a=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++)a+=texture2D(t,u+(vec2(float(x),float(y))+.5)*s).x;a/=16.;gl_FragColor=vec4(mix(vec3(.16,.17,.20),vec3(1.),a),1.);}'});
  return {size(w,h){rt.setSize(w,h);ra.setSize(w,h);bl.uniforms.s.value.set(1/w,1/h);},
    run(){
      const bg=scene.environment,sh=renderer.shadowMap.autoUpdate;scene.overrideMaterial=nm;renderer.shadowMap.autoUpdate=false;scene.environment=null;
      renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);scene.overrideMaterial=null;scene.environment=bg;renderer.shadowMap.autoUpdate=sh;
      ao.uniforms.P.value.copy(camera.projectionMatrix);ao.uniforms.I.value.copy(camera.projectionMatrixInverse);
      q.material=ao;renderer.setRenderTarget(ra);renderer.clear();renderer.render(qs,qc);
      q.material=bl;renderer.setRenderTarget(null);renderer.render(qs,qc);
    }};
})();

/* ================= state ================= */
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const state={layers:{pack:true,chest:true,legs:true,wrist:true},view:'three-quarter',pose:'stand',clay:false,explode:false,tint:false,focus:null};
let dirty=true;
const CLAY={def:std(0xa9a49c,0,0.72,'clay'),dk:std(0x6f6d6a,0,0.75,'clay')};
function syncVisibility(){
  const fp=cur.fpp>0.5;
  MODULES.forEach(m=>m.meshes.forEach(me=>{const arm=/arm_[lr]$/.test(me.userData.socket);me.visible=state.layers[m.layer]&&(!fp||(arm&&m.id!=='UpperArmLame'));}));
  BODY.forEach(b=>{b.visible=fp?/_(arm|fore|hand)_/.test(b.name):!state.explode;});lamp.visible=state.layers.chest&&!fp;FLEX.mesh.visible=state.layers.wrist&&state.layers.pack&&!fp&&!state.explode;floor.visible=true;dirty=true;
}
function syncMaterials(){
  MODULES.forEach(m=>m.meshes.forEach(me=>{me.userData.mats=me.userData.mats||me.material;me.material=state.clay?me.userData.mats.map(x=>[MAT.orange,MAT.orangeLt,MAT.white,MAT.label,MAT.tag,MAT.tagS].includes(x)?CLAY.def:x===MAT.glass?MAT.glass:CLAY.dk):me.userData.mats;}));
  MAT.body.color.copy(col(state.tint?0x65814A:0x202327));FLEX.mesh.material=state.clay?[CLAY.dk]:[MAT.braid];dirty=true;
}

/* ================= panel ================= */
$('v-stats').innerHTML=[[STATS.modules,'modules'],[STATS.parts,'rigid meshes'],[(STATS.tris/1000).toFixed(1)+'k','triangles, whole suit'],[STATS.slots.size,'material slots']].map(a=>'<div class="stat"><b>'+a[0]+'</b><span>'+a[1]+'</span></div>').join('');
function renderPanel(){
  $('breakdown').innerHTML=LAYERS.map(L=>{
    const on=state.layers[L.id];
    return '<div class="group'+(on?'':' off')+'" data-group="'+L.id+'"><div class="group-head"><h3>'+esc(L.label)+'</h3><span class="state">'+(on?'shown':'hidden')+'</span></div>'+MODULES.filter(m=>m.layer===L.id).map(m=>'<article class="mod"><h4>'+esc(m.name)+'</h4><dl class="spec"><dt>Socket</dt><dd class="sock">'+m.sockets.join(' / ')+'</dd><dt>Bounds'+(m.sockets.length>1?' (each)':'')+'</dt><dd>'+m.dims.join(' × ')+' cm</dd><dt>Triangles'+(m.sockets.length>1?' (each)':'')+'</dt><dd>'+m.tris.toLocaleString('en-US')+'</dd><dt>Material slots</dt><dd>'+m.slots.length+'</dd></dl><p class="slots">'+m.slots.join(' · ')+'</p><p class="note">'+m.note+'</p></article>').join('')+'</div>';
  }).join('');
}
$('layers').innerHTML=LAYERS.map(L=>'<button class="layer" data-layer="'+L.id+'" aria-pressed="true"><span class="sw"></span><span>'+esc(L.label)+'</span></button>').join('');
$('layers').addEventListener('click',e=>{const b=e.target.closest('.layer');if(!b)return;const id=b.dataset.layer;state.layers[id]=!state.layers[id];b.setAttribute('aria-pressed',state.layers[id]);syncVisibility();renderPanel();});

/* ================= camera, pose and exploded-view transitions ================= */
let cur=Object.assign({},POSE0),expl=0,tween=null;
const FPOSE=Object.assign({},POSE0,FPP_ARM,{fpp:1});
applyPose(FPOSE);root.updateMatrixWorld(true);
const EYE=new V3(0,1.735,0.085),FT=B.fore_l.localToWorld(new V3(0.045,-0.135,0.045));
applyPose(POSE0);
const VIEWS={
  'front':{pos:new V3(0,1.05,4.85),tgt:new V3(0,0.92,0),fov:28},'side':{pos:new V3(4.85,1.05,-0.02),tgt:new V3(0,0.92,-0.02),fov:28},
  'back':{pos:new V3(0,1.30,-4.85),tgt:new V3(0,0.92,0),fov:28},'three-quarter':{pos:new V3(2.70,1.55,3.80),tgt:new V3(0,0.92,0),fov:28},
  'fpp':{pos:EYE,tgt:FT,fov:58}
};
const HINT='Drag to orbit · scroll to zoom · right-drag to pan',press=(sel,k,val)=>document.querySelectorAll(sel).forEach(b=>b.setAttribute('aria-pressed',b.dataset[k]===val));
function fit(v){const a=camera.aspect;return v===VIEWS.fpp||a>0.72?1:0.72/a;}
function go(opt,instant){
  opt=opt||{};const s0=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),w={t0:performance.now(),dur:(instant||reduceMotion)?0:700,p0:Object.assign({},cur),p1:state.view==='fpp'?FPOSE:POSES[state.pose],e0:expl,e1:state.explode&&state.view!=='fpp'?1:0};
  if(opt.cam){const v=VIEWS[state.view],s1=new THREE.Spherical().setFromVector3(v.pos.clone().sub(v.tgt));s1.radius*=fit(v)*(state.explode&&state.view!=='fpp'?1.16:1);let d=s1.theta-s0.theta;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;Object.assign(w,{cam:1,s0,s1,d,g0:controls.target.clone(),g1:v.tgt.clone(),f0:camera.fov,f1:v.fov});}
  else if(tween&&tween.cam){const o=tween;Object.assign(w,{cam:1,s0,s1:o.s1,g0:controls.target.clone(),g1:o.g1,f0:camera.fov,f1:o.f1});let d=o.s1.theta-s0.theta;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;w.d=d;}
  tween=w;dirty=true;
}
function setExplode(k){expl=expK=k;MODULES.forEach(m=>m.meshes.forEach(me=>place(me)));}
const sph=new THREE.Spherical();
function step(now){
  const w=tween,r=w.dur?Math.min(1,(now-w.t0)/w.dur):1,k=r<0.5?4*r*r*r:1-Math.pow(-2*r+2,3)/2,was=cur.fpp>0.5;
  for(const q in POSE0)cur[q]=lerp(w.p0[q],w.p1[q]||0,k);applyPose(cur);setExplode(lerp(w.e0,w.e1,k));if((cur.fpp>0.5)!==was)syncVisibility();
  if(w.cam){controls.target.lerpVectors(w.g0,w.g1,k);sph.set(lerp(w.s0.radius,w.s1.radius,k),lerp(w.s0.phi,w.s1.phi,k),w.s0.theta+w.d*k);camera.position.setFromSpherical(sph).add(controls.target);camera.fov=lerp(w.f0,w.f1,k);camera.updateProjectionMatrix();camera.lookAt(controls.target);}
  if(r>=1)tween=null;dirty=true;
}
function setView(n,i){state.view=n;press('.viewbtn','view',n);$('hint').textContent=n==='fpp'?'Arm meshes only, as in first person':HINT;go({cam:1},i);}
function setPose(n,i){state.pose=n;press('.posebtn','pose',n);const out=state.view==='fpp';if(out){setView('three-quarter',i);}else go({},i);}
$('views').addEventListener('click',e=>{const b=e.target.closest('.viewbtn');if(b)setView(b.dataset.view);});
$('poses').addEventListener('click',e=>{const b=e.target.closest('.posebtn');if(b)setPose(b.dataset.pose);});
$('modes').addEventListener('click',e=>{const b=e.target.closest('.layer');if(!b)return;const k=b.dataset.mode;state[k]=!state[k];b.setAttribute('aria-pressed',state[k]);if(k==='explode'){syncVisibility();go({cam:1});}else syncMaterials();});
controls.addEventListener('start',()=>{if(tween&&tween.cam)delete tween.cam;if(state.view!=='fpp')press('.viewbtn','view',null);});
controls.addEventListener('change',()=>{dirty=true;});
function resize(){
  const w=canvas.clientWidth||1,h=canvas.clientHeight||1,d=Math.min(window.devicePixelRatio||1,2);renderer.setPixelRatio(d);renderer.setSize(w,h,false);AO.size(Math.round(w*Math.min(d,1.25)),Math.round(h*Math.min(d,1.25)));
  camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;
}
new ResizeObserver(resize).observe(canvas);resize();
function draw(){renderer.setRenderTarget(null);renderer.clear();renderer.render(scene,camera);AO.run();}
syncVisibility();syncMaterials();renderPanel();setView('three-quarter',true);
window.__viewer={THREE,buildPair,scene,root,B,BODY,SOCK,MODULES,STATS,FLEX,state,camera,controls,MAT,setView,setPose,go,applyPose,setExplode,POSES,FPOSE,cur,draw,syncMaterials,syncVisibility,redraw(){dirty=true;}};
(function loop(now){requestAnimationFrame(loop);if(tween)step(now||performance.now());else controls.update();if(dirty){dirty=false;draw();}})();
