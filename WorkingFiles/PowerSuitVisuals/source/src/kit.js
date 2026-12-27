/* =====================================================================
   1. GEOMETRY KIT
   Every module is built into one Part: a single mesh with one material
   slot per surface type. Units are metres, +Y up, +Z front, +X wearer's left.
   ===================================================================== */
const V3=THREE.Vector3,PI=Math.PI;
const lerp=(a,b,k)=>a+(b-a)*k;
const v3=a=>a.isVector3?a.clone():new V3(a[0],a[1],a[2]);

/* ---- game-mesh mode ----
   LOD.low builds the same part with fewer polygons: small surface detail is left out and baked from the full mesh instead.
   LOD.tag writes a 'piece' id per vertex. Ids match between the full and low builds, so each piece bakes only from itself. */
const LOD={low:false,tag:false,mute:0};
const skip=(K,small)=>{K.piece++;return LOD.low&&(LOD.mute>0||small);};
const lowSeg=(r,seg)=>LOD.low?Math.min(seg,r<0.004?5:r<0.010?8:r<0.018?12:r<0.035?16:20):seg;

class Part{
  constructor(){this.piece=0;this.b=new Map();this.m=new THREE.Matrix4();this.stack=[];}
  at(pos,rot,fn){                                   // run fn in a moved and rotated frame
    this.stack.push(this.m.clone());
    const q=new THREE.Quaternion();if(rot)q.setFromEuler(new THREE.Euler(rot[0],rot[1],rot[2]));
    this.m.multiply(new THREE.Matrix4().compose(v3(pos||[0,0,0]),q,new V3(1,1,1)));
    fn(this);this.m=this.stack.pop();return this;
  }
  on(surf,u,v,h,fn){                                // run fn sitting on a surface: X along u, Y along v, Z out of the plate
    const f=surf.fr(u,v),z=f.n,y=f.tv.clone().addScaledVector(z,-f.tv.dot(z)).normalize(),x=new V3().crossVectors(y,z);
    this.stack.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().makeBasis(x,y,z).setPosition(f.p.clone().addScaledVector(z,h)));
    fn(this);this.m=this.stack.pop();return this;
  }
  add(mat,pos,nor,uv,wear,idx){                     // triangles are oriented by their vertex normals
    let b=this.b.get(mat);if(!b){b={p:[],n:[],u:[],w:[],k:[],i:[]};this.b.set(mat,b);}
    const base=b.p.length/3,nm=new THREE.Matrix3().getNormalMatrix(this.m),t=new V3();
    for(let i=0;i<pos.length;i++){
      t.copy(pos[i]).applyMatrix4(this.m);b.p.push(t.x,t.y,t.z);
      t.copy(nor[i]).applyMatrix3(nm).normalize();b.n.push(t.x,t.y,t.z);
      b.u.push(uv[i][0],uv[i][1]);b.w.push(wear[i]);b.k.push(this.piece);
    }
    const e1=new V3(),e2=new V3(),fn=new V3();
    for(let i=0;i<idx.length;i+=3){
      const A=idx[i],B=idx[i+1],C=idx[i+2];
      fn.crossVectors(e1.subVectors(pos[B],pos[A]),e2.subVectors(pos[C],pos[A]));
      if(fn.lengthSq()<1e-18)continue;
      const d=fn.dot(nor[A])+fn.dot(nor[B])+fn.dot(nor[C]);
      if(d>=0)b.i.push(base+A,base+B,base+C);else b.i.push(base+A,base+C,base+B);
    }
  }
  mesh(mirror){                                     // mirror bakes a true left/right copy (no negative scale)
    const p=[],n=[],u=[],w=[],pc=[],ix=[],mats=[],g=new THREE.BufferGeometry(),s=mirror?-1:1;let off=0;
    for(const [mat,b] of this.b){
      if(!b.i.length)continue;
      const base=p.length/3;
      for(let i=0;i<b.p.length;i+=3){p.push(s*b.p[i],b.p[i+1],b.p[i+2]);n.push(s*b.n[i],b.n[i+1],b.n[i+2]);}
      for(const x of b.u)u.push(x);for(const x of b.w)w.push(x);for(const x of b.k)pc.push(x);
      for(let i=0;i<b.i.length;i+=3)mirror?ix.push(base+b.i[i],base+b.i[i+2],base+b.i[i+1]):ix.push(base+b.i[i],base+b.i[i+1],base+b.i[i+2]);
      g.addGroup(off,b.i.length,mats.length);off+=b.i.length;mats.push(mat);
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('wear',new THREE.Float32BufferAttribute(w,1));
    if(LOD.tag)g.setAttribute('piece',new THREE.Float32BufferAttribute(pc,1));
    g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mats);m.castShadow=m.receiveShadow=true;return m;
  }
}

/* ---- surfaces: a cross-section profile lofted along an axis, with softened bends ----
   axis 'y': profile [x,z] at height v     axis 'z': profile [x,y] at depth v     axis 'x': profile [z,y] at width v
   sym:true gives half a profile from the centre line outward; u is arc length in metres from the centre line. */
class Surf{
  constructor(o){
    this.o=o;this.S=o.s;this.ax=o.axis||'y';this.sym=o.sym!==false;this.wu=o.wu===undefined?0.011:o.wu;this.wv=o.wv===undefined?0.012:o.wv;
    const r=this.S[o.ref===undefined?this.S.length>>1:o.ref].p;this.cum=[0];
    for(let i=1;i<r.length;i++)this.cum.push(this.cum[i-1]+Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]));
    this.L=this.cum[this.cum.length-1];this.cache=new Map();this.sg=1;
    const um=this.L*(this.sym?0.3:0.5),vm=(this.S[0].v+this.S[this.S.length-1].v)/2,f=this.calc(um,vm),c=o.c||[0,0];
    if(f.n.dot(f.p.clone().sub(this.map(c[0],c[1],vm)))<0)this.sg=-1;
  }
  map(a,b,v){return this.ax==='y'?new V3(a,v,b):this.ax==='z'?new V3(a,b,v):new V3(v,b,a);}
  raw(u,v,out){
    const S=this.S,cum=this.cum,s=this.sym&&u<0?-1:1,au=this.sym?Math.abs(u):u;
    let k=0;while(k<S.length-2&&v>S[k+1].v)k++;
    const f=S.length>1?(v-S[k].v)/(S[k+1].v-S[k].v):0,A=S[k].p,B=S[Math.min(k+1,S.length-1)].p;
    let j=0;while(j<cum.length-2&&au>cum[j+1])j++;
    const g=(au-cum[j])/(cum[j+1]-cum[j]);
    out[0]=s*lerp(lerp(A[j][0],A[j+1][0],g),lerp(B[j][0],B[j+1][0],g),f);out[1]=lerp(lerp(A[j][1],A[j+1][1],g),lerp(B[j][1],B[j+1][1],g),f);
  }
  pos(u,v){
    const o=[0,0];let a=0,b=0;
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){const w=(3-Math.abs(i))*(2-Math.abs(j))/36;this.raw(u+i*this.wu/2,v+j*this.wv,o);a+=w*o[0];b+=w*o[1];}
    return this.map(a,b,v);
  }
  calc(u,v){
    const e=0.0015,p=this.pos(u,v),tu=this.pos(u+e,v).sub(this.pos(u-e,v)).normalize(),tv=this.pos(u,v+e).sub(this.pos(u,v-e)).normalize();
    return {p,n:new V3().crossVectors(tu,tv).normalize().multiplyScalar(this.sg),tu,tv};
  }
  fr(u,v){const k=u.toFixed(5)+'_'+v.toFixed(5);let f=this.cache.get(k);if(!f){f=this.calc(u,v);this.cache.set(k,f);}return f;}
}
const FLAT={fr:(u,v)=>({p:new V3(u,v,0),n:new V3(0,0,1),tu:new V3(1,0,0),tv:new V3(0,1,0)}),flat:true};

/* ---- outlines ---- */
const area=q=>{let a=0;for(let i=0;i<q.length;i++){const b=q[(i+1)%q.length];a+=q[i][0]*b[1]-b[0]*q[i][1];}return a/2;};
function ch(pts,r){                                  // cut every corner by r (or by the point's own third value)
  const o=[],n=pts.length;
  for(let i=0;i<n;i++){
    const p=pts[i],a=pts[(i+n-1)%n],b=pts[(i+1)%n],c=p[2]===undefined?r:p[2];
    if(!c){o.push([p[0],p[1]]);continue;}
    for(const q of [a,b]){const l=Math.hypot(q[0]-p[0],q[1]-p[1]),k=Math.min(c/l,0.45);o.push([lerp(p[0],q[0],k),lerp(p[1],q[1],k)]);}
  }
  return o;
}
const rect=(u0,v0,u1,v1,r)=>ch([[u0,v0],[u1,v0],[u1,v1],[u0,v1]],r||0);
const symU=(half,r)=>ch(half.concat(half.slice().reverse().filter(p=>Math.abs(p[0])>1e-6).map(p=>[-p[0],p[1],p[2]])),r||0);
const ngon=(r,n,a0)=>Array.from({length:n},(_,i)=>{const a=(a0||0)+i/n*2*PI;return [r*Math.cos(a),r*Math.sin(a)];});
const shift=(q,x,y)=>q.map(p=>[p[0]+x,p[1]+y,p[2]]);

/* ---- plate: any outline (with holes) laid on any surface, given thickness and a chamfer ----
   Watertight. Subdivides only where the surface curves, so flat faces stay as large polygons.
   Chamfer normals blend from face to side, which is the usual game-art weighted-normal bevel. */
function plate(K,surf,outline,o){
  if(skip(K,o.t<0.0045&&o.bot===false))return;
  const t=o.t,c0=Math.min(o.c===undefined?0.004:o.c,t*0.7),c=LOD.low&&c0<0.003?0:c0,off=o.off||0,back=!!o.back,mat=o.mat;
  const loops=[area(outline)<0?outline.slice().reverse():outline].concat((o.holes||[]).map(h=>area(h)>0?h.slice().reverse():h));
  const P0=[],P1=[],loopEdges=[],contours=[];
  for(const q of loops){
    const n=q.length,s=P0.length,ct=[];
    const nl=q.map((p,i)=>{const b=q[(i+1)%n],l=Math.hypot(b[0]-p[0],b[1]-p[1]);return [-(b[1]-p[1])/l,(b[0]-p[0])/l];});
    for(let i=0;i<n;i++){
      const a=nl[(i+n-1)%n],b=nl[i],k=c/Math.max(0.35,1+a[0]*b[0]+a[1]*b[1]);
      P0.push([q[i][0],q[i][1]]);const p1=[q[i][0]+(a[0]+b[0])*k,q[i][1]+(a[1]+b[1])*k];P1.push(p1);ct.push(new THREE.Vector2(p1[0],p1[1]));
      loopEdges.push([s+i,s+(i+1)%n]);
    }
    contours.push(ct);
  }
  const ar=(a,b,d)=>(P1[b][0]-P1[a][0])*(P1[d][1]-P1[a][1])-(P1[d][0]-P1[a][0])*(P1[b][1]-P1[a][1]);
  let T=THREE.ShapeUtils.triangulateShape(contours[0].slice(),contours.slice(1)).map(f=>ar(f[0],f[1],f[2])<0?[f[0],f[2],f[1]]:f);
  const ek=(a,b)=>a<b?a+'_'+b:b+'_'+a;
  const bnd=new Map(loopEdges.map(e=>[ek(e[0],e[1]),e]));
  const edges=()=>{const m=new Map();T.forEach((f,i)=>{for(let j=0;j<3;j++){const k=ek(f[j],f[(j+1)%3]);const r=m.get(k);if(r)r.push(i);else m.set(k,[i]);}});return m;};
  const flips=()=>{for(let pass=0;pass<4;pass++){let done=0;const used=new Set();
    for(const [k,r] of edges()){
      if(r.length<2||bnd.has(k)||used.has(r[0])||used.has(r[1]))continue;
      const [a,b]=k.split('_').map(Number),x=T[r[0]].find(q=>q!==a&&q!==b),y=T[r[1]].find(q=>q!==a&&q!==b);
      const ang=(p,q,s)=>{const u=[P1[q][0]-P1[p][0],P1[q][1]-P1[p][1]],w=[P1[s][0]-P1[p][0],P1[s][1]-P1[p][1]];return Math.acos(Math.max(-1,Math.min(1,(u[0]*w[0]+u[1]*w[1])/(Math.hypot(u[0],u[1])*Math.hypot(w[0],w[1])||1))));};
      if(ang(x,a,b)+ang(y,a,b)<=PI+1e-3)continue;
      const s1=ar(x,a,y),s2=ar(x,y,b);if(s1*s2<=1e-12)continue;
      T[r[0]]=s1>0?[x,a,y]:[x,y,a];T[r[1]]=s2>0?[x,y,b]:[x,b,y];used.add(r[0]);used.add(r[1]);done++;
    }
    if(!done)break;}};
  if(!surf.flat){
    flips();
    const bad=(a,b)=>{
      const L=Math.hypot(P1[a][0]-P1[b][0],P1[a][1]-P1[b][1]);if(L<(LOD.low?0.016:0.007))return 0;
      const A=surf.fr(P1[a][0],P1[a][1]),B=surf.fr(P1[b][0],P1[b][1]),M=surf.fr((P1[a][0]+P1[b][0])/2,(P1[a][1]+P1[b][1])/2);
      const dev=A.p.clone().add(B.p).multiplyScalar(0.5).distanceTo(M.p);
      if(LOD.low)return dev>0.0018||A.n.dot(M.n)<0.94||B.n.dot(M.n)<0.94?L:0;
      return dev>0.0007||A.n.dot(M.n)<0.985||B.n.dot(M.n)<0.985||(L>0.07&&(A.n.dot(B.n)<0.995))?L:0;
    };
    for(let pass=0;pass<14;pass++){
      const list=[];for(const [k,r] of edges()){const [a,b]=k.split('_').map(Number),L=bad(a,b);if(L)list.push([L,k,r,a,b]);}
      if(!list.length)break;
      list.sort((x,y)=>y[0]-x[0]);const used=new Set();
      for(const [,k,r,a,b] of list){
        if(r.some(i=>used.has(i)))continue;
        const m=P0.length;P0.push([(P0[a][0]+P0[b][0])/2,(P0[a][1]+P0[b][1])/2]);P1.push([(P1[a][0]+P1[b][0])/2,(P1[a][1]+P1[b][1])/2]);
        for(const i of r){
          const f=T[i],j=[0,1,2].find(q=>ek(f[q],f[(q+1)%3])===k),x=f[j],y=f[(j+1)%3],z=f[(j+2)%3];
          T[i]=[x,m,z];T.push([m,y,z]);used.add(i);used.add(T.length-1);
        }
        const e=bnd.get(k);if(e){bnd.delete(k);bnd.set(ek(e[0],m),[e[0],m]);bnd.set(ek(m,e[1]),[m,e[1]]);}
      }
      flips();
    }
  }
  const N=P0.length,at=(q,h)=>{const f=surf.fr(q[0],q[1]);return f.p.clone().addScaledVector(f.n,h);};
  // cap and underside
  const cp=[],cn=[],cu=[],cw=[],idx=[];
  for(let i=0;i<N;i++){cp.push(at(P1[i],off+t));cn.push(surf.fr(P1[i][0],P1[i][1]).n);cu.push(P1[i]);cw.push(0);}
  T.forEach(f=>idx.push(f[0],f[1],f[2]));K.add(mat,cp,cn,cu,cw,idx);
  const Q=back?P1:P0;
  if(o.bot!==false)K.add(mat,Q.map(q=>at(q,off)),Q.map(q=>surf.fr(q[0],q[1]).n.clone().negate()),Q,Q.map(()=>0),idx.slice());
  // rim: chamfer strip(s) and side wall
  const E=[...bnd.values()],next=new Map(),prev=new Map(),dir=new Map();
  const dOf=e=>{const a=P0[e[0]],b=P0[e[1]],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,-(b[0]-a[0])/l];};
  for(const e of E){next.set(e[0],e);prev.set(e[1],e);dir.set(e,dOf(e));}
  const side=(e,vtx)=>{
    const d=dir.get(e),o2=vtx===e[0]?prev.get(vtx):next.get(vtx),d2=dir.get(o2);let x=d[0],y=d[1];
    if(d[0]*d2[0]+d[1]*d2[1]>0.82){x+=d2[0];y+=d2[1];}
    const f=surf.fr(P0[vtx][0],P0[vtx][1]);return f.tu.clone().multiplyScalar(x).addScaledVector(f.tv,y).normalize();
  };
  const rp=[],rn=[],ru=[],rw=[],ri=[];
  const wr=o.wear===undefined?1:o.wear;
  for(const e of E){
    const rows=[];
    if(c>0)rows.push([P1,off+t,'n',wr]);
    rows.push([P0,off+t-c,'s',wr]);const wall=rows.length;
    rows.push([P0,off+t-c,'s',0]);
    if(back&&c>0){rows.push([P0,off+c,'s',0]);rows.push([P0,off+c,'s',wr]);rows.push([P1,off,'b',wr]);}else rows.push([P0,off,'s',0]);
    const b=rp.length;
    rows.forEach(r=>e.forEach(v=>{
      rp.push(at(r[0][v],r[1]));const f=surf.fr(r[0][v][0],r[0][v][1]);
      rn.push(r[2]==='n'?f.n:r[2]==='b'?f.n.clone().negate():side(e,v));ru.push([P0[v][0]+P0[v][1],r[1]]);rw.push(r[3]);
    }));
    for(let k=0;k<rows.length-1;k++){
      if(k===wall-1||(back&&c>0&&k===wall+1))continue; // wear mask is split between chamfer and wall
      const i=b+k*2;                                // orient by the outward side, not the blended normal
      ri.push(i,i+1,i+3,i,i+3,i+2);
    }
  }
  K.add(mat,rp,rn,ru,rw,ri);
}
const prism=(K,q,depth,c,mat,o)=>plate(K,FLAT,q,Object.assign({t:depth,off:-depth/2,c,mat,back:true},o||{}));

/* ---- chamfered solids ---- */
function hexa(K,cs,c,mat,wear){                      // cs: 8 corners indexed by bits x|y<<1|z<<2
  const ln=(a,b)=>v3(cs[a]).distanceTo(v3(cs[b]));
  if(skip(K,Math.min(ln(0,1),ln(0,2),ln(0,4))<=0.0045))return;
  if(LOD.low&&c<0.0035)c=0;
  const C=cs.map(v3),F=[[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6],[0,1,3,2],[4,5,7,6]],mid=C.reduce((a,b)=>a.add(b),new V3()).multiplyScalar(1/8);
  const p=[],n=[],u=[],w=[],ix=[],at={};
  F.forEach((f,fi)=>{
    const nn=new V3().crossVectors(C[f[2]].clone().sub(C[f[0]]),C[f[3]].clone().sub(C[f[1]])).normalize();
    if(nn.dot(C[f[0]].clone().sub(mid))<0)nn.negate();
    f.forEach((ci,j)=>{
      const a=C[f[(j+1)%4]].clone().sub(C[ci]),b=C[f[(j+3)%4]].clone().sub(C[ci]),la=a.length(),lb=b.length();
      at[fi+'_'+ci]=p.length;
      p.push(C[ci].clone().addScaledVector(a,Math.min(c/la,0.45)).addScaledVector(b,Math.min(c/lb,0.45)));n.push(nn);
      const q=p[p.length-1];u.push(Math.abs(nn.x)>0.6?[q.z,q.y]:Math.abs(nn.y)>0.6?[q.x,q.z]:[q.x,q.y]);w.push(0);
    });
    const b=p.length-4;ix.push(b,b+1,b+2,b,b+2,b+3);
  });
  K.add(mat,p,n,u,w,ix);if(LOD.low&&!c)return;
  const wx=[],ww=w.map(()=>wear===undefined?1:wear);
  for(let i=0;i<8;i++)for(const bit of [1,2,4]){const j=i^bit;if(j<i)continue;const fs=[0,1,2,3,4,5].filter(f=>F[f].includes(i)&&F[f].includes(j));
    const a=at[fs[0]+'_'+i],b=at[fs[0]+'_'+j],d=at[fs[1]+'_'+i],e=at[fs[1]+'_'+j];wx.push(a,b,e,a,e,d);}
  for(let i=0;i<8;i++){const fs=[0,1,2,3,4,5].filter(f=>F[f].includes(i));wx.push(at[fs[0]+'_'+i],at[fs[1]+'_'+i],at[fs[2]+'_'+i]);}
  K.add(mat,p,n,u,ww,wx);
}
function box(K,w,h,d,c,mat,pos,rot,taper){           // taper: [x,z] scale of the top face
  const tx=taper?taper[0]:1,tz=taper?taper[1]:1,cs=[];
  for(let i=0;i<8;i++){const y=i&2?1:-1;cs.push([(i&1?1:-1)*w/2*(y>0?tx:1),y*h/2,(i&4?1:-1)*d/2*(y>0?tz:1)]);}
  K.at(pos,rot,()=>hexa(K,cs,c,mat));
}
function beam(K,a,b,w,t,c,mat,hint,w2){              // bar from a to b; w lies along the hint axis, t across it
  const A=v3(a),B=v3(b),y=B.clone().sub(A).normalize(),h=v3(hint||[0,0,1]),x=h.addScaledVector(y,-h.dot(y)).normalize(),z=new V3().crossVectors(x,y),cs=[];
  for(let i=0;i<8;i++){const top=i&2,ww=(top&&w2!==undefined?w2:w)/2;cs.push((top?B:A).clone().addScaledVector(x,(i&1?1:-1)*ww).addScaledVector(z,(i&4?1:-1)*t/2));}
  hexa(K,cs,c,mat);
}
function lathe(K,prof,seg,c,mat,o){                  // prof [[r,y],...] turned around local Y, corners softened by c
  o=o||{};if(skip(K,false))return;
  seg=lowSeg(Math.max(...prof.map(q=>q[0])),seg);if(LOD.low&&c<0.0025)c=0;
  const n=prof.length,rows=[];
  for(let i=0;i<n-1;i++){
    const a=prof[i],b=prof[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,k=Math.min(c,l*0.45);
    const s=i===0?0:k,e=i===n-2?0:k;
    rows.push([a[0]+dx*s,a[1]+dy*s,dy,-dx],[b[0]-dx*e,b[1]-dy*e,dy,-dx]);
  }
  const p=[],nn=[],u=[],w=[],ix=[],p2=[],n2=[],ix2=[];
  const flat=!!o.flat,cols=flat?seg*2:seg+1;
  rows.forEach((r,ri)=>{for(let j=0;j<cols;j++){
    const a=flat?(((j+1)>>1)/seg*2*PI):(j/seg*2*PI),an=flat?((Math.floor(j/2)+0.5)/seg*2*PI):a;
    p.push(new V3(r[0]*Math.cos(a),r[1],r[0]*Math.sin(a)));nn.push(new V3(r[2]*Math.cos(an),r[3],r[2]*Math.sin(an)));
    u.push([j/(cols-1)*(o.ru||1),ri/(rows.length-1)]);w.push(0);
  }});
  const wx=[];
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<cols-1;j++){if(flat&&j%2)continue;const a=i*cols+j,b=a+1,d=a+cols,e=d+1;(i%2?wx:ix).push(a,b,e,a,e,d);}
  K.add(mat,p,nn,u,w,ix);K.add(mat,p,nn,u,w.map(()=>o.wear===undefined?0.8:o.wear),wx);
}
const AX=[0,0,-PI/2],AZ=[PI/2,0,0];                  // turn local Y to +X / +Z
function disc(K,r,h,mat,pos,rot,seg,c,r2){K.at(pos,rot,()=>lathe(K,[[0,-h/2],[r,-h/2],[r2===undefined?r:r2,h/2],[0,h/2]],seg||24,c===undefined?0.002:c,mat));}
function tubeWall(K,ro,ri,h,mat,pos,rot,seg,c){K.at(pos,rot,()=>lathe(K,[[ri,-h/2],[ro,-h/2],[ro,h/2],[ri,h/2],[ri,-h/2]],seg||28,c===undefined?0.0015:c,mat));}
function rod(K,a,b,r,mat,seg){
  const A=v3(a),B=v3(b),d=B.clone().sub(A),L=d.length(),q=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()),e=new THREE.Euler().setFromQuaternion(q);
  K.at(A.toArray(),[e.x,e.y,e.z],()=>lathe(K,[[0,0],[r,0],[r,L],[0,L]],seg||14,Math.min(0.0015,r*0.3),mat));
}
function bolt(K,h,r){r=r||0.0055;LOD.mute++;K.at([0,0,h||0],AZ,()=>{lathe(K,[[0,0],[r*1.35,0],[r*1.35,0.0012],[0,0.0012]],10,0.0004,MAT.bolt);lathe(K,[[r,0.0012],[r,0.005],[0,0.005]],6,0.001,MAT.bolt,{flat:true});});LOD.mute--;}
function tube(K,pts,r,mat,o){
  o=o||{};if(skip(K,false))return;const curve=new THREE.CatmullRomCurve3(pts.map(v3),!!o.closed,'centripetal'),len=curve.getLength(),n=Math.max(LOD.low?4:6,Math.round(len/(o.step||0.014)/(LOD.low?2:1))),seg=LOD.low?Math.min(o.seg||10,r<0.007?5:7):o.seg||10,fr=curve.computeFrenetFrames(n,!!o.closed);
  const p=[],nn=[],u=[],w=[],ix=[];
  for(let i=0;i<=n;i++){const c=curve.getPointAt(i/n);for(let j=0;j<=seg;j++){const a=j/seg*2*PI,d=fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));
    p.push(c.clone().addScaledVector(d,r));nn.push(d);u.push(o.braid?[i/n*len/0.04,j/seg*2]:[i/n*len,j/seg]);w.push(0);}}
  for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+1,d=a+seg+1,e=d+1;ix.push(a,b,e,a,e,d);}
  K.add(mat,p,nn,u,w,ix);
}
function gland(K,p,dir,r,L){const A=v3(p),d=v3(dir).normalize();rod(K,A.clone().addScaledVector(d,-L/2),A.clone().addScaledVector(d,L/2),r,MAT.gun,14);rod(K,A.clone().addScaledVector(d,-L*0.18),A.clone().addScaledVector(d,L*0.18),r*1.2,MAT.gun,6);}
function piston(K,a,b,r){
  const A=v3(a),B=v3(b),d=B.clone().sub(A).normalize(),P=k=>A.clone().lerp(B,k);
  rod(K,P(0),P(0.6),r,MAT.gun,16);rod(K,P(0.57),P(0.64),r*1.2,MAT.gun,16);rod(K,P(0.5),P(1),r*0.5,MAT.rod,12);
  for(const q of [A,B]){const m=q;rod(K,m.clone().add(new V3(-r*1.1,0,0)),m.clone().add(new V3(r*1.1,0,0)),r*0.95,MAT.gun,12);}
}
function quad(K,w,h,mat,pos,rot){if(skip(K,true))return;K.at(pos,rot,()=>K.add(mat,[new V3(-w/2,-h/2,0),new V3(w/2,-h/2,0),new V3(w/2,h/2,0),new V3(-w/2,h/2,0)],[0,1,2,3].map(()=>new V3(0,0,1)),[[0,0],[1,0],[1,1],[0,1]],[0,0,0,0],[0,1,2,0,2,3]));}
function label(K,s,u0,v0,u1,v1,off,mat){            // flat artwork that follows a curved surface
  if(skip(K,true))return;const p=[],n=[],u=[],w=[],ix=[],nu=8,nv=4;
  for(let i=0;i<=nv;i++)for(let j=0;j<=nu;j++){const f=s.fr(lerp(u0,u1,j/nu),lerp(v0,v1,i/nv));p.push(f.p.clone().addScaledVector(f.n,off));n.push(f.n.clone());u.push([j/nu,i/nv]);w.push(0);}
  for(let i=0;i<nv;i++)for(let j=0;j<nu;j++){const a=i*(nu+1)+j,b=a+1,d=a+nu+1,e=d+1;ix.push(a,b,e,a,e,d);}
  K.add(mat,p,n,u,w,ix);
}
function loft(K,s,v0,v1,nu,nv,mat){                  // closed body volume from a symmetric surface
  K.piece++;
  const p=[],n=[],u=[],w=[],ix=[];
  for(let i=0;i<=nv;i++)for(let j=0;j<=nu;j++){const v=lerp(v0,v1,i/nv),uu=lerp(-s.L,s.L,j/nu),f=s.calc(Math.max(-s.L+1e-4,Math.min(s.L-1e-4,uu)),v);p.push(f.p);n.push(f.n);u.push([uu,v]);w.push(0);}
  for(let i=0;i<nv;i++)for(let j=0;j<nu;j++){const a=i*(nu+1)+j,b=a+1,d=a+nu+1,e=d+1;ix.push(a,b,e,a,e,d);}
  K.add(mat,p,n,u,w,ix);
  for(const i of [0,nv]){
    const q=[],m=[],c=new V3(),x=[];for(let j=0;j<=nu;j++)c.add(p[i*(nu+1)+j]);c.multiplyScalar(1/(nu+1));
    const dir=s.map(0,0,1).sub(s.map(0,0,0)).multiplyScalar(i?1:-1);q.push(c);m.push(dir);
    for(let j=0;j<=nu;j++){q.push(p[i*(nu+1)+j]);m.push(dir);if(j)x.push(0,j,j+1);}
    K.add(mat,q,m,q.map(()=>[0,0]),q.map(()=>0),x);
  }
}
function ball(K,r,mat,pos,sc){
  K.piece++;
  const g=new THREE.SphereGeometry(r,20,14),P=g.attributes.position,N=g.attributes.normal,p=[],n=[],u=[],w=[],s=sc||[1,1,1];
  for(let i=0;i<P.count;i++){p.push(new V3(P.getX(i)*s[0],P.getY(i)*s[1],P.getZ(i)*s[2]));n.push(new V3(N.getX(i)/s[0],N.getY(i)/s[1],N.getZ(i)/s[2]).normalize());u.push([0,0]);w.push(0);}
  K.at(pos,null,()=>K.add(mat,p,n,u,w,Array.from(g.index.array)));
}
/* profile helpers: half cross-sections from the front centre line round to the back */
const oct=(w,f,b,k)=>{k=k||0.45;b=b===undefined?f:b;return [[0,f],[w*k,f],[w,f*k],[w,-b*k],[w*k,-b],[0,-b]];};
const ell=(w,f,b,e)=>{const o=[],n=10,q=2/(e||2.4);for(let i=0;i<=n;i++){const a=i/n*PI,s=Math.sin(a),c=Math.cos(a);o.push([w*Math.pow(Math.abs(s),q),(c>0?f:b)*Math.sign(c)*Math.pow(Math.abs(c),q)]);}return o;};
