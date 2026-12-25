// hands the whole scene to Blender: shapes, materials and textures once, then where everything is on every frame
import * as T from 'three';const X=window.X,{S,cam}=X;
const save=(n,b)=>fetch('/save/'+n,{method:'POST',body:b}),skip=new Set([X.bgM,X.floor,X.hideM]);
const geos=[],gi=new Map(),mats=[],mi=new Map(),texs=[],ti=new Map(),ents=[],bufs=[];let off=0;
const push=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);bufs.push(b.slice());const o=off;off+=b.length;return[o,a.length]};
const tex=t=>{if(!t)return-1;if(!ti.has(t)){ti.set(t,texs.length);texs.push(t)}return ti.get(t)};
const mat=m=>{if(!mi.has(m)){mi.set(m,mats.length);const c=m.color,e=m.emissive;mats.push({k:m.userData.k||(m.sheen>0?'cloth':''),basic:!!m.isMeshBasicMaterial,color:[c.r,c.g,c.b],rough:m.roughness??1,metal:m.metalness??0,coat:m.clearcoat??0,coatR:m.clearcoatRoughness??0,em:e?[e.r,e.g,e.b]:[0,0,0],emI:m.emissiveIntensity??0,op:m.opacity,tr:m.transparent,map:tex(m.map),emap:tex(m.emissiveMap),rep:m.map?[m.map.repeat.x,m.map.repeat.y]:[1,1],add:m.blending===T.AdditiveBlending,hex:'#'+c.getHexString()})}return mi.get(m)};
function geo(g,inst){const key=inst||g;if(gi.has(key))return gi.get(key);let p=g.attributes.position.array,n=g.attributes.normal?.array,u=g.attributes.uv?.array,ix=g.index?g.index.array:Uint32Array.from({length:p.length/3},(_,i)=>i),col=null;
  if(inst){const N=inst.count,nv=p.length/3,P=new Float32Array(N*p.length),NN=new Float32Array(N*p.length),U=u?new Float32Array(N*u.length):null,I=new Uint32Array(N*ix.length),C=new Float32Array(N*p.length),M=new T.Matrix4(),v=new T.Vector3(),q=new T.Matrix3(),c=new T.Color(1,1,1);for(let k=0;k<N;k++){inst.getMatrixAt(k,M);q.getNormalMatrix(M);if(inst.instanceColor)inst.getColorAt(k,c);for(let i=0;i<nv;i++){v.fromArray(p,i*3).applyMatrix4(M).toArray(P,(k*nv+i)*3);v.fromArray(n,i*3).applyMatrix3(q).normalize().toArray(NN,(k*nv+i)*3);c.toArray(C,(k*nv+i)*3)}if(U)U.set(u,k*u.length);for(let i=0;i<ix.length;i++)I[k*ix.length+i]=ix[i]+k*nv}p=P;n=NN;u=U;ix=I;col=C}
  const d={p:push(new Float32Array(p)),i:push(new Uint32Array(ix))};if(n)d.n=push(new Float32Array(n));if(u)d.u=push(new Float32Array(u));if(col)d.c=push(col);if(g.groups?.length&&!inst)d.g=g.groups;gi.set(key,geos.length);geos.push(d);return geos.length-1}
X.world(0,[0,0]);
S.traverse(o=>{if(!o.isMesh||skip.has(o))return;const ms=Array.isArray(o.material)?o.material.map(mat):[mat(o.material)];
  if(o.isInstancedMesh&&X.dyn.includes(o)){const g=geo(o.geometry);for(let i=0;i<o.count;i++){const c=new T.Color(1,1,1);if(o.instanceColor)o.getColorAt(i,c);ents.push({o,i,g,m:ms,tint:o.instanceColor?c.toArray():null,blur:o!==X.dyn[0]})}}
  else ents.push({o,i:-1,g:geo(o.geometry,o.isInstancedMesh?o:null),m:ms,morph:X.morph.indexOf(o),blur:true})});
const img=c=>new Promise(r=>c.toBlob(r,'image/png'));
window.xstatic=async()=>{const all=new Uint8Array(off);let k=0;for(const b of bufs){all.set(b,k);k+=b.length}await save('geo.bin',all);for(let i=0;i<texs.length;i++)await save(`tex${i}.png`,await img(texs[i].image));
  await save('scene.json',JSON.stringify({geos,mats,ents:ents.map(e=>({g:e.g,m:e.m,tint:e.tint||null,morph:e.morph??-1,blur:e.blur,cast:e.o.castShadow})),drawing:tex(X.S.children.length?texs.find(t=>t.image===X.pc):null),fov:cam.fov}));return ents.length};
const W=new T.Matrix4(),L=new T.Matrix4();
window.xframe=async(f,t)=>{X.world(t,[0,0]);X.bg(t);X.dom(t);S.updateMatrixWorld(true);const vis=new Map(),V=o=>{if(!o)return true;if(vis.has(o))return vis.get(o);const r=o.visible&&V(o.parent);vis.set(o,r);return r};
  const id=[],d=[];ents.forEach((e,n)=>{if(!V(e.o))return;let M=e.o.matrixWorld;if(e.i>=0){e.o.getMatrixAt(e.i,L);M=W.multiplyMatrices(e.o.matrixWorld,L)}const a=M.elements;if(Math.hypot(a[0],a[1],a[2])<.004||Math.hypot(a[4],a[5],a[6])<.002)return;const m=Array.isArray(e.o.material)?e.o.material[0]:e.o.material,c=m.color;id.push(n);d.push(...a,m.emissiveIntensity??0,m.opacity,c.r,c.g,c.b,m.map?m.map.offset.x:0)});
  const w=X.warm,s=X.sun,mo=X.morph.map(o=>V(o)?1:0),h=[id.length,...cam.matrixWorld.elements,s.intensity/2.5,w.intensity,w.position.x,w.position.y,w.position.z,s.color.b>.95?1:0,...mo];
  const parts=[new Float32Array(h),new Float32Array(id),new Float32Array(d)];X.morph.forEach((o,i)=>{if(mo[i])parts.push(new Float32Array(o.geometry.attributes.position.array))});await save(`f/${f}.bin`,new Blob(parts));
  await save(`bg/${f}.png`,await img(X.bgC));if(t>31.5&&t<35.3)await save(`draw/${f}.png`,await img(X.pc))};
// glow, smoke: drawn alone on black, screened over the picture later
window.xfx=t=>{X.world(t,[0,0]);const keep=[...X.HA,X.lampH,...X.smoke];S.children.forEach(o=>{if(!keep.includes(o))o.visible=false});const on=keep.some(o=>o.visible&&o.material.opacity>.003);X.R.setRenderTarget(null);X.R.setClearColor(0,1);X.R.clear();X.R.render(S,cam);X.R.getContext().finish();return on};
