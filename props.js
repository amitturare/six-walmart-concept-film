import * as T from 'three';import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';import {rng,lerp} from './util.js';
export const YEL='#FFC220',BLU='#0053E2';
export const mat=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.38,clearcoat:.5,clearcoatRoughness:.25,...o});
const soft=c=>mat(c,{roughness:.85,clearcoat:0,sheen:.6,sheenRoughness:.6,sheenColor:new T.Color(c)});
const add=(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;g.add(o);return o};
const ball=(g,m,x,y,z,a,b=a,c=a)=>{const o=add(g,new T.SphereGeometry(1,40,28),m,x,y,z);o.scale.set(a,b,c);return o};
const cyl=(r,h,r2=r)=>new T.CylinderGeometry(r2,r,h,40),cap=(r,l)=>new T.CapsuleGeometry(r,l,10,24),V=(...a)=>new T.Vector3(...a);
const tube=(pts,r,n=50)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,14);
const lathe=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),64);
// one ray of the spark: the logo's outline turned round its own axis. 1 unit = 10 logo units. Wide end down.
export function rayGeo(){const r1=.32,r2=.4694,L=2.145,y1=L/2-r1,y2=-L/2+r2,p=[],a=Math.asin((r2-r1)/(y1-y2));
  for(let i=0;i<=20;i++){const q=lerp(-Math.PI/2,a,i/20);p.push([Math.max(0,r2*Math.cos(q)),y2+r2*Math.sin(q)])}for(let i=0;i<=20;i++){const q=lerp(a,Math.PI/2,i/20);p.push([Math.max(0,r1*Math.cos(q)),y1+r1*Math.sin(q)])}return lathe(p)}
export function starShape(n,R,r){const s=new T.Shape();for(let i=0;i<n*2;i++){const q=i*Math.PI/n+Math.PI/2,k=i%2?r:R;s[i?'lineTo':'moveTo'](Math.cos(q)*k,Math.sin(q)*k)}s.closePath();return s}
const ext=(s,d=.1)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelSize:.05,bevelThickness:.05,bevelSegments:5,curveSegments:24});g.translate(0,0,-d/2);return g};
// 1: bedside
export function bedroom(){const g=new T.Group(),w=mat('#f3efe6'),wood=mat('#c98d55',{roughness:.6,clearcoat:.15});
  const stool=new T.Group();add(stool,lathe([[0,.92],[.95,.92],[1.02,.98],[1.02,1.06],[.95,1.12],[0,1.12]]),wood);for(let i=0;i<3;i++){const q=i*2.094+.5;add(stool,cyl(.07,1,.1),wood,Math.cos(q)*.68,.48,Math.sin(q)*.68,Math.sin(q)*.14,0,-Math.cos(q)*.14*-1)}
  add(stool,lathe([[0,1.12],[.5,1.12],[.52,1.18],[.42,1.3],[.3,1.34],[0,1.34]]),w);g.add(stool);
  const crib=new T.Group();for(const z of[-1,1]){for(let i=0;i<9;i++)add(crib,cap(.055,1.62),w,-1.8+i*.45,1.36,z);add(crib,cap(.1,3.9),w,0,2.28,z,0,0,Math.PI/2);add(crib,cap(.1,3.9),w,0,.5,z,0,0,Math.PI/2)}for(const x of[-2.05,2.05])for(const z of[-1,1]){add(crib,cap(.12,2.3),w,x,1.28,z);ball(crib,w,x,2.62,z,.17)}
  add(crib,new RoundedBoxGeometry(3.9,.4,1.9,5,.15),soft('#8fb8ff'),0,.72,0);
  const b0=crib;const bn=new T.Group();bn.scale.setScalar(.8);bn.position.set(1.25,.2,.1);bn.rotation.y=.5;crib.add(bn);const b=soft('#e9dccb');ball(bn,b,.2,1.25,0,.5,.45,.42);ball(bn,b,-.45,1.5,.1,.38,.36,.36);for(const z of[-.1,.28]){const e=add(bn,cap(.1,.55),b,-.4,2.05,z,z*1.2,0,z<0?.25:-.2)}ball(bn,mat('#3a2c2a'),-.66,1.56,.4,.045);ball(bn,mat('#f08fa0'),-.8,1.46,.25,.05);
  crib.position.set(3.7,0,-2);g.add(crib);
  const mob=new T.Group();add(mob,cyl(.012,8),w,0,5,0);const spin=new T.Group();add(spin,new T.TorusGeometry(1.05,.045,12,60),wood,0,1,0,Math.PI/2);const cs=['#ff7d6b','#ffffff','#8fd3ff','#ffb3d1','#7fe0b2'];
  for(let i=0;i<5;i++){const q=i*Math.PI*2/5,x=Math.cos(q)*1.05,z=Math.sin(q)*1.05,l=.7+(i%2)*.35;add(spin,cyl(.01,l),w,x,1-l/2,z);if(i%2)ball(spin,soft(cs[i]),x,.8-l,z,.24);else add(spin,ext(starShape(5,.27,.14)),soft(cs[i]),x,.8-l,z,0,q)}mob.add(spin);mob.userData.spin=spin;mob.position.set(3.7,3.75,-1.8);g.add(mob);
  g.userData={stool,crib,mob};return g}
// 2: boots
export function boot(){const g=new T.Group(),m=mat(YEL,{roughness:.2,clearcoat:1,side:T.DoubleSide});
  const sh=add(g,lathe([[.36,.35],[.4,.6],[.42,1.1],[.47,1.62],[.5,1.66],[.5,1.74],[.45,1.75],[.43,1.68],[.38,1.1],[.34,.5]]),m);
  const f=add(g,new T.SphereGeometry(1,48,32),m,-.3,.46,0);f.scale.set(.78,.36,.43);ball(g,m,.02,.46,0,.41,.36,.4);
  const so=mat('#fff4d6',{roughness:.6}),s=new T.Shape();s.absellipse(-.3,0,.8,.45,0,Math.PI*2);const e=add(g,new T.ExtrudeGeometry(s,{depth:.12,bevelSize:.02,bevelThickness:.03,bevelSegments:3,curveSegments:40}),so,0,.16,0,Math.PI/2);
  add(g,new T.TorusGeometry(.475,.05,12,50),mat('#fff4d6'),0,1.7,0,Math.PI/2);const lp=add(g,new T.TorusGeometry(.13,.035,10,30),m,.5,1.58,0);return g}
export function umbrella(){const g=new T.Group(),n=8,R=1.75,A=[mat('#ff5a4d',{side:T.DoubleSide,roughness:.5}),mat('#ffffff',{side:T.DoubleSide,roughness:.5})];
  for(let k=0;k<n;k++){const P=[],I=[],S=14;for(let i=0;i<=S;i++)for(let j=0;j<=S;j++){const u=i/S,q=(k+j/S)*Math.PI*2/n,b=Math.sin(j/S*Math.PI),r=R*Math.sin(u*1.35)*(1-.07*b*u*u);P.push(Math.cos(q)*r,1.15*Math.cos(u*1.35)+.12*b*u*u*u,Math.sin(q)*r);if(i<S&&j<S){const a=i*(S+1)+j;I.push(a,a+1,a+S+1,a+1,a+S+2,a+S+1)}}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setIndex(I);e.computeVertexNormals();add(g,e,A[k%2])}
  const w=mat('#7a4a2a');add(g,cyl(.045,3),w,0,-.3,0);add(g,cap(.05,.15),w,0,1.25,0);add(g,new T.TorusGeometry(.22,.055,12,30,Math.PI),w,.22,-1.8,0,0,0,Math.PI);return g}
export function frog(){const g=new T.Group(),m=mat('#45b649'),w=mat('#fff'),k=mat('#17301a');ball(g,m,0,.36,0,.46,.36,.42);ball(g,mat('#d9f5b0'),-.12,.3,.12,.36,.27,.34);for(const z of[-.2,.2]){ball(g,m,-.16,.7,z+.05,.15);ball(g,w,-.24,.73,z+.1,.1);ball(g,k,-.31,.74,z+.13,.055);ball(g,m,.2,.16,z*2,.26,.14,.17);ball(g,m,-.3,.06,z*1.6,.17,.06,.1)}return g}
// 3: tricycle, faces +x
export function trike(){const g=new T.Group(),b=mat(BLU,{roughness:.25,clearcoat:1}),y=mat(YEL,{roughness:.3,clearcoat:1}),w=mat('#fff'),d=mat('#1b2036'),wh=[];
  const wheel=(r,x,z)=>{const q=new T.Group();add(q,new T.TorusGeometry(r-.13,.13,20,64),y);add(q,new T.TorusGeometry(r-.27,.035,10,50),w);for(let i=0;i<6;i++)add(q,cyl(.028,r-.25),w,Math.sin(i*1.0472)*(r-.27)/2,Math.cos(i*1.0472)*(r-.27)/2,0,0,0,-i*1.0472);const h=add(q,cyl(.12,.22),b,0,0,0,Math.PI/2);q.position.set(x,r,z);g.add(q);wh.push({q,r})};
  wheel(.86,1.2,0);wheel(.6,-1.05,.82);wheel(.6,-1.05,-.82);const f=new T.Group();
  add(f,cyl(.07,1.75),d,-1.05,.6,0,Math.PI/2);add(f,tube([[-1.05,.62,0],[-.6,.95,0],[.2,1.2,0],[.86,1.98,0]],.11),b);
  for(const z of[-.24,.24])add(f,tube([[1.2,.86,z],[1.08,1.35,z],[.9,1.95,z*.5]],.065),b);add(f,cyl(.09,.75),b,.8,2.2,0,0,0,.28);add(f,tube([[.55,2.5,-.85],[.66,2.62,-.5],[.7,2.56,0],[.66,2.62,.5],[.55,2.5,.85]],.06),w);
  for(const z of[-1,1]){add(f,cap(.09,.26),d,.51,2.46,z*.95,Math.PI/2);['#ff5a4d','#fff','#7fe0b2',YEL].forEach((c,i)=>add(f,tube([[.51,2.46,z*1.1],[.47,2.36-i*.02,z*(1.2+i*.02)],[.42-i*.04,2.16-i*.03,z*(1.22+i*.04)]],.022,16),mat(c)))}
  const se=ball(f,d,-.55,1.5,0,.5,.13,.4);add(f,cyl(.06,.5),d,-.5,1.2,0);ball(f,mat('#e8eef7',{metalness:.9,roughness:.15}),.72,2.7,.28,.14);
  const ped=new T.Group();add(ped,cyl(.05,1.1),d,0,0,0,Math.PI/2);for(const z of[-1,1]){add(ped,cap(.045,.3),d,0,z*.17,z*.5);add(ped,new RoundedBoxGeometry(.32,.09,.26,3,.03),y,0,z*.36,z*.62)}ped.position.set(1.2,.86,0);f.add(ped);
  g.add(f);g.userData={wh,f,ped};return g}
// 4: fort
export function teddy(){const g=new T.Group(),m=soft('#a9713f'),l=soft('#e2bd8d'),k=mat('#2a1a14');ball(g,m,0,.62,0,.52,.58,.46);ball(g,l,0,.6,.24,.34,.4,.28);ball(g,m,0,1.42,.03,.44,.4,.4);ball(g,l,0,1.32,.36,.2,.15,.14);ball(g,k,0,1.38,.49,.065,.05,.05);for(const x of[-1,1]){ball(g,m,x*.34,1.76,0,.16,.16,.1);ball(g,l,x*.34,1.76,.07,.09,.09,.06);ball(g,k,x*.16,1.5,.38,.05);const a=add(g,cap(.14,.4),m,x*.54,.75,.14,-.5,0,x*.6);ball(g,m,x*.36,.17,.48,.19,.19,.34);ball(g,l,x*.36,.19,.8,.12,.12,.04)}return g}
export function pillow(c){const e=new RoundedBoxGeometry(1.5,.5,1.1,14,.25),p=e.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/.75,z=p.getZ(i)/.55;p.setY(i,p.getY(i)*(1.15-.55*Math.max(x*x,z*z)))}e.computeVertexNormals();const o=new T.Mesh(e,soft(c));o.castShadow=o.receiveShadow=true;return o}
// blanket: verlet cloth dropped on four poles, simulated once, then played back
export function blanket(poles,H){const n=49,W=6.9,dx=W/(n-1),P=new Float32Array(n*n*3),O=new Float32Array(n*n*3),inv=new Float32Array(n*n).fill(1),F=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*3,x=(i/(n-1)-.5)*W,z=(j/(n-1)-.5)*W;P[k]=O[k]=x;P[k+1]=O[k+1]=H+1.7+.22*Math.sin(x*1.1+z*.6)+.15*Math.cos(z*1.7);P[k+2]=O[k+2]=z-1.5}
  const C=[];const c=(a,b,l)=>C.push([a,b,l]);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*n+i;if(i<n-1)c(a,a+1,dx);if(j<n-1)c(a,a+n,dx);if(i<n-1&&j<n-1){c(a,a+n+1,dx*1.4142);c(a+1,a+n,dx*1.4142)}if(i<n-2)c(a,a+2,dx*2);if(j<n-2)c(a,a+2*n,dx*2)}
  const pin=poles.map(([x,z])=>{let b=0,d=1e9;for(let k=0;k<n*n;k++){const q=(P[k*3]-x)**2+(P[k*3+2]-z)**2;if(q<d){d=q;b=k}}return{k:b,x,z,on:false}});
  const sub=2,dt=1/60/sub;for(let fr=0;fr<250;fr++){F.push(P.slice());for(let s=0;s<sub;s++){for(let k=0;k<n*n;k++){if(!inv[k])continue;for(let d=0;d<3;d++){const q=k*3+d,v=(P[q]-O[q])*.985;O[q]=P[q];P[q]+=v+(d===1?-15*dt*dt:0)}}
    for(const p of pin)if(!p.on&&P[p.k*3+1]<=H+.03){p.on=true;inv[p.k]=0;P[p.k*3]=O[p.k*3]=p.x;P[p.k*3+1]=O[p.k*3+1]=H+.03;P[p.k*3+2]=O[p.k*3+2]=p.z}
    for(let it=0;it<22;it++)for(const [a,b,l] of C){const A=a*3,B=b*3,x=P[B]-P[A],y=P[B+1]-P[A+1],z=P[B+2]-P[A+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,w=inv[a]+inv[b];if(!w)continue;const e=(d-l)/d/w*(l>dx*1.5&&d>l?0:l>dx*1.2?.25:.9);P[A]+=x*e*inv[a];P[A+1]+=y*e*inv[a];P[A+2]+=z*e*inv[a];P[B]-=x*e*inv[b];P[B+1]-=y*e*inv[b];P[B+2]-=z*e*inv[b]}
    for(let k=0;k<n*n;k++)if(P[k*3+1]<.04)P[k*3+1]=.04}}
  const g=new T.PlaneGeometry(W,W,n-1,n-1),cv=document.createElement('canvas');cv.width=cv.height=1024;const x=cv.getContext('2d');x.fillStyle='#fff6e6';x.fillRect(0,0,1024,1024);const pal=['#ff7d6b','#38c6c0','#0053E2','#ffb3d1'];const m=8,q=1024/m;for(let j=0;j<m;j++)for(let i=0;i<m;i++){if((i+j)%2){x.fillStyle=pal[(i+j*3>>1)%4];x.fillRect(i*q,j*q,q,q);x.fillStyle='#fff6e6'}else x.fillStyle=pal[(i*3+j)%4];x.beginPath();for(let a=0;a<10;a++){const r=a%2?q*.12:q*.27,t=a*Math.PI/5-Math.PI/2;x.lineTo((i+.5)*q+Math.cos(t)*r,(j+.5)*q+Math.sin(t)*r)}x.fill()}
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const me=new T.Mesh(g,new T.MeshPhysicalMaterial({map:t,side:T.DoubleSide,roughness:.9,sheen:.4,emissiveMap:t,emissive:'#ffb060',emissiveIntensity:0}));me.castShadow=me.receiveShadow=true;me.frustumCulled=false;
  me.userData.play=s=>{const f=Math.min(F.length-1.001,Math.max(0,s*60)),i=Math.floor(f),u=f-i,A=F[i],B=F[i+1],p=g.attributes.position.array;for(let k=0;k<p.length;k++)p[k]=A[k]+(B[k]-A[k])*u;g.attributes.position.needsUpdate=true;g.computeVertexNormals()};return me}
// 5: pencil, tip at the origin, body up +y
export function pencil(c){const g=new T.Group(),L=2.6;add(g,new T.CylinderGeometry(.17,.17,L,6),mat(YEL,{flatShading:true,roughness:.3}),0,.5+L/2,0);add(g,new T.CylinderGeometry(.17,.055,.36,30),mat('#eac79a',{roughness:.8,clearcoat:0}),0,.32,0);add(g,new T.ConeGeometry(.055,.15,24),mat(c),0,.073,0,Math.PI);add(g,cyl(.178,.26),mat('#c3cad3',{metalness:.15,roughness:.4}),0,.5+L+.1,0);add(g,cap(.155,.12),mat('#ff8fa3',{roughness:.8,clearcoat:0}),0,.5+L+.3,0);return g}
// 6: cake
export function cake(pos,topY){const g=new T.Group(),w=mat('#fffaf0',{roughness:.55}),ic=mat('#7cc7f5',{roughness:.3,clearcoat:.8}),r=rng(4);
  add(g,lathe([[0,0],[1.1,0],[1.05,.08],[.25,.2],[.22,.55],[.6,.68],[2.5,.72],[2.56,.8],[2.5,.86],[0,.84]]),mat('#fff'));
  const tier=(R,y,h,m)=>add(g,lathe([[0,y],[R-.06,y],[R,y+.06],[R,y+h-.16],[R-.05,y+h-.05],[R-.16,y+h],[0,y+h]]),m);tier(2.05,.86,1.25,w);tier(1.4,2.11,topY-2.11,w);
  const drip=(R,y,n)=>{add(g,lathe([[0,y+.05],[R-.1,y+.05],[R+.02,y+.01],[R+.06,y-.07],[R+.03,y-.16],[R-.05,y-.18]]),ic);for(let i=0;i<n;i++){const q=i*Math.PI*2/n,l=.12+r()*.42;add(g,cap(.1,l),ic,Math.cos(q)*(R+.0),y-.12-l/2,Math.sin(q)*(R+.0))}};drip(2.05,2.11,26);drip(1.4,topY,18);
  const N=230,sp=new T.InstancedMesh(cap(.026,.09),mat('#fff'),N),o=new T.Object3D(),pal=['#ff5a4d',YEL,BLU,'#7fe0b2','#ff8fc0'];for(let i=0;i<N;i++){const lo=i<140,q=r()*6.283,R=lo?2.06:1.41,y=lo?.98+r()*.55:2.25+r()*.4;o.position.set(Math.cos(q)*R,y,Math.sin(q)*R);o.rotation.set(0,-q+Math.PI/2,r()*6);o.updateMatrix();sp.setMatrixAt(i,o.matrix);sp.setColorAt(i,new T.Color(pal[i%5]))}g.add(sp);
  const cs=['#ff5a4d','#0053E2','#38b27c','#ff8fc0','#8a63e6','#ff8a3c'];pos.forEach(([x,z],i)=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const k=cv.getContext('2d');k.fillStyle='#fff';k.fillRect(0,0,128,128);k.strokeStyle=cs[i];k.lineWidth=20;for(let a=-3;a<6;a++){k.beginPath();k.moveTo(-10,a*42.67+3.3);k.lineTo(138,a*42.67+42.67-3.3+3.3);k.stroke()}const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,2);add(g,cyl(.085,.7),mat('#fff',{map:t}),x,topY+.35,z);add(g,cyl(.014,.12),mat('#2a1a14'),x,topY+.74,z)});return g}
export function balloon(c){const g=new T.Group();add(g,new T.LatheGeometry(new T.SplineCurve([[0.001,-1],[.12,-.95],[.36,-.7],[.66,-.2],[.78,.25],[.67,.7],[.38,.97],[0.001,1.06]].map(p=>new T.Vector2(...p))).getPoints(60).map(p=>new T.Vector2(Math.max(p.x,0),p.y)),64),mat(c,{roughness:.12,clearcoat:1}));add(g,new T.ConeGeometry(.11,.16,20),mat(c),0,-1.05,0);add(g,tube([[0,-1.1,0],[.1,-2,0],[-.08,-3,0],[.05,-4.4,0],[-.04,-5.4,0]],.012),mat('#fff'));return g}
