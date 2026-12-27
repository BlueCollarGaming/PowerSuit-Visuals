/* =====================================================================
   2. SKELETON AND MANNEQUIN PROXY
   Joint chain is a real hierarchy so poses can test clearances. The helmet is an
   oversized clearance volume, not a likeness of the in-game helmet.
   ===================================================================== */
const J={pelvis:[0,0.98,0],spine:[0,1.10,0],chest:[0,1.33,0],head:[0,1.585,0],clav:[0.06,1.47,0],arm:[0.223,1.47,-0.005],hip:[0.108,0.94,0]};
const LEN={upper:0.285,fore:0.265,thigh:0.44,calf:0.405};
const root=new THREE.Group();root.name='PowerSuit_T1';
const bone=(p,pos)=>{const g=new THREE.Group();g.position.set(pos[0],pos[1],pos[2]);p.add(g);return g;};
const rel=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mx=a=>[-a[0],a[1],a[2]];
const B={};
B.pelvis=bone(root,J.pelvis);B.spine=bone(B.pelvis,rel(J.spine,J.pelvis));B.chest=bone(B.spine,rel(J.chest,J.spine));B.head=bone(B.chest,rel(J.head,J.chest));
for(const [k,f] of [['l',a=>a],['r',mx]]){
  const c=B['clav_'+k]=bone(B.chest,rel(f(J.clav),J.chest)),a=B['arm_'+k]=bone(c,rel(f(J.arm),f(J.clav)));
  const e=B['fore_'+k]=bone(a,[0,-LEN.upper,0]);B['hand_'+k]=bone(e,[0,-LEN.fore,0]);
  const h=B['hip_'+k]=bone(B.pelvis,rel(f(J.hip),J.pelvis)),kn=B['knee_'+k]=bone(h,[0,-LEN.thigh,0]);B['foot_'+k]=bone(kn,[0,-LEN.calf,0]);
}
/* sockets: node = parent bone, o = world rest position the module is authored around (null = authored in bone space) */
const SOCK={
  spine_03:{bone:'chest',o:J.chest},spine_02:{bone:'spine',o:J.spine},pelvis:{bone:'pelvis',o:J.pelvis},
  clavicle_l:{bone:'clav_l',o:J.clav,at:J.arm},clavicle_r:{bone:'clav_r',o:mx(J.clav),at:mx(J.arm)},
  upperarm_l:{bone:'arm_l'},upperarm_r:{bone:'arm_r'},lowerarm_l:{bone:'fore_l'},lowerarm_r:{bone:'fore_r'},
  thigh_l:{bone:'hip_l'},thigh_r:{bone:'hip_r'},calf_l:{bone:'knee_l'},calf_r:{bone:'knee_r'},foot_l:{bone:'foot_l'},foot_r:{bone:'foot_r'}
};
const sec=(v,p)=>({v,p});
const BODY=[];
function bodyPart(boneName,origin,fn,both){
  for(const m of both?[0,1]:[0]){
    const K=new Part();K.at(origin?[-origin[0],-origin[1],-origin[2]]:null,null,fn);
    const me=K.mesh(!!m);me.name='REF_'+boneName+(both?(m?'_r':'_l'):'');me.userData.body=true;B[boneName+(both?(m?'_r':'_l'):'')].add(me);BODY.push(me);
  }
}
const BOOT=new Surf({axis:'z',ref:2,wu:0.007,wv:0.009,s:[[-0.088,0.034,0.0],[-0.055,0.043,0.05],[0.03,0.047,0.045],[0.10,0.051,-0.015],[0.165,0.047,-0.036],[0.198,0.034,-0.052]].map(q=>sec(q[0],[[0,q[2]],[q[1]*0.55,q[2]],[q[1],lerp(q[2],-0.093,0.35)],[q[1],-0.088],[q[1]*0.8,-0.094],[0,-0.094]]))});
bodyPart('pelvis',J.pelvis,K=>{
  loft(K,new Surf({s:[sec(0.86,ell(0.10,0.07,0.085)),sec(0.92,ell(0.158,0.095,0.115)),sec(0.99,ell(0.170,0.10,0.115)),sec(1.08,ell(0.150,0.098,0.098)),sec(1.13,ell(0.145,0.095,0.092))]}),0.862,1.13,40,12,MAT.body);
});
bodyPart('chest',J.chest,K=>{
  loft(K,new Surf({s:[sec(1.07,ell(0.146,0.095,0.092)),sec(1.20,ell(0.158,0.106,0.10)),sec(1.36,ell(0.186,0.124,0.116)),sec(1.46,ell(0.180,0.108,0.112)),sec(1.525,ell(0.125,0.078,0.088)),sec(1.56,ell(0.072,0.062,0.072)),sec(1.61,ell(0.066,0.062,0.068))]}),1.07,1.60,44,22,MAT.body);
});
bodyPart('head',[0,J.head[1]-0.014,0],K=>{
  const H=new Surf({s:[sec(1.590,ell(0.085,0.10,0.09,2.2)),sec(1.625,ell(0.128,0.142,0.125,2.3)),sec(1.70,ell(0.152,0.162,0.150,2.3)),sec(1.79,ell(0.154,0.160,0.160,2.2)),sec(1.86,ell(0.128,0.128,0.138,2.1)),sec(1.905,ell(0.072,0.07,0.085,2)),sec(1.92,ell(0.02,0.02,0.025,2))]});
  loft(K,H,1.592,1.92,44,22,MAT.body);
  plate(K,H,ch([[-0.155,1.665],[0.155,1.665],[0.165,1.735],[0.13,1.795],[-0.13,1.795],[-0.165,1.735]],0.03),{t:0.004,c:0.002,mat:MAT.visor,bot:false,wear:0});
  plate(K,H,symU([[0,1.803],[0.20,1.798],[0.30,1.80],[0.30,1.812],[0.20,1.812],[0,1.822]],0.004),{t:0.026,c:0.008,mat:MAT.joint,wear:0});
  disc(K,0.036,0.03,MAT.joint,[0.156,1.735,0],AX,24,0.006);disc(K,0.036,0.03,MAT.joint,[-0.156,1.735,0],AX,24,0.006);
  rod(K,[0.166,1.75,-0.012],[0.166,1.985,-0.022],0.0035,MAT.joint,8);
});
bodyPart('arm',null,K=>{ball(K,0.066,MAT.joint,[0,0,0]);loft(K,new Surf({s:[sec(-0.285,ell(0.043,0.045,0.045,2.1)),sec(-0.17,ell(0.052,0.054,0.052,2.1)),sec(-0.05,ell(0.060,0.062,0.060,2.1)),sec(0.02,ell(0.050,0.054,0.052,2.1))]}),-0.285,0.02,24,10,MAT.body);},true);
bodyPart('fore',null,K=>{ball(K,0.046,MAT.joint,[0,0,0]);loft(K,new Surf({s:[sec(-0.265,ell(0.028,0.034,0.034,2.1)),sec(-0.15,ell(0.039,0.042,0.042,2.1)),sec(-0.06,ell(0.046,0.049,0.047,2.1)),sec(0,ell(0.042,0.044,0.044,2.1))]}),-0.265,0,24,10,MAT.body);},true);
bodyPart('hand',null,K=>{
  tubeWall(K,0.041,0.028,0.03,MAT.joint,[0,0.004,0],null,20,0.004);
  box(K,0.032,0.092,0.080,0.012,MAT.body,[-0.002,-0.058,0.002]);
  for(let i=0;i<4;i++){const z=0.031-i*0.0205;box(K,0.023,0.05,0.0185,0.006,MAT.body,[-0.007,-0.122,z],[0,0,-0.22]);box(K,0.021,0.04,0.0175,0.006,MAT.body,[-0.020,-0.158,z],[0,0,-0.5]);}
  box(K,0.022,0.062,0.024,0.007,MAT.body,[-0.010,-0.062,0.052],[-0.55,0,-0.12]);
},true);
bodyPart('hip',null,K=>{loft(K,new Surf({s:[sec(-0.44,ell(0.058,0.062,0.060,2.2)),sec(-0.25,ell(0.073,0.080,0.076,2.2)),sec(-0.08,ell(0.086,0.092,0.092,2.2)),sec(0.03,ell(0.070,0.080,0.090,2.2))]}),-0.44,0.03,30,14,MAT.body);},true);
bodyPart('knee',null,K=>{ball(K,0.061,MAT.joint,[0,0,0]);loft(K,new Surf({s:[sec(-0.39,ell(0.043,0.045,0.048,2.1)),sec(-0.28,ell(0.047,0.047,0.057,2.1)),sec(-0.14,ell(0.058,0.055,0.074,2.1)),sec(-0.03,ell(0.058,0.060,0.060,2.1)),sec(0.01,ell(0.05,0.055,0.055,2.1))]}),-0.39,0.01,26,14,MAT.body);},true);
bodyPart('foot',null,K=>{ball(K,0.045,MAT.joint,[0,0.01,0]);loft(K,BOOT,-0.088,0.198,28,16,MAT.body);},true);

/* =====================================================================
   3. ARMOUR SURFACES — the volumes the plates are bent over
   ===================================================================== */
const CHEST=new Surf({ref:2,wu:0.014,s:[
  sec(1.150,[[0,0.118],[0.070,0.116],[0.135,0.088],[0.166,0.028],[0.166,-0.050],[0.13,-0.10],[0,-0.112]]),
  sec(1.285,[[0,0.150],[0.080,0.147],[0.156,0.108],[0.184,0.034],[0.184,-0.060],[0.155,-0.115],[0,-0.121]]),
  sec(1.400,[[0,0.170],[0.090,0.165],[0.170,0.112],[0.189,0.034],[0.189,-0.060],[0.160,-0.12],[0,-0.125]]),
  sec(1.520,[[0,0.126],[0.090,0.122],[0.158,0.086],[0.182,0.030],[0.182,-0.060],[0.150,-0.115],[0,-0.12]])]});
const YOKE=new Surf({axis:'x',sym:false,c:[0,1.45],wu:0.03,s:[sec(0,[[0.158,1.488],[0.136,1.545],[0.055,1.573],[-0.045,1.573],[-0.112,1.548],[-0.134,1.470]]),sec(0.2,[[0.158,1.488],[0.136,1.545],[0.055,1.573],[-0.045,1.573],[-0.112,1.548],[-0.134,1.470]])]});
const padMid=[[-0.052,0.094],[0.022,0.104],[0.082,0.072],[0.106,0.006],[0.100,-0.058]],padEnd=[[-0.046,0.076],[0.018,0.084],[0.066,0.056],[0.087,0.0],[0.083,-0.052]];
const PAD=new Surf({axis:'z',sym:false,ref:1,wu:0.016,wv:0.014,s:[sec(-0.112,padEnd),sec(-0.058,padMid),sec(0.058,padMid),sec(0.112,padEnd)]});
const LAME=new Surf({ref:1,wu:0.006,s:[sec(-0.19,oct(0.064,0.063)),sec(-0.11,oct(0.072,0.069)),sec(-0.02,oct(0.074,0.071))]});
const HIPS=new Surf({ref:1,s:[sec(0.96,ell(0.186,0.116,0.13)),sec(1.02,ell(0.176,0.110,0.12)),sec(1.08,ell(0.164,0.108,0.108))]});
const WAIST=new Surf({ref:1,wu:0.008,s:[sec(1.06,[[0,0.124],[0.070,0.121],[0.150,0.070],[0.170,0],[0.15,-0.09],[0,-0.12]]),sec(1.12,[[0,0.128],[0.074,0.125],[0.154,0.072],[0.176,0],[0.15,-0.09],[0,-0.12]]),sec(1.18,[[0,0.131],[0.078,0.128],[0.158,0.074],[0.18,0],[0.15,-0.09],[0,-0.12]])]});
const THIGH=new Surf({ref:2,wu:0.006,wv:0.006,s:[sec(-0.42,oct(0.072,0.076,0.074,0.5)),sec(-0.245,oct(0.086,0.092,0.088,0.5)),sec(-0.12,oct(0.096,0.106,0.101,0.5)),sec(0.0,oct(0.098,0.104,0.104,0.5))]});
const CALF=new Surf({ref:2,wu:0.006,wv:0.007,s:[sec(-0.42,oct(0.060,0.060,0.066)),sec(-0.30,oct(0.062,0.064,0.070)),sec(-0.14,oct(0.074,0.077,0.084)),sec(-0.02,oct(0.074,0.080,0.076)),sec(0.04,oct(0.072,0.080,0.076))]});
const KNEE=new Surf({ref:1,wu:0.006,wv:0.006,s:[sec(-0.085,oct(0.064,0.068,0.068,0.5)),sec(-0.026,oct(0.078,0.100,0.1,0.5)),sec(0.024,oct(0.078,0.100,0.1,0.5)),sec(0.080,oct(0.066,0.064,0.064,0.5))]});
const FORE=new Surf({ref:1,wu:0.006,s:[sec(-0.235,oct(0.045,0.047)),sec(-0.13,oct(0.054,0.056)),sec(-0.04,oct(0.058,0.060))]});
const BLADE=new Surf({axis:'x',sym:false,c:[0,-0.2],wu:0.05,s:[sec(-0.1,[[-0.084,-0.040],[-0.126,-0.105],[-0.150,-0.195],[-0.143,-0.290],[-0.108,-0.362],[-0.082,-0.385]]),sec(0.1,[[-0.084,-0.040],[-0.126,-0.105],[-0.150,-0.195],[-0.143,-0.290],[-0.108,-0.362],[-0.082,-0.385]])]});

const webbing=(K,s,o,off)=>plate(K,s,o,{t:0.004,c:0.001,off:off||0,mat:MAT.strap,wear:0});
function buckle(K,w){box(K,w,0.034,0.012,0.003,MAT.gun,[0,0,0.004]);box(K,w*0.5,0.02,0.004,0.001,MAT.strap,[0,0,0.011]);bolt(K,0.0095,0.004);}
function hub(K,r,h){                                 // load-path pivot, axis along local X, seated at x=0
  disc(K,r,h,MAT.gun,[h/2,0,0],AX,32,0.003);disc(K,r*0.66,0.006,MAT.orange,[h+0.003,0,0],AX,28,0.002);disc(K,r*0.32,0.007,MAT.gun,[h+0.0085,0,0],AX,6,0.0015);
  for(let i=0;i<6;i++){const a=i/6*2*PI;K.at([h,Math.cos(a)*r*0.82,Math.sin(a)*r*0.82],[0,PI/2,0],()=>bolt(K,0,0.0032));}
}

/* =====================================================================
   4. MODULES — each entry becomes one rigid mesh per socket
   ===================================================================== */
const MODULES=[
{id:'PowerPack',name:'Biofuel power pack',layer:'pack',sockets:['spine_03'],ex:[0,0.04,-0.46],
 note:'The fuel canister unlatches from its cradle, so <b>Tier 2</b> fits a longer cell there and <b>Tiers 3–4</b> replace the radiator and stacks with a sealed reactor cap on the same cassette frame.',
 build(K){
  // spine frame that everything hangs off
  K.at([0,0,-0.137],[0,PI,0],()=>prism(K,ch([[-0.125,1.145],[0.125,1.145],[0.142,1.18],[0.142,1.47],[0.10,1.535],[-0.10,1.535],[-0.142,1.47],[-0.142,1.18]],0.01),0.022,0.004,MAT.gun));
  for(const s of [1,-1])box(K,0.082,0.300,0.030,0.010,MAT.rubber,[s*0.066,1.330,-0.117]);
  box(K,0.180,0.052,0.026,0.009,MAT.rubber,[0,1.168,-0.116]);
  // cassette: orange core between two gunmetal cheeks (outline is depth behind the wearer, height)
  const core=[[0.146,1.178],[0.272,1.178],[0.306,1.212],[0.306,1.388],[0.246,1.522],[0.146,1.534]];
  K.at(null,[0,PI/2,0],()=>{
    prism(K,ch(core,0.006),0.236,0.007,MAT.orange);
    const ck=[[0.148,1.168],[0.276,1.168],[0.318,1.208],[0.318,1.394],[0.254,1.534],[0.148,1.546]];
    const win=ch([[0.178,1.232],[0.262,1.232],[0.278,1.25],[0.278,1.372],[0.238,1.455],[0.178,1.46]],0.012);
    for(const s of [1,-1]){
      plate(K,FLAT,ch(ck,0.012),{t:0.018,off:s>0?0.118:-0.136,c:0.0045,back:true,mat:MAT.gun,holes:[win]});
      for(let i=0;i<6;i++){const y=1.262+i*0.032;box(K,(i>4?0.056:0.082),0.006,0.026,0.0015,MAT.gun,[0.226-(i>4?0.012:0),y,s*0.128],[0,0,0]);}
      for(const q of [[0.165,1.186],[0.27,1.186],[0.302,1.225],[0.302,1.385],[0.165,1.528]])K.at([q[0],q[1],s*0.136],s>0?null:[0,PI,0],()=>bolt(K,0,0.0045));
    }
  });
  // radiator on the sloped shoulder of the core
  K.at([0,1.455,-0.2762],[0,PI,0],()=>K.at(null,[-0.4226,0,0],()=>{
    plate(K,FLAT,rect(-0.096,-0.060,0.096,0.060,0.012),{t:0.016,off:0,c:0.004,mat:MAT.gun,holes:[rect(-0.080,-0.046,0.080,0.046,0.006)],bot:false});
    quad(K,0.162,0.094,MAT.dark,[0,0,0.0015]);
    for(let i=0;i<8;i++)box(K,0.158,0.003,0.020,0.0008,MAT.gun,[0,-0.038+i*0.0109,0.009],[-0.6,0,0]);
    for(const x of [0.088,-0.088])for(const y of [0.052,-0.052])K.at([x,y,0.016],null,()=>bolt(K,0,0.0042));
  }));
  // rear face: fuel gauge bar over a data plate
  K.at([0,1.30,-0.306],[0,PI,0],()=>{
    plate(K,FLAT,rect(-0.104,0.018,0.104,0.074,0.010),{t:0.014,c:0.004,mat:MAT.gun,holes:[rect(-0.090,0.030,0.090,0.062,0.006)],bot:false});
    quad(K,0.184,0.036,MAT.dark,[0,0.046,0.001]);
    rod(K,[-0.090,0.046,0.012],[0.036,0.046,0.012],0.0095,MAT.fluid,16);rod(K,[0.036,0.046,0.012],[0.090,0.046,0.012],0.0095,MAT.fluidDim,16);
    rod(K,[-0.090,0.046,0.012],[0.090,0.046,0.012],0.0128,MAT.glass,18);
    for(const x of [-0.045,0,0.045])tubeWall(K,0.0155,0.0125,0.005,MAT.gun,[x,0.046,0.012],AX,18,0.001);
    for(let i=0;i<=8;i++)box(K,0.0016,i%4?0.005:0.009,0.001,0,MAT.white,[-0.088+i*0.022,0.0685,0.0142]);
    plate(K,FLAT,rect(-0.104,-0.052,0.020,0.004,0.006),{t:0.004,c:0.0015,mat:MAT.white,bot:false});quad(K,0.114,0.0445,MAT.label,[-0.042,-0.024,0.0043]);
    plate(K,FLAT,rect(0.030,-0.052,0.104,0.004,0.006),{t:0.008,c:0.0025,mat:MAT.gun,bot:false});
    [MAT.ledG,MAT.ledG,MAT.ledG,MAT.ledA].forEach((m,i)=>box(K,0.009,0.005,0.003,0.0008,m,[0.044+i*0.0145,-0.010,0.0088]));
    for(const x of [0.048,0.067,0.086]){disc(K,0.0062,0.008,MAT.bolt,[x,-0.034,0.011],AZ,14,0.001);}
  });
  // swappable biofuel canister in a latched cradle
  const cy=1.098,cz=-0.232;
  K.at([0,cy,cz],AX,()=>{
    lathe(K,[[0,-0.158],[0.040,-0.158],[0.0595,-0.140],[0.0595,0.140],[0.040,0.158],[0,0.158]],36,0.004,MAT.orange);
    for(const s of [1,-1]){lathe(K,[[0.0585,s>0?0.118:-0.146],[0.0645,s>0?0.118:-0.146],[0.0645,s>0?0.146:-0.118],[0.0585,s>0?0.146:-0.118]],36,0.002,MAT.gun);lathe(K,[[0.0585,s*0.105-0.006],[0.0605,s*0.105-0.006],[0.0605,s*0.105+0.006],[0.0585,s*0.105+0.006]],36,0.0005,MAT.white);}
    lathe(K,[[0.0585,-0.034],[0.0603,-0.034],[0.0603,-0.004],[0.0585,-0.004]],36,0.0003,MAT.hazardTube,{ru:1.6});
    lathe(K,[[0,0.158],[0.020,0.158],[0.020,0.170],[0.028,0.170],[0.028,0.182],[0,0.182]],20,0.002,MAT.gun);
    lathe(K,[[0,-0.176],[0.024,-0.176],[0.024,-0.156],[0,-0.156]],6,0.002,MAT.gun,{flat:true});
  });
  K.at([0.046,cy,cz-0.0590],[0,PI,0],()=>{plate(K,FLAT,rect(-0.034,-0.013,0.034,0.013,0.006),{t:0.009,off:-0.004,c:0.002,mat:MAT.gun,holes:[rect(-0.027,-0.007,0.027,0.007,0.004)],bot:false});box(K,0.054,0.014,0.004,0.001,MAT.fluid,[0,0,0.0005]);});
  for(const s of [1,-1]){
    K.at([s*0.078,0,0],[0,PI/2,0],()=>prism(K,ch([[0.148,1.160],[0.292,1.160],[0.302,1.140],[0.290,1.128],[0.262,1.150],[0.205,1.154],[0.172,1.128],[0.164,1.080],[0.150,1.080]],0.003),0.020,0.003,MAT.gun));
    tubeWall(K,0.0650,0.0590,0.018,MAT.gun,[s*0.078,cy,cz],AX,36,0.0015);
    K.at([s*0.078,cy+0.010,cz-0.0655],[0,PI,0],()=>{box(K,0.022,0.042,0.010,0.003,MAT.gun,[0,0,0]);box(K,0.014,0.024,0.006,0.002,MAT.orangeLt,[0,-0.004,0.007]);});
  }
  // exhaust stacks, canted out and away from the helmet
  for(const s of [1,-1]){
    const X=s*0.088,a=[X,1.520,-0.200],b=[X+s*0.004,1.575,-0.206],c=[X+s*0.024,1.628,-0.232],d=[X+s*0.040,1.660,-0.262];
    disc(K,0.030,0.016,MAT.gun,[X,1.535,-0.200],null,8,0.003);
    tube(K,[a,b,c,d],0.0175,MAT.gun,{seg:16,step:0.010});
    const dir=v3(d).sub(v3(c)).normalize(),tip=v3(d);
    rod(K,tip.clone().addScaledVector(dir,-0.044),tip.clone().addScaledVector(dir,-0.004),0.0235,MAT.gun,20);
    rod(K,tip.clone().addScaledVector(dir,-0.030),tip.clone().addScaledVector(dir,-0.018),0.0243,MAT.hazardTube,20);
    rod(K,tip.clone().addScaledVector(dir,-0.006),tip.clone().addScaledVector(dir,0.004),0.0200,MAT.gun,20);rod(K,tip.clone().addScaledVector(dir,0.002),tip.clone().addScaledVector(dir,0.0045),0.0150,MAT.dark,18);
  }
  // lift handle between the stacks
  tube(K,[[-0.045,1.530,-0.185],[-0.045,1.556,-0.187],[-0.034,1.566,-0.188],[0.034,1.566,-0.188],[0.045,1.556,-0.187],[0.045,1.530,-0.185]],0.0065,MAT.gun,{step:0.008});
  box(K,0.05,0.017,0.017,0.004,MAT.rubber,[0,1.566,-0.188]);
  // left power take-off and hose to the shoulder gland
  gland(K,[0.148,1.492,-0.186],[1,0,0.1],0.0155,0.030);
  gland(K,[0.166,1.492,-0.182],[1,0,0.05],0.0140,0.030);
 }},

{id:'ChestCarapace',name:'Chest carapace',layer:'chest',sockets:['spine_03'],ex:[0,0.02,0.40],
 note:'The centre keel is a quick-release spine: <b>Tier 2</b> swaps in a status display, and <b>Tiers 3–4</b> hang extra lames from its lower latch and close the side bays.',
 build(K){
  const G=MAT.gun,O=MAT.orange;
  // carrier frame, visible as a dark reveal around every plate
  plate(K,CHEST,symU([[0,1.258],[0.16,1.256],[0.268,1.274],[0.292,1.298],[0.292,1.348],[0.216,1.392],[0.186,1.436],[0.156,1.498],[0,1.498]],0.008),{t:0.010,off:0.002,c:0.003,mat:G});
  const pec=ch([[0.027,1.292],[0.150,1.276],[0.250,1.292],[0.274,1.312],[0.274,1.334],[0.198,1.378],[0.174,1.428],[0.146,1.487],[0.066,1.487],[0.027,1.452]],0.007);
  for(const s of [1,-1])plate(K,CHEST,pec.map(p=>[s*p[0],p[1]]),{t:0.022,off:0.012,c:0.0055,mat:O});
  // keel
  plate(K,CHEST,symU([[0,1.268],[0.012,1.268],[0.020,1.280],[0.020,1.440],[0.050,1.474],[0.050,1.494],[0,1.494]],0.003),{t:0.026,off:0.012,c:0.005,mat:G,bot:false});
  K.on(CHEST,0,1.350,0.038,()=>{box(K,0.016,0.074,0.004,0.0012,MAT.fluid,[0,0,0.001]);for(let i=0;i<4;i++)box(K,0.019,0.0022,0.006,0.0006,G,[0,-0.0222+i*0.0148,0.002]);});
  K.on(CHEST,0,1.425,0.038,()=>{disc(K,0.0135,0.008,MAT.bolt,[0,0,0.003],AZ,24,0.0015);box(K,0.006,0.022,0.006,0.0015,MAT.orangeLt,[0,0,0.009]);});
  K.on(CHEST,0,1.290,0.038,()=>{box(K,0.026,0.024,0.010,0.003,MAT.orangeLt,[0,0,0.002]);});
  // wearer's right: ceramic ID insert with stencil. Left: refuel coupler and status LEDs
  const rin=ch([[-0.158,1.392],[-0.062,1.392],[-0.062,1.446],[-0.148,1.446]],0.008);
  plate(K,CHEST,rin,{t:0.005,off:0.034,c:0.002,mat:MAT.white,bot:false});
  K.on(CHEST,-0.105,1.419,0.0394,()=>quad(K,0.066,0.036,MAT.tag,[0,0,0.0004]));
  K.on(CHEST,0.108,1.405,0.034,()=>{
    tubeWall(K,0.031,0.022,0.012,G,[0,0,0.004],AZ,32,0.002);disc(K,0.022,0.008,MAT.dark,[0,0,0.001],AZ,24,0.001);disc(K,0.012,0.014,MAT.rod,[0,0,0.005],AZ,20,0.0015);
    for(let i=0;i<6;i++){const a=i/6*2*PI+0.3;K.at([Math.cos(a)*0.0265,Math.sin(a)*0.0265,0.010],null,()=>bolt(K,0,0.0026));}
  });
  K.on(CHEST,0.054,1.372,0.034,()=>{box(K,0.016,0.050,0.005,0.0015,G,[0,0,0.001]);[MAT.ledG,MAT.ledG,MAT.ledA].forEach((m,i)=>box(K,0.0085,0.0085,0.003,0.001,m,[0,-0.014+i*0.014,0.0045]));});
  // intake slats set low in each pec
  for(const s of [1,-1]){
    plate(K,CHEST,ch([[s*0.090,1.300],[s*0.192,1.300],[s*0.206,1.340],[s*0.104,1.340]],0.005),{t:0.003,off:0.0335,c:0.001,mat:MAT.dark,bot:false,wear:0});
    for(let i=0;i<4;i++){const u=s*(0.108+i*0.026);plate(K,CHEST,ch([[u,1.303],[u+s*0.013,1.303],[u+s*0.024,1.337],[u+s*0.011,1.337]],0.001),{t:0.006,off:0.034,c:0.002,mat:O,bot:false});}
    for(const q of [[0.045,1.300],[0.262,1.323],[0.140,1.476],[0.080,1.476]])K.on(CHEST,s*q[0],q[1],0.034,()=>bolt(K,0));
    // hinge knuckles down to the lower lame
    K.on(CHEST,s*0.150,1.262,0.014,()=>{box(K,0.044,0.030,0.014,0.003,G,[0,0,0.004]);disc(K,0.0065,0.050,MAT.bolt,[0,-0.004,0.012],AX,12,0.001);});
    // side straps to the pack frame
    webbing(K,CHEST,rect(...(s>0?[0.286,1.306,0.500,1.336]:[-0.500,1.306,-0.286,1.336])),0.001);
    K.on(CHEST,s*0.322,1.321,0.004,()=>buckle(K,0.030));
  }
  // lower lame
  plate(K,CHEST,symU([[0,1.186],[0.085,1.186],[0.170,1.200],[0.232,1.226],[0.240,1.250],[0.165,1.246],[0,1.246]],0.007),{t:0.019,off:0.004,c:0.005,mat:O});
  plate(K,CHEST,symU([[0,1.196],[0.070,1.196],[0.070,1.209],[0,1.209]],0.002),{t:0.0012,off:0.023,c:0.0003,mat:MAT.hazard,bot:false,wear:0});
  for(const s of [1,-1])K.on(CHEST,s*0.205,1.232,0.023,()=>bolt(K,0));
 }},

{id:'ShoulderYoke',name:'Shoulder yoke',layer:'chest',sockets:['spine_03'],ex:[0,0.17,0],
 note:'Two bent load bars carry the pack weight over the shoulders to the chest; <b>Tier 2</b> adds a cross-brace between them and <b>Tiers 3–4</b> a raised neck guard.',
 build(K){
  for(const s of [1,-1]){
    const R=(u0,v0,u1,v1,r)=>rect(u0,s>0?v0:-v1,u1,s>0?v1:-v0,r);
    plate(K,YOKE,R(0.004,0.077,0.392,0.139,0.010),{t:0.010,off:-0.012,c:0.003,mat:MAT.rubber,wear:0});
    plate(K,YOKE,R(0.002,0.083,0.396,0.133,0.006),{t:0.010,off:-0.003,c:0.003,mat:MAT.gun,back:true});
    plate(K,YOKE,ch([[0.048,s*0.078],[0.335,s*0.078],[0.352,s*0.087],[0.352,s*0.129],[0.335,s*0.138],[0.048,s*0.138],[0.030,s*0.129],[0.030,s*0.087]],0.003),{t:0.016,off:0.007,c:0.005,mat:MAT.orange,holes:[R(0.125,0.099,0.215,0.117,0.007)]});
    for(const u of [0.062,0.320])for(const x of [0.089,0.127])K.on(YOKE,u,s*x,0.023,()=>bolt(K,0,0.0045));
    for(const z of [0.018,-0.018])box(K,0.040,0.014,0.013,0.003,MAT.gun,[s*0.148,1.566,z],[0,0,-s*0.06]);
    // front and rear hinge knuckles
    disc(K,0.0095,0.066,MAT.bolt,[s*0.108,1.492,0.164],AX,18,0.0015);
    for(const x of [0.081,0.135])tubeWall(K,0.0150,0.009,0.012,MAT.gun,[s*x,1.492,0.164],AX,20,0.002);
    box(K,0.066,0.030,0.020,0.004,MAT.gun,[s*0.108,1.474,0.158],[0.25,0,0]);
    box(K,0.066,0.040,0.022,0.004,MAT.gun,[s*0.108,1.468,-0.133]);
  }
 }},

{id:'Pauldron',name:'Pauldron',layer:'chest',sockets:['clavicle_l','clavicle_r'],ex:[0.22,0.12,0],
 note:'It swings up to 22° on its yoke pin as the arm lifts. The crown channel is a shared hardpoint: the left one carries the sensor pod, the right one stays open for a <b>Tier 2–4</b> shoulder module.',
 build(K){
  plate(K,PAD,ch([[0.010,-0.058],[0.046,-0.098],[0.140,-0.094],[0.186,-0.056],[0.186,0.056],[0.140,0.094],[0.046,0.098],[0.010,0.058]],0.008),{t:0.022,off:0,c:0.006,mat:MAT.orange});
  plate(K,PAD,ch([[0.036,-0.026],[0.142,-0.026],[0.153,-0.014],[0.153,0.014],[0.142,0.026],[0.036,0.026]],0.004),{t:0.007,off:0.021,c:0.0025,mat:MAT.gun,bot:false});
  for(const u of [0.046,0.072])K.on(PAD,u,0,0.028,()=>bolt(K,0));
  plate(K,PAD,ch([[0.161,-0.038],[0.176,-0.038],[0.176,0.038],[0.161,0.038]],0.002),{t:0.0012,off:0.022,c:0.0003,mat:MAT.hazard,bot:false,wear:0});
  for(const v of [0.070,-0.070])K.on(PAD,0.104,v,0.0215,()=>bolt(K,0,0.0048));
  // hinge to the yoke bar, and a padded underside strap
  disc(K,0.0085,0.100,MAT.bolt,[-0.056,0.094,0],AZ,16,0.0015);
  for(const z of [0.036,0,-0.036])tubeWall(K,0.0140,0.008,0.018,MAT.gun,[-0.056,0.094,z],AZ,18,0.002);
  box(K,0.036,0.010,0.092,0.003,MAT.gun,[-0.034,0.104,0],[0,0,0.12]);
  plate(K,PAD,ch([[0.030,-0.072],[0.150,-0.062],[0.150,0.062],[0.030,0.072]],0.01),{t:0.008,off:-0.009,c:0.003,mat:MAT.rubber,wear:0});
 }},

{id:'SensorPod',name:'Headlamp & sensor pod',layer:'chest',sockets:['clavicle_l'],ex:[0.22,0.32,0],
 note:'Bolts to the pauldron channel on one foot, so <b>Tier 2</b> adds a second sensor head and <b>Tiers 3–4</b> trade it for a larger scanner.',
 build(K){
  // foot follows the crown, forked bracket lets the lamp tilt
  K.on(PAD,0.116,0,0.027,()=>box(K,0.070,0.050,0.012,0.003,MAT.gun,[0,0,0.004]));
  const px=0.102,py=0.190;
  hexa(K,[[0.046,0.114,-0.030],[0.096,0.092,-0.030],[0.080,0.152,-0.026],[0.120,0.152,-0.026],[0.046,0.114,0.022],[0.096,0.092,0.022],[0.080,0.152,0.018],[0.120,0.152,0.018]],0.004,MAT.gun);
  box(K,0.104,0.010,0.034,0.003,MAT.gun,[px,0.152,-0.004]);
  for(const s of [1,-1]){box(K,0.007,0.058,0.028,0.002,MAT.gun,[px+s*0.0505,0.176,-0.004]);disc(K,0.013,0.010,MAT.bolt,[px+s*0.058,py,-0.004],AX,8,0.002);}
  K.at([px,py,-0.004],[0.06,0,0],()=>{
    hexa(K,[[-0.042,-0.030,-0.052],[0.042,-0.030,-0.052],[-0.036,0.030,-0.046],[0.036,0.030,-0.046],[-0.044,-0.034,0.044],[0.044,-0.034,0.044],[-0.044,0.036,0.052],[0.044,0.036,0.052]],0.007,MAT.orange);
    for(let i=0;i<5;i++)box(K,0.066,0.046,0.003,0.001,MAT.gun,[0,0,-0.056-i*0.006]);
    box(K,0.040,0.034,0.034,0.003,MAT.gun,[0,0,-0.062]);
    // bezel, reflector and quartz lens behind guard bars
    K.at([0,0,0.046],null,()=>{
      plate(K,FLAT,ch([[-0.047,-0.036],[0.047,-0.036],[0.047,0.038],[-0.047,0.038]],0.012),{t:0.022,off:0,c:0.004,mat:MAT.gun,holes:[ngon(0.029,24)]});
      disc(K,0.029,0.006,MAT.quartz,[0,0,0.007],AZ,28,0.001);tubeWall(K,0.031,0.0265,0.010,MAT.rod,[0,0,0.014],AZ,28,0.001);
      for(const y of [0.012,-0.012])rod(K,[-0.040,y,0.026],[0.040,y,0.026],0.0026,MAT.gun,8);
      for(const y of [0.012,-0.012])for(const x of [0.040,-0.040])rod(K,[x,y,0.018],[x,y,0.026],0.0026,MAT.gun,8);
    });
    // quartz resonator window on the outboard side
    K.at([0.0435,0.001,-0.004],[0,PI/2,0],()=>{plate(K,FLAT,rect(-0.026,-0.018,0.026,0.018,0.006),{t:0.006,off:-0.002,c:0.0015,mat:MAT.gun,holes:[rect(-0.018,-0.011,0.018,0.011,0.003)],bot:false});
      K.at([0,0,0.001],[0,0,PI/2],()=>lathe(K,[[0,-0.016],[0.0075,-0.008],[0.0075,0.008],[0,0.016]],6,0.0004,MAT.quartz,{flat:true}));});
    disc(K,0.012,0.016,MAT.gun,[0.020,0.040,0.022],null,16,0.002);disc(K,0.0095,0.005,MAT.ledA,[0.020,0.049,0.022],null,16,0.0015);
    box(K,0.022,0.012,0.030,0.003,MAT.gun,[-0.018,0.038,0.018]);disc(K,0.005,0.003,MAT.dark,[-0.018,0.038,0.034],AZ,12,0.0005);
  });
  gland(K,[px,py-0.004,-0.092],[0,-0.1,-1],0.0095,0.020);
  tube(K,[[px,py-0.005,-0.096],[px-0.006,py-0.016,-0.124],[px-0.026,0.128,-0.128],[px-0.040,0.098,-0.112],[px-0.046,0.076,-0.094]],0.0062,MAT.braid,{braid:1,seg:8});
  gland(K,[px-0.047,0.076,-0.092],[-0.2,-0.8,0.6],0.009,0.018);
 }},

{id:'UpperArmLame',name:'Upper-arm lame',layer:'chest',sockets:['upperarm_l','upperarm_r'],ex:[0.30,0,0],
 note:'Mounted to the arm, so it slides under the pauldron cap as the arm lifts. <b>Tier 2</b> adds a second overlapping lame and <b>Tiers 3–4</b> run it down to a powered elbow.',
 build(K){
  K.at(null,[0,PI/2,0],()=>{
    plate(K,LAME,symU([[0,-0.176],[0.034,-0.176],[0.066,-0.154],[0.088,-0.106],[0.084,-0.040],[0.060,-0.022],[0,-0.022]],0.006),{t:0.014,off:0.002,c:0.004,mat:MAT.orange});
    webbing(K,LAME,rect(-0.205,-0.122,0.205,-0.098),-0.008);
    for(const s of [1,-1])K.on(LAME,s*0.074,-0.110,-0.002,()=>box(K,0.014,0.022,0.014,0.002,MAT.gun));
    for(const s of [1,-1]){K.on(LAME,s*0.074,-0.110,0.015,()=>box(K,0.020,0.034,0.008,0.002,MAT.gun,[0,0,0.002]));}
    K.on(LAME,0,-0.150,0.016,()=>bolt(K,0));
  });
 }},

{id:'WaistBellows',name:'Waist bellows',layer:'chest',sockets:['spine_02'],ex:[0,-0.03,0.06],
 note:'Overlaps the chest and belt so bending never opens a gap; <b>Tiers 3–4</b> replace it with articulated abdominal plates.',
 build(K){
  for(let i=0;i<4;i++){const y=1.086+i*0.026,k=1+i*0.012,q=[];for(let j=0;j<20;j++){const a=j/20*2*PI,c=Math.cos(a),s=Math.sin(a),e=0.86;q.push([Math.sign(c)*Math.pow(Math.abs(c),e)*0.158*k,y,Math.sign(s)*Math.pow(Math.abs(s),e)*0.108*k]);}
    tube(K,q,0.0130,MAT.rubber,{closed:true,seg:6,step:0.025});}
  for(const [v,w] of [[1.100,0.074],[1.146,0.086]])plate(K,WAIST,symU([[0,v-0.019],[w-0.016,v-0.019],[w,v-0.004],[w-0.006,v+0.022],[0,v+0.022]],0.005),{t:0.012,off:0,c:0.004,mat:MAT.gun});
  for(const s of [1,-1])for(const v of [1.100,1.146])K.on(WAIST,s*0.058,v,0.012,()=>bolt(K,0,0.0042));
 }},

{id:'HipBelt',name:'Load belt',layer:'legs',sockets:['pelvis'],ex:[0,-0.03,0],
 note:'The hip blocks take the suit weight into the legs. <b>Tier 2</b> hangs side packs from them and <b>Tiers 3–4</b> replace the pivots with powered hip actuators.',
 build(K){
  const L=HIPS.L;webbing(K,HIPS,rect(-L+0.001,1.000,L-0.001,1.042),0.002);
  plate(K,HIPS,ch([[-0.052,0.996],[0.052,0.996],[0.052,1.046],[-0.052,1.046]],0.008),{t:0.014,off:0.004,c:0.004,mat:MAT.gun,bot:false});
  K.on(HIPS,0,1.021,0.018,()=>{box(K,0.044,0.026,0.008,0.003,MAT.orangeLt,[0,0,0.001]);box(K,0.006,0.036,0.006,0.001,MAT.gun,[-0.032,0,0.001]);box(K,0.006,0.036,0.006,0.001,MAT.gun,[0.032,0,0.001]);});
  const side=HIPS.cum[5];
  for(const s of [1,-1]){
    plate(K,HIPS,ch([[s*(side-0.050),0.986],[s*(side+0.050),0.986],[s*(side+0.058),1.010],[s*(side+0.040),1.058],[s*(side-0.040),1.058],[s*(side-0.058),1.010]],0.006),{t:0.014,off:0.004,c:0.004,mat:MAT.gun});
    plate(K,HIPS,ch([[s*(side-0.034),1.018],[s*(side+0.034),1.018],[s*(side+0.026),1.048],[s*(side-0.026),1.048]],0.004),{t:0.006,off:0.017,c:0.002,mat:MAT.orange,bot:false});
    // spacer, then the drop link to the hip axis (0.94 m)
    box(K,0.034,0.028,0.044,0.003,MAT.gun,[s*0.190,1.010,0]);
    K.at([s*0.2085,0,0],[0,PI/2,0],()=>prism(K,ch([[-0.026,1.012],[0.026,1.012],[0.021,0.935],[0.012,0.916],[-0.012,0.916],[-0.021,0.935]],0.004),0.013,0.003,MAT.gun));
    disc(K,0.020,0.022,MAT.bolt,[s*0.2125,0.94,0],AX,24,0.002);
  }
  // one small tool case, wearer's right front
  K.on(HIPS,-0.150,0.994,0.008,()=>{box(K,0.070,0.082,0.034,0.008,MAT.strap,[0,-0.010,0.014]);box(K,0.074,0.030,0.040,0.007,MAT.gun,[0,0.020,0.014]);box(K,0.018,0.018,0.008,0.002,MAT.orangeLt,[0,0.004,0.035]);});
 }},

{id:'ThighBrace',name:'Thigh brace',layer:'legs',sockets:['thigh_l','thigh_r'],ex:[0.14,-0.03,0],
 note:'Plates bolt to a central load strut. <b>Tier 2</b> slots an actuator into the channel between them and <b>Tiers 3–4</b> close the front into a full cuisse.',
 build(K){
  K.at(null,[0,PI/2,0],()=>{                        // u<0 is the front of the thigh, u=0 faces outward
    plate(K,THIGH,ch([[-0.024,-0.398],[0.024,-0.398],[0.024,-0.02],[-0.024,-0.02]],0.004),{t:0.010,off:0.000,c:0.003,mat:MAT.gun});
    plate(K,THIGH,ch([[-0.150,-0.292],[0.092,-0.292],[0.092,-0.262],[-0.150,-0.262]],0.004),{t:0.008,off:0,c:0.002,mat:MAT.gun,bot:false});
    plate(K,THIGH,ch([[-0.150,-0.150],[0.092,-0.150],[0.092,-0.120],[-0.150,-0.120]],0.004),{t:0.008,off:0,c:0.002,mat:MAT.gun,bot:false});
    plate(K,THIGH,ch([[-0.030,-0.330],[-0.030,-0.220],[-0.120,-0.226],[-0.186,-0.206],[-0.178,-0.262],[-0.134,-0.318],[-0.060,-0.342]],0.006),{t:0.010,off:0.004,c:0.003,mat:MAT.gun});
    plate(K,THIGH,ch([[-0.028,-0.236],[-0.028,-0.084],[-0.092,-0.070],[-0.168,-0.104],[-0.206,-0.160],[-0.200,-0.218],[-0.124,-0.242]],0.008),{t:0.022,off:0.008,c:0.0055,mat:MAT.orange});
    plate(K,THIGH,ch([[-0.028,-0.350],[-0.028,-0.250],[-0.120,-0.256],[-0.192,-0.234],[-0.182,-0.274],[-0.136,-0.330],[-0.062,-0.356]],0.007),{t:0.018,off:0.008,c:0.005,mat:MAT.orange});
    plate(K,THIGH,ch([[0.028,-0.306],[0.028,-0.092],[0.086,-0.100],[0.122,-0.140],[0.122,-0.250],[0.088,-0.296]],0.008),{t:0.017,off:0.007,c:0.005,mat:MAT.orange});
    // pressed recess with a grip pad on the big front plate
    plate(K,THIGH,ch([[-0.062,-0.212],[-0.062,-0.110],[-0.112,-0.104],[-0.158,-0.128],[-0.166,-0.196],[-0.122,-0.216]],0.006),{t:0.0045,off:0.0295,c:0.002,mat:MAT.orange,bot:false});
    for(let i=0;i<3;i++)plate(K,THIGH,rect(-0.150,-0.196+i*0.016,-0.112,-0.189+i*0.016,0.002),{t:0.0008,off:0.0338,c:0.0002,mat:MAT.dark,bot:false,wear:0});
    for(const q of [[-0.042,-0.336],[-0.042,-0.100],[-0.182,-0.152],[-0.160,-0.274],[0.042,-0.106],[0.042,-0.292],[0.106,-0.150],[0.106,-0.244]])K.on(THIGH,q[0],q[1],q[0]<0?(q[1]<-0.24?0.026:0.030):0.024,()=>bolt(K,0));
    for(const v of [-0.316,-0.206])K.on(THIGH,0,v,0.010,()=>bolt(K,0,0.0062));
    const L=THIGH.L;for(const v of [-0.134,-0.276]){webbing(K,THIGH,rect(0.092,v-0.014,L-0.0002,v+0.014),-0.008);webbing(K,THIGH,rect(-L+0.0002,v-0.014,-0.164,v+0.014),-0.008);for(const u of [0.098,-0.170])K.on(THIGH,u,v,0,()=>box(K,0.014,0.024,0.018,0.002,MAT.gun));K.on(THIGH,0.148,v,-0.004,()=>buckle(K,0.026));}
  });
  // hip pivot (outboard of the belt link) and knee clevis on the knee axis
  K.at([0.1155,0,0],null,()=>hub(K,0.040,0.014));disc(K,0.030,0.010,MAT.gun,[0.1120,0,0],AX,24,0.002);
  hexa(K,[[0.0845,-0.452,-0.017],[0.0935,-0.452,-0.017],[0.0845,-0.372,-0.020],[0.0935,-0.372,-0.020],[0.0845,-0.452,0.017],[0.0935,-0.452,0.017],[0.0845,-0.372,0.020],[0.0935,-0.372,0.020]],0.002,MAT.gun);
  disc(K,0.027,0.009,MAT.gun,[0.089,-0.44,0],AX,28,0.002);
 }},

{id:'ShinGuard',name:'Knee cop, shin guard & spring strut',layer:'legs',sockets:['calf_l','calf_r'],ex:[0.14,-0.02,0],
 note:'Everything clamps to the twin rails. <b>Tier 2</b> doubles the leaf spring, and <b>Tiers 3–4</b> close the calf and drive the ankle.',
 build(K){
  // twin rails from the knee axis to the ankle clevis
  beam(K,[0.1005,0.006,0],[0.0790,-0.392,0],0.026,0.012,0.003,MAT.gun,[0,0,1],0.030);
  beam(K,[-0.0850,0.006,0],[-0.0700,-0.392,0],0.022,0.009,0.0025,MAT.gun,[0,0,1],0.026);
  K.at([0.0945,0,0],null,()=>hub(K,0.034,0.013));disc(K,0.027,0.010,MAT.gun,[-0.087,0,0],AX,26,0.002);
  tubeWall(K,0.0355,0.0335,0.006,MAT.hazardTube,[0.0985,0,0],AX,30,0.0005);
  // knee cop: faceted cup on a gunmetal backer, with arms bolted to both pivots
  plate(K,KNEE,symU([[0,-0.082],[0.052,-0.072],[0.092,-0.036],[0.092,0.030],[0.056,0.066],[0,0.070]],0.007),{t:0.008,off:-0.004,c:0.003,mat:MAT.gun});
  plate(K,KNEE,symU([[0,-0.072],[0.046,-0.063],[0.080,-0.031],[0.080,0.024],[0.050,0.056],[0,0.060]],0.008),{t:0.015,off:0.004,c:0.005,mat:MAT.white});
  plate(K,KNEE,symU([[0,-0.058],[0.018,-0.054],[0.030,-0.026],[0.030,0.022],[0.022,0.046],[0,0.048]],0.004),{t:0.006,off:0.0185,c:0.0025,mat:MAT.white,bot:false});
  for(const v of [-0.014,0,0.014])plate(K,KNEE,rect(-0.019,v-0.0032,0.019,v+0.0032,0.002),{t:0.0008,off:0.0242,c:0.0002,mat:MAT.dark,bot:false,wear:0});
  for(const s of [1,-1]){
    beam(K,[s*(s>0?0.094:0.084),0,0.010],[s*0.070,-0.003,0.074],0.030,0.008,0.002,MAT.gun,[0,1,0]);
    K.on(KNEE,s*0.066,-0.004,0.019,()=>bolt(K,0));
  }
  // shin guard: notched under the knee, tapering to the ankle
  plate(K,CALF,symU([[0,-0.112],[0.052,-0.096],[0.098,-0.104],[0.116,-0.140],[0.108,-0.230],[0.086,-0.312],[0.048,-0.344],[0,-0.350]].reverse(),0.008),{t:0.020,off:0.002,c:0.0055,mat:MAT.orange});
  plate(K,CALF,symU([[0,-0.318],[0.014,-0.312],[0.018,-0.290],[0.024,-0.160],[0.016,-0.140],[0,-0.138]],0.003),{t:0.006,off:0.0215,c:0.0025,mat:MAT.gun,bot:false});
  for(const v of [-0.170,-0.230,-0.290])K.on(CALF,0,v,0.0275,()=>bolt(K,0,0.0045));
  for(const s of [1,-1])plate(K,CALF,ch([[s*0.040,-0.300],[s*0.064,-0.284],[s*0.080,-0.170],[s*0.070,-0.140],[s*0.042,-0.140]],0.005),{t:0.003,off:0.0215,c:0.0013,mat:MAT.orange,bot:false});
  // rail clamps: jaws reach from the guard edge to the rail
  for(const y of [-0.150,-0.292])for(const s of [1,-1]){
    const x=s>0?lerp(0.1005,0.0790,(0.006-y)/0.398):-lerp(0.0850,0.0700,(0.006-y)/0.398);
    hexa(K,[0,1,2,3,4,5,6,7].map(i=>[x+s*((i&1)===(s>0?1:0)?0.010:-0.012),y+(i&2?1:-1)*0.015,i&4?(s>0?(y<-0.2?0.040:0.046):(y<-0.2?0.034:0.040)):-0.017]),0.003,MAT.gun);
    K.at([x+s*0.010,y,0.002],[0,s*PI/2,0],()=>bolt(K,0));
  }
  // rear leaf spring held by a yoke at the knee and a clevis at the ankle
  plate(K,BLADE,ch([[0.004,-0.021],[0.150,-0.027],[0.372,-0.016],[0.372,0.016],[0.150,0.027],[0.004,0.021]],0.004),{t:0.010,off:-0.002,c:0.0025,back:true,mat:MAT.steel});
  plate(K,BLADE,ch([[0.022,-0.024],[0.066,-0.026],[0.066,0.026],[0.022,0.024]],0.004),{t:0.006,off:0.006,c:0.002,mat:MAT.orange});
  for(const x of [0.013,-0.013])K.on(BLADE,0.045,x,0.012,()=>bolt(K,0,0.0045));
  box(K,0.062,0.030,0.028,0.005,MAT.gun,[0,-0.040,-0.080]);
  for(const s of [1,-1])beam(K,[s*(s>0?0.092:0.081),-0.004,-0.010],[s*0.034,-0.038,-0.080],0.022,0.010,0.003,MAT.gun,[0,1,0]);
  // ankle collar and clevis
  plate(K,CALF,rect(-0.150,-0.384,0.150,-0.354,0.004),{t:0.013,off:-0.002,c:0.004,mat:MAT.gun});
  box(K,0.046,0.034,0.034,0.005,MAT.gun,[0,-0.380,-0.074]);
  for(const s of [1,-1])beam(K,[s*(s>0?0.079:0.070),-0.384,-0.004],[s*0.020,-0.380,-0.074],0.024,0.010,0.003,MAT.gun,[0,1,0]);
  // damper on the outboard side only, clear of the other leg
  box(K,0.018,0.026,0.026,0.003,MAT.gun,[0.0930,-0.075,-0.022]);
  piston(K,[0.0905,-0.075,-0.040],[0.0500,-0.362,-0.082],0.0105);box(K,0.036,0.020,0.018,0.003,MAT.gun,[0.0350,-0.366,-0.080]);
 }},

{id:'BootRig',name:'Boot rig',layer:'legs',sockets:['foot_l','foot_r'],ex:[0.14,-0.06,0.06],
 note:'Rides on the foot bone so the toe cap moves with the boot. <b>Tier 2</b> adds a cleated sole plate and <b>Tiers 3–4</b> a heel thruster.',
 build(K){
  plate(K,BOOT,symU([[0,0.121],[0.052,0.117],[0.085,0.127],[0.085,0.176],[0,0.186]],0.006),{t:0.012,off:0.001,c:0.004,mat:MAT.orange});
  plate(K,BOOT,symU([[0,0.068],[0.030,0.068],[0.040,0.078],[0.040,0.102],[0.028,0.112],[0,0.112]],0.004),{t:0.010,off:0.001,c:0.003,mat:MAT.gun});
  webbing(K,BOOT,symU([[0,0.080],[0.112,0.056],[0.112,0.080],[0,0.102]]),0.001);
  K.on(BOOT,0.0,0.090,0.011,()=>bolt(K,0,0.006));
  // heel cradle up to the ankle pivots
  for(const s of [1,-1]){
    const cr=[[-0.060,-0.086],[0.040,-0.086],[0.040,-0.062],[0.026,-0.022],[0.020,0.016],[-0.020,0.016],[-0.026,-0.022],[-0.060,-0.062]];   // [z, y]
    K.at([s*0.0555,0,0],[0,s*PI/2,0],()=>prism(K,ch(cr.map(q=>[-s*q[0],q[1]]),0.004),0.009,0.0025,MAT.gun));
    disc(K,0.019,0.010,MAT.gun,[s*0.063,-0.002,0],AX,24,0.002);disc(K,0.009,0.005,MAT.orange,[s*0.069,-0.002,0],AX,16,0.001);
  }
  box(K,0.082,0.040,0.022,0.006,MAT.gun,[0,-0.066,-0.090]);box(K,0.060,0.012,0.004,0.001,MAT.hazard,[0,-0.066,-0.102]);
  box(K,0.112,0.014,0.100,0.004,MAT.gun,[0,-0.0905,-0.012]);
 }},

{id:'ArmConduit',name:'Arm conduit',layer:'wrist',sockets:['upperarm_l'],ex:[0.36,0,-0.22],
 note:'Ends in a swivel on the elbow axis, and a flexible hose links its top coupler to the pack, so nothing pulls apart when the arm moves; later tiers sleeve it in armour without moving the couplers.',
 build(K){
  gland(K,[0.024,-0.070,-0.092],[0,-1,0],0.0145,0.028);box(K,0.024,0.018,0.030,0.003,MAT.gun,[0.024,-0.074,-0.074]);
  tube(K,[[0.024,-0.072,-0.092],[0.026,-0.115,-0.092],[0.043,-0.185,-0.074],[0.058,-0.240,-0.036],[0.061,-0.272,-0.008]],0.0100,MAT.braid,{braid:1});
  K.at([0.0405,-0.285,0],null,()=>{disc(K,0.022,0.012,MAT.gun,[0.008,0,0],AX,24,0.002);disc(K,0.0165,0.016,MAT.bolt,[0.020,0,0],AX,20,0.002);});
  gland(K,[0.0605,-0.268,-0.011],[0,-0.75,0.6],0.0130,0.018);
  tubeWall(K,0.0555,0.0480,0.016,MAT.strap,[0,-0.205,0],null,28,0.002);box(K,0.022,0.020,0.022,0.003,MAT.gun,[0.044,-0.205,-0.050]);
 }},

{id:'GauntletController',name:'Gauntlet controller',layer:'wrist',sockets:['lowerarm_l'],ex:[0.32,-0.10,0],
 note:'Sits clear of the wrist so it does not fight the HoverPack hand controllers. <b>Tier 2</b> swaps the gauge face for a full display; <b>Tiers 3–4</b> add tool hardpoints.',
 build(K){
  K.at(null,[0,PI/4,0],()=>{
    bracerShell(K);
    // console wedge, tilted toward the wearer's eye
    K.on(FORE,0,-0.130,0.018,()=>{
      hexa(K,[[-0.039,-0.071,-0.008],[0.039,-0.071,-0.008],[-0.039,0.071,-0.008],[0.039,0.071,-0.008],[-0.0355,-0.066,0.0133],[0.0355,-0.066,0.0133],[-0.0355,0.066,0.0247],[0.0355,0.066,0.0247]],0.003,MAT.gun);
      K.at([0,0,0.019],[0.0860,0,0],()=>{
        plate(K,FLAT,rect(-0.0255,-0.054,0.0255,0.054,0.004),{t:0.003,c:0.001,mat:MAT.dark,bot:false,wear:0,holes:[]});
        // fuel gauge runs along the forearm
        box(K,0.0100,0.056,0.004,0.0012,MAT.fluid,[-0.0145,-0.022,0.004]);box(K,0.0100,0.026,0.004,0.0012,MAT.fluidDim,[-0.0145,0.021,0.004]);
        for(let i=0;i<=8;i++)box(K,i%4?0.003:0.005,0.0012,0.001,0,MAT.white,[-0.006+(i%4?0:0.001),-0.050+i*0.0105,0.0035]);
        [MAT.ledG,MAT.ledG,MAT.ledA].forEach((m,i)=>box(K,0.0085,0.0085,0.004,0.0015,m,[0.0125,-0.044+i*0.0145,0.004]));
        disc(K,0.0115,0.010,MAT.bolt,[0.0095,0.020,0.007],AZ,20,0.002);box(K,0.003,0.010,0.002,0.0005,MAT.orangeLt,[0.0095,0.026,0.0125]);
        box(K,0.044,0.0145,0.004,0.001,MAT.white,[0,0.0445,0.0035]);quad(K,0.040,0.0115,MAT.tagS,[0,0.0445,0.0057]);
        for(const s of [1,-1]){rod(K,[s*0.0290,-0.050,0.009],[s*0.0290,0.050,0.009],0.0024,MAT.gun,8);for(const y of [0.046,-0.046])rod(K,[s*0.0290,y,-0.001],[s*0.0290,y,0.009],0.0024,MAT.gun,8);}
        for(const x of [0.030,-0.030])for(const y of [0.0600,-0.0600])K.at([x,y,0],null,()=>bolt(K,0,0.0032));
      });
    });
  });
  // hose from the elbow swivel into the shell
  gland(K,[0.0745,-0.012,0.002],[0,-1,0.15],0.0125,0.020);
  disc(K,0.0135,0.012,MAT.gun,[0.0735,0,0],AX,18,0.002);
  tube(K,[[0.0745,-0.010,0.002],[0.0775,-0.034,0.010],[0.0720,-0.056,0.022],[0.0590,-0.074,0.032]],0.0088,MAT.braid,{braid:1});
 }},

{id:'ToolBracer',name:'Tool bracer',layer:'wrist',sockets:['lowerarm_r'],ex:[0.32,-0.10,0],mirrorOnly:true,
 note:'The open rail is the mount point for a <b>Tier 2–4</b> tool or emitter.',
 build(K){
  K.at(null,[0,PI/4,0],()=>{
    bracerShell(K);
    K.on(FORE,0,-0.130,0.018,()=>{
      box(K,0.030,0.130,0.008,0.002,MAT.gun,[0,0,0.004]);for(let i=0;i<7;i++)box(K,0.034,0.010,0.008,0.002,MAT.gun,[0,-0.051+i*0.017,0.011]);
      box(K,0.040,0.014,0.016,0.003,MAT.orangeLt,[0,0.066,0.008]);
    });
  });
 }}
];
function bracerShell(K){
  plate(K,FORE,symU([[0,-0.214],[0.044,-0.214],[0.074,-0.196],[0.096,-0.150],[0.096,-0.082],[0.072,-0.056],[0,-0.056]],0.007),{t:0.017,off:0.002,c:0.005,mat:MAT.orange});
  plate(K,FORE,rect(-0.100,-0.206,0.100,-0.064,0.010),{t:0.005,off:-0.003,c:0.0015,mat:MAT.gun});
  const L=FORE.L;for(const v of [-0.090,-0.180]){webbing(K,FORE,rect(0.086,v-0.012,L-0.0002,v+0.012),-0.004);webbing(K,FORE,rect(-L+0.0002,v-0.012,-0.086,v+0.012),-0.004);}
  for(const s of [1,-1])for(const v of [-0.092,-0.180])K.on(FORE,s*0.066,v,0.019,()=>bolt(K,0,0.0045));
}
const LAYERS=[{id:'pack',label:'Back Pack / Core'},{id:'chest',label:'Chest & Shoulders'},{id:'legs',label:'Leg Braces'},{id:'wrist',label:'Wrist Controller'}];

/* build once per module; right-hand copies are baked mirrors */
root.updateMatrixWorld(true);
const STATS={modules:MODULES.length,parts:0,tris:0,slots:new Set()};
function buildPart(m){
  const K=new Part(),{o:org,at}=SOCK[m.sockets[0]];
  // authored in world rest space (spine, pelvis), around the shoulder joint (clavicle) or in bone space (limbs)
  K.at(at?[at[0]-org[0],at[1]-org[1],at[2]-org[2]]:org?[-org[0],-org[1],-org[2]]:null,null,()=>m.build(K));
  return K;
}
// full and game versions of one module, with matching piece ids, for tools/export_game.js
function buildPair(m){
  const mirror=!!m.mirrorOnly;LOD.tag=true;const high=buildPart(m).mesh(mirror);LOD.low=true;const low=buildPart(m).mesh(mirror);LOD.low=LOD.tag=false;
  return {high,low};
}
for(const m of MODULES){
  const K=buildPart(m);m.meshes=[];
  m.sockets.forEach(name=>{
    const mirror=(m.sockets.length>1&&name.endsWith('_r'))||!!m.mirrorOnly,me=K.mesh(mirror);
    me.name='SM_PS1_'+m.id+(m.sockets.length>1?(name.endsWith('_r')?'_R':'_L'):'');me.userData={module:m.id,socket:name,ex:mirror?[-m.ex[0],m.ex[1],m.ex[2]]:m.ex};
    B[SOCK[name].bone].add(me);m.meshes.push(me);STATS.parts++;STATS.tris+=me.geometry.index.count/3;
  });
  const g=m.meshes[0].geometry,s=g.boundingBox.getSize(new V3());
  m.dims=[s.x,s.y,s.z].map(n=>Math.round(n*100));m.tris=g.index.count/3;
  m.slots=[...new Set(m.meshes[0].material.map(x=>x.userData.slot))];m.slots.forEach(x=>STATS.slots.add(x));
}

/* =====================================================================
   5. POSES — radians; x bends forward/back, z swings sideways
   ===================================================================== */
const POSE0={py:0,pz:0,spine:0,head:0,clavL:0,clavR:0,aLx:0.06,aLy:0,aLz:0.28,eL:-0.28,aRx:0.06,aRy:0,aRz:0.28,eR:-0.28,hLx:0,hLz:0.02,kL:0,fL:0,hRx:0,hRz:0.02,kR:0,fR:0,fpp:0};
const POSES={
  stand:POSE0,
  stride:Object.assign({},POSE0,{py:-0.016,spine:0.06,aLx:0.52,eL:-0.45,aRx:-0.62,eR:-0.75,hLx:-0.48,kL:0.30,fL:0.10,hRx:0.34,kR:0.42,fR:0.18}),
  crouch:Object.assign({},POSE0,{py:-0.352,pz:-0.06,spine:0.30,head:-0.26,aLx:-0.50,eL:-0.95,aRx:-0.40,eR:-0.95,hLx:-1.34,hLz:0.10,kL:1.69,fL:-0.35,hRx:-1.18,hRz:0.10,kR:1.86,fR:-0.62}),
  reach:Object.assign({},POSE0,{spine:-0.05,head:-0.2,clavL:0.16,clavR:0.05,aLx:-1.72,aLz:-0.24,eL:-0.42,aRx:-1.30,aRz:0.15,eR:-0.30})
};
const FPP_ARM={aLx:-0.62,aLy:-0.95,aLz:0.42,eL:-1.62};
// The pauldron swings on its yoke pin once the arm passes 50 degrees; the pod rides on it. One driven rotation in engine.
const PIN=[J.arm[0]-J.clav[0]-0.056,J.arm[1]-J.clav[1]+0.094],HINGE={from:44*PI/180,gain:0.5,max:22*PI/180};
const hingeAngle=(x,z)=>Math.min(HINGE.max,Math.max(0,Math.acos(Math.max(-1,Math.min(1,Math.cos(x)*Math.cos(z))))-HINGE.from)*HINGE.gain);
let expK=0;
// The pack and the arm sit on different bones, so one flexible hose bridges their couplers (a cable component in engine).
const FLEX={a:[0.180-J.chest[0],1.492-J.chest[1],-0.181-J.chest[2]],b:[0.024,-0.058,-0.092],mesh:null,len:0};
function flex(){
  root.updateMatrixWorld(true);const at=(b,p)=>root.worldToLocal(b.localToWorld(v3(p)));
  const A=at(B.chest,FLEX.a),D=at(B.arm_l,FLEX.b),da=at(B.chest,[FLEX.a[0]+1,FLEX.a[1],FLEX.a[2]-0.25]).sub(A).normalize(),dd=at(B.arm_l,[FLEX.b[0],FLEX.b[1]+1,FLEX.b[2]-0.15]).sub(D).normalize(),h=Math.max(0.045,A.distanceTo(D)*0.42);
  const c=new THREE.CubicBezierCurve3(A,A.clone().addScaledVector(da,h),D.clone().addScaledVector(dd,h),D);FLEX.len=c.getLength();
  const K=new Part();tube(K,c.getPoints(8).map(p=>p.toArray()),0.0100,MAT.braid,{braid:1});const m=K.mesh(false);
  if(FLEX.mesh){FLEX.mesh.geometry.dispose();FLEX.mesh.geometry=m.geometry;}else{m.name='FLEX_PS1_PackToArm';FLEX.mesh=m;root.add(m);}
}
function place(me){const u=me.userData,h=u.h||0,s=u.ex[0]<0?-1:1,px=PIN[0]*s,py=PIN[1],c=Math.cos(h*s),n=Math.sin(h*s);me.rotation.z=h*s;me.position.set(u.ex[0]*expK+px-(px*c-py*n),u.ex[1]*expK+py-(px*n+py*c),u.ex[2]*expK);}
function hinge(p){for(const m of MODULES)if(m.id==='Pauldron'||m.id==='SensorPod')for(const me of m.meshes){me.userData.h=/_l$/.test(me.userData.socket)?hingeAngle(p.aLx,p.aLz):hingeAngle(p.aRx,p.aRz);place(me);}}
function applyPose(p){
  B.pelvis.position.set(0,J.pelvis[1]+p.py,p.pz);B.spine.rotation.x=p.spine;B.head.rotation.x=p.head;
  B.clav_l.rotation.z=p.clavL;B.clav_r.rotation.z=-p.clavR;
  B.arm_l.rotation.set(p.aLx,p.aLy,p.aLz,'ZYX');B.arm_r.rotation.set(p.aRx,-p.aRy,-p.aRz,'ZYX');B.fore_l.rotation.x=p.eL;B.fore_r.rotation.x=p.eR;
  B.hip_l.rotation.set(p.hLx,0,p.hLz);B.hip_r.rotation.set(p.hRx,0,-p.hRz);B.knee_l.rotation.x=p.kL;B.knee_r.rotation.x=p.kR;
  hinge(p);
  B.foot_l.rotation.set(p.fL,0.10,-p.hLz);B.foot_r.rotation.set(p.fR,-0.10,p.hRz);
  flex();
}
applyPose(POSE0);
