const canvas=document.getElementById('view');
const col=h=>new THREE.Color(h).convertSRGBToLinear();
const reduceMotion=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ================= canvas textures ================= */
const redraws=[],DISPLAY='"Barlow Condensed","Arial Narrow",Arial,sans-serif';
function canvasTex(w,h,draw,repeat){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');draw(ctx,w,h);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
  if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat[0],repeat[1]);}
  else redraws.push(()=>{ctx.clearRect(0,0,w,h);draw(ctx,w,h);t.needsUpdate=true;});
  return t;
}
function drawHazard(g,w,h){g.fillStyle='#e9b81c';g.fillRect(0,0,w,h);g.fillStyle='#17191c';for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(i*w,h);g.lineTo(i*w+w/2,h);g.lineTo(i*w+w*1.5,0);g.lineTo(i*w+w,0);g.closePath();g.fill();}}
function drawBraid(g,w,h){g.fillStyle='#1d2023';g.fillRect(0,0,w,h);g.lineWidth=5;for(let i=-3;i<7;i++){g.strokeStyle='#6b727a';g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+h,h);g.stroke();g.strokeStyle='#474d54';g.beginPath();g.moveTo(i*16+h,0);g.lineTo(i*16,h);g.stroke();}}
function drawLabel(g,w,h){g.fillStyle='#d9d9d6';g.fillRect(0,0,w,h);g.fillStyle='#2e3238';g.textBaseline='middle';g.font='700 96px '+DISPLAY;g.fillText('PS-01',18,h*0.40);g.font='600 33px '+DISPLAY;g.fillText('BIOFUEL CORE  /  TIER 1',20,h*0.82);g.fillStyle='#e57a25';g.fillRect(w-112,20,92,h-40);g.fillStyle='#2e3238';g.font='700 64px '+DISPLAY;g.textAlign='center';g.fillText('T1',w-66,h*0.52);g.textAlign='left';}
function drawTag(g,w,h){g.fillStyle='#d9d9d6';g.fillRect(0,0,w,h);g.fillStyle='#2e3238';g.textBaseline='middle';g.font='700 92px '+DISPLAY;g.fillText('01',12,h*0.40);g.font='600 30px '+DISPLAY;g.fillText('POWER SUIT',14,h*0.84);g.fillStyle='#e57a25';for(let i=0;i<3;i++){g.beginPath();g.moveTo(130+i*36,62);g.lineTo(150+i*36,16);g.lineTo(170+i*36,16);g.lineTo(150+i*36,62);g.fill();}}
function drawTagS(g,w,h){g.fillStyle='#d9d9d6';g.fillRect(0,0,w,h);g.fillStyle='#2e3238';g.textBaseline='middle';g.textAlign='center';g.font='700 58px '+DISPLAY;g.fillText('BIOFUEL',w/2,h*0.54);g.textAlign='left';}
function drawFloor(g,w,h){
  const cx=w/2,cy=h/2,ppm=w/6.4,grd=g.createRadialGradient(cx,cy,0,cx,cy,w/2);
  grd.addColorStop(0,'rgba(112,115,119,1)');grd.addColorStop(0.45,'rgba(98,101,105,1)');grd.addColorStop(0.72,'rgba(84,87,92,0.7)');grd.addColorStop(0.97,'rgba(70,74,80,0)');
  g.fillStyle=grd;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-atop';
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<9000;i++){g.fillStyle=rnd()>0.5?'rgba(255,255,255,0.035)':'rgba(0,0,0,0.05)';g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*3);}
  g.strokeStyle='rgba(28,30,34,0.35)';g.lineWidth=2;for(let m=-3;m<=3;m+=1){g.beginPath();g.moveTo(cx+(m+0.5)*ppm,0);g.lineTo(cx+(m+0.5)*ppm,h);g.stroke();g.beginPath();g.moveTo(0,cy+(m+0.5)*ppm);g.lineTo(w,cy+(m+0.5)*ppm);g.stroke();}
  g.strokeStyle='rgba(226,180,34,0.6)';g.lineWidth=7;g.setLineDash([44,22]);g.beginPath();g.arc(cx,cy,0.95*ppm,0,PI*2);g.stroke();g.setLineDash([]);
  g.fillStyle='rgba(233,230,224,0.6)';g.font='700 56px '+DISPLAY;g.textAlign='center';g.textBaseline='middle';g.fillText('FRONT',cx,cy+1.16*ppm);g.globalCompositeOperation='source-over';
}
const TX={hazard:canvasTex(64,64,drawHazard,[34,34]),hazardTube:canvasTex(64,64,drawHazard,[8,1]),braid:canvasTex(64,64,drawBraid,[2,2]),label:canvasTex(512,200,drawLabel),tag:canvasTex(256,140,drawTag),tagS:canvasTex(256,74,drawTagS),floor:canvasTex(1536,1536,drawFloor)};

/* ================= materials: userData.slot is the material slot name in the export =================
   Painted surfaces get a small shader patch: edge chips where the wear mask is high, plus broad roughness variation. */
const GLSL_NOISE='float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}';
function std(hex,metalness,roughness,slot,extra,wear){
  const m=new THREE.MeshStandardMaterial(Object.assign({color:col(hex),metalness,roughness,envMapIntensity:metalness>0.5?0.95:0.42},extra||{}));
  m.name=slot;m.userData.slot=slot;
  if(wear){
    const [amt,cr,cg,cb,cm]=wear;
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float wear;varying float vWear;varying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWear=wear;vOP=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWear;varying vec3 vOP;'+GLSL_NOISE)
        .replace('#include <color_fragment>','#include <color_fragment>\nfloat nA=vn(vOP*14.),nB=vn(vOP*95.)*.6+vn(vOP*230.)*.4;float chip=smoothstep(.60,.68,vWear*'+amt.toFixed(2)+'*(.20+.95*nA)+nB*.40-.04)*step(.02,vWear);float rub=vWear*.35*(1.-chip);diffuseColor.rgb*=.93+.13*nA;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25+.02,rub);diffuseColor.rgb=mix(diffuseColor.rgb,vec3('+[cr,cg,cb].map(x=>x.toFixed(3)).join(',')+'),chip);')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(.82+.36*nA),.42,chip);')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,'+cm.toFixed(2)+',chip);');
    };
    m.customProgramCacheKey=()=>'wear'+wear.join();
  }
  return m;
}
const MAT={
  orange:std(0xE57A25,0.05,0.50,'Paint_Orange',null,[0.54,0.17,0.17,0.18,0.7]),
  orangeLt:std(0xFA9549,0.05,0.46,'Paint_Orange_Light',null,[0.4,0.20,0.20,0.21,0.7]),
  gun:std(0x2E3238,0.62,0.50,'Steel_Gunmetal',null,[0.55,0.30,0.315,0.34,0.95]),
  steel:std(0x7d848c,0.95,0.34,'Steel_Spring',null,[0.3,0.5,0.52,0.55,1]),
  white:std(0xD9D9D6,0,0.46,'Ceramic_White',null,[0.42,0.24,0.245,0.25,0.2]),
  rod:std(0xc9ced3,1,0.18,'Chrome_Rod'),bolt:std(0x757c84,0.92,0.38,'Steel_Fastener'),
  dark:std(0x0f1113,0.2,0.75,'Recess_Dark'),rubber:std(0x191b1d,0,0.88,'Rubber'),strap:std(0x3f444b,0,0.94,'Webbing'),
  hazard:std(0xffffff,0.05,0.55,'Decal_Hazard',{map:TX.hazard}),hazardTube:std(0xffffff,0.05,0.55,'Decal_Hazard',{map:TX.hazardTube}),
  label:std(0xffffff,0,0.48,'Decal_Labels',{map:TX.label}),tag:std(0xffffff,0,0.48,'Decal_Labels',{map:TX.tag}),tagS:std(0xffffff,0,0.48,'Decal_Labels',{map:TX.tagS}),
  braid:std(0xffffff,0.4,0.62,'Braided_Conduit',{map:TX.braid}),
  glass:std(0xffc04a,0,0.05,'Glass_Amber',{transparent:true,opacity:0.26,depthWrite:false}),
  fluid:std(0xc06a00,0,0.35,'Emissive_Amber',{emissive:col(0xffa21a),emissiveIntensity:1.0}),fluidDim:std(0x2f1f06,0,0.4,'Glass_Amber_Empty',{emissive:col(0x4a2d00),emissiveIntensity:0.5}),
  ledG:std(0x1f6b45,0,0.4,'Emissive_LED_Green',{emissive:col(0x5dffa6),emissiveIntensity:0.9}),ledA:std(0x8a5600,0,0.4,'Emissive_LED_Amber',{emissive:col(0xffb02e),emissiveIntensity:1.0}),
  quartz:std(0xe8d2dc,0,0.15,'Quartz_Lens',{emissive:col(0xffe3ee),emissiveIntensity:0.85}),
  body:std(0x202327,0,0.82,'REF_Undersuit'),joint:std(0x17191c,0,0.88,'REF_Joint'),visor:std(0x06070a,0.4,0.10,'REF_Visor')
};
