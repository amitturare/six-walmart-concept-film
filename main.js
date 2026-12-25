import * as T from 'three';import {clamp,lerp,out,out5,inn,io,sine,lin,pr,win,kf,rng} from './util.js';import * as P from './props.js';import * as K from './store.js';import {person} from './people.js';
const Q=new URLSearchParams(location.search),SMP=+(Q.get('s')||8),FPS=+(Q.get('fps')||60),$=i=>document.getElementById(i),W=1920,H=1080,PI=Math.PI;
await Promise.all(['800 80px','700 40px'].map(s=>document.fonts.load(s+' Figtree')));
const R=new T.WebGLRenderer({canvas:$('gl'),antialias:false,preserveDrawingBuffer:true});R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const S=new T.Scene(),cam=new T.PerspectiveCamera(28,W/H,.5,200);S.add(cam);
{const e=new T.Scene();e.add(new T.Mesh(new T.SphereGeometry(50,32,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=normalize(p).y;gl_FragColor=vec4(mix(vec3(.55,.55,.6),vec3(1.,.98,.95),smoothstep(-.6,.7,h))*.8,1.);}'})));
 const bx=(w,h,x,y,z,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(i,i*.98,i*.95),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};bx(16,10,-16,22,16,7);bx(7,22,28,6,10,3.5);bx(24,5,0,14,-26,3);S.environment=new T.PMREMGenerator(R).fromScene(e,.02).texture}
const sun=new T.DirectionalLight('#fff4e4',2.4);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.bias=-.0004;sun.shadow.radius=2;S.add(sun,sun.target);
const fill=new T.DirectionalLight('#ffffff',0);fill.position.set(3,7,20);S.add(fill);
const warm=new T.PointLight('#ffb35a',0,30,1.6);S.add(warm);
// paper world: one flat colour, only shadows show the floor
const bgC=document.createElement('canvas');bgC.width=W;bgC.height=H;const bx=bgC.getContext('2d'),bgT=new T.CanvasTexture(bgC);bgT.colorSpace=T.SRGBColorSpace;bgT.generateMipmaps=false;bgT.minFilter=T.LinearFilter;
const bgM=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{t:{value:bgT}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,.9999,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}',depthTest:false,depthWrite:false}));bgM.frustumCulled=false;bgM.renderOrder=-10;S.add(bgM);
const shM=new T.ShadowMaterial({color:'#050a30',opacity:.3}),floor=new T.Mesh(new T.PlaneGeometry(200,200),shM);floor.rotation.x=-PI/2;floor.receiveShadow=true;floor.renderOrder=-5;S.add(floor);
const hideM=new T.Mesh(floor.geometry,new T.MeshBasicMaterial({colorWrite:false}));hideM.rotation.x=-PI/2;hideM.position.y=-.02;hideM.renderOrder=-8;S.add(hideM);
/* accumulation: motion blur, soft shadows, antialiasing */
const rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4}),acc=new T.WebGLRenderTarget(W,H,{type:T.FloatType}),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),qv='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk=(f,o)=>{const s=new T.Scene();s.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:qv,fragmentShader:f,depthTest:false,depthWrite:false,...o})));return s};
const aS=mk('uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(6.)),1.)*k;}',{uniforms:{t:{value:rt.texture},k:{value:1/SMP}},blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation});
const oS=mk(`uniform sampler2D t;varying vec2 u;vec3 tm(vec3 c){float p=max(c.r,max(c.g,c.b));if(p<.8)return c;float d=.2;float n=1.-d*d/(p+d-.8);c*=n/p;float g=1.-1./(.12*(p-n)+1.);return mix(c,vec3(n),g);}
 void main(){vec3 c=tm(texture2D(t,u).rgb);gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)),1.);}`,{uniforms:{t:{value:acc.texture}},blending:T.NoBlending});

/* ---- time: six beats to a bar, 1.6 s a bar ---- */
const TT=[3.2,9.6,16,22.4,28.8,35.2],BLOW=40.8,EMB=43.2,EST=.5333,SNAP=48,END=54.4;
const back=x=>{const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*(x-1)**2};
const pop=(t,a,b,d=.5)=>t<a?0:back(clamp((t-a)/d))*(1-pr(t,b,b+.35,inn));
const show=(o,k)=>{o.visible=k>.002;if(o.visible)o.scale.setScalar(k)};
/* ---- cast ---- */
const G=n=>{const g=new T.Group();S.add(g);return g},put=(o,g=S)=>{g.add(o);return o};
const rayG=P.rayGeo(),SP=[...Array(6)].map(()=>{const m=new T.Mesh(rayG,P.mat(P.YEL,{roughness:.22,clearcoat:1,emissive:P.YEL,emissiveIntensity:.08}));m.castShadow=m.receiveShadow=true;S.add(m);return m});
const haloT=K.canvasTex(256,256,x=>{const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.42)');g.addColorStop(.5,'rgba(255,255,255,.09)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256)});
const halo=c=>{const s=new T.Sprite(new T.SpriteMaterial({map:haloT,color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0}));S.add(s);return s},HA=SP.map(()=>halo('#ffb547')),lampH=halo('#ffa640');
const bed=put(P.bedroom());const clock=G();{const m=new T.Mesh(new T.BoxGeometry(1.15,.52,.4),P.mat('#1a2140'));m.castShadow=true;clock.add(m);const f=new T.Mesh(new T.PlaneGeometry(1.02,.4),new T.MeshBasicMaterial({map:K.canvasTex(512,200,x=>{x.fillStyle='#070b1c';x.fillRect(0,0,512,200);x.fillStyle='#ff6a4d';x.font='700 170px Figtree';x.textAlign='center';x.textBaseline='middle';x.fillText('3:07',256,108)})}));f.position.z=.205;clock.add(f)}
const shelf=put(K.aisle()),sign2=put(K.sign('2','Aisle')),sign3=put(K.sign('3','Aisle')),plinth=put(K.plinth());
const boots=[0,1].map(()=>put(P.boot())),umb=put(P.umbrella()),frog=put(P.frog());
const pud=G();{const s=new T.Shape();for(let i=0;i<=60;i++){const q=i/60*2*PI,r=1+.09*Math.sin(3*q+1)+.06*Math.sin(5*q);s[i?'lineTo':'moveTo'](Math.cos(q)*r*3.3,Math.sin(q)*r*1.75)}const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.02,bevelSize:.05,bevelThickness:.03,bevelSegments:4}),new T.MeshPhysicalMaterial({color:'#2f8fea',roughness:.04,clearcoat:1,envMapIntensity:1.5}));m.rotation.x=-PI/2;m.receiveShadow=true;pud.add(m)}
const rings=[...Array(4)].map(()=>{const m=new T.Mesh(new T.TorusGeometry(1,.02,8,80),new T.MeshBasicMaterial({color:'#d5efff',transparent:true}));m.rotation.x=-PI/2;S.add(m);return m});
const O=new T.Object3D(),inst=(g,m,n)=>{const i=new T.InstancedMesh(g,m,n);i.frustumCulled=false;i.castShadow=true;S.add(i);return i},setI=(I,i,x,y,z,s,rx=0,ry=0,rz=0)=>{O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.setScalar(Math.max(s,1e-5));O.updateMatrix();I.setMatrixAt(i,O.matrix)};
const NR=150,rain=inst(new T.CapsuleGeometry(.018,.36,4,8),new T.MeshBasicMaterial({color:'#cdeaff'}),NR),ND=130,drops=inst(new T.SphereGeometry(.1,14,10),new T.MeshPhysicalMaterial({color:'#8fd0ff',roughness:.03,clearcoat:1}),ND);rain.castShadow=false;
const cart=put(K.cart()),goods=K.goods().map(o=>put(o)),trike=put(P.trike());
const chk=put(K.checkout()),bag=put(K.bag()),items=K.goods().map(o=>put(o));
const FC=[3.1,-.6],PO=[[-1.75,-1.55],[1.75,-1.55],[1.75,1.55],[-1.75,1.55]],FH=3.3,cloth=put(P.blanket(PO,FH)),ted=put(P.teddy()),pil=['#ff7d6b','#38c6c0','#ffb3d1'].map(c=>put(P.pillow(c)));
const NB=26,bulbs=inst(new T.SphereGeometry(.085,16,12),new T.MeshStandardMaterial({color:'#fff1c9',emissive:'#ffc45a',emissiveIntensity:0}),NB);bulbs.castShadow=false;const wire=(()=>{const f=u=>{const k=u*4%1,s=Math.floor(u*4)%4,a=PO[s],b=PO[(s+1)%4];return new T.Vector3(FC[0]+lerp(a[0],b[0],k)*1.1,FH+.02-(s===2?.42:.45)*Math.sin(k*PI),FC[1]+lerp(a[1],b[1],k)*(s===2?1.42:1.1))};const c=new T.CatmullRomCurve3([...Array(48)].map((_,i)=>f(i/48)),true),m=new T.Mesh(new T.TubeGeometry(c,200,.014,6,true),P.mat('#1b2036'));S.add(m);m.userData.f=f;return m})();
const drone=put(K.drone()),parcel=put(K.parcel()),house=put(K.house()),town=put(K.town()),clouds=[...Array(7)].map(()=>put(K.cloud())),rope=put(new T.Mesh(new T.CylinderGeometry(.02,.02,1,8),P.mat('#23283a')));
const DC=['#0053E2','#ff9f1a','#e8433f','#25a35a','#8a4fe0'],pens=DC.map(c=>put(P.pencil(c)));
// the drawing: strokes in paper units (x right, y down, 0..10 by 0..7)
const arc=(x,y,r,a,b,n=26,ry=r)=>[...Array(n+1)].map((_,i)=>{const q=lerp(a,b,i/n);return[x+Math.cos(q)*r,y+Math.sin(q)*ry]});
const DR=[ [[[2,6],[2.02,3.9],[4.9,3.86],[4.95,6],[2,6.03]],[[3.1,6],[3.12,4.85],[3.85,4.82],[3.86,6]],[[4.15,4.4],[4.7,4.4],[4.7,4.95],[4.15,4.95],[4.15,4.4]]],
 [arc(8.3,1.5,.55,0,6.5),...[0,1,2,3,4,5].map(i=>{const q=i*PI/3+.52;return[[8.3+Math.cos(q)*.8,1.5+Math.sin(q)*.8],[8.3+Math.cos(q)*1.25,1.5+Math.sin(q)*1.25]]})],
 [[[1.6,3.95],[3.45,2.2],[5.3,3.9],[1.6,3.98]],[[4.3,2.9],[4.32,2.2],[4.7,2.2],[4.7,3.3]],[...Array(33)].map((_,i)=>{const q=i/32*2*PI;return[6.95+.03*16*Math.sin(q)**3,2.8-.03*(13*Math.cos(q)-5*Math.cos(2*q)-2*Math.cos(3*q)-Math.cos(4*q))]})],
 [[...Array(37)].map((_,i)=>[.4+i*.255,6.12+(i%2?-.24:.03)])],
 [arc(6.6,4.25,.33,0,6.4),[[6.6,4.6],[6.62,5.4],[6.35,6]],[[6.62,5.4],[6.9,6]],[[6.15,4.95],[6.6,4.85],[7.45,4.95]],arc(7.85,4.55,.28,0,6.4),[[7.85,4.85],[7.86,5.5],[7.65,6]],[[7.86,5.5],[8.1,6]],[[7.45,4.95],[7.86,5.05],[8.3,4.7]]]];
const smooth=s=>{const L=[];let tot=0;s.forEach((st,k)=>{if(k){const a=s[k-1].at(-1),b=st[0],d=Math.hypot(b[0]-a[0],b[1]-a[1])*.45;L.push([a,b,d,0]);tot+=d}for(let i=1;i<st.length;i++){const d=Math.hypot(st[i][0]-st[i-1][0],st[i][1]-st[i-1][1]);L.push([st[i-1],st[i],d,1]);tot+=d}});return{L,tot}},DP=DR.map(smooth);
const at=(d,u)=>{let r=u*d.tot;for(const [a,b,l,p] of d.L){if(r<=l){const k=l?r/l:0;return[lerp(a[0],b[0],k),lerp(a[1],b[1],k),p?0:Math.sin(k*PI)*.35]}r-=l}const e=d.L.at(-1)[1];return[e[0],e[1],0]};
const pc=document.createElement('canvas');pc.width=1600;pc.height=1120;const px=pc.getContext('2d'),pT=new T.CanvasTexture(pc);pT.colorSpace=T.SRGBColorSpace;pT.anisotropy=8;const PWd=8.6,PC=[3.4,.2],paper=put(new T.Mesh(new T.BoxGeometry(PWd,.03,PWd*.7),[0,1,2,3,4,5].map(i=>new T.MeshStandardMaterial(i===2?{map:pT,roughness:.95}:{color:'#fffdf6'}))));paper.receiveShadow=paper.castShadow=true;
const p2w=(x,y)=>[PC[0]+(x/10-.5)*PWd,PC[1]+(y/7-.5)*PWd*.7];
const CP=[[-1.08,.12],[-.66,.72],[-.24,-.3],[.24,.88],[.66,-.2],[1.08,.3]],TOP=2.95,CX=2.9,cake=put(P.cake(CP,TOP)),ball=[['#ff5a4d',-1.6,5.9,-4.2],['#0053E2',1.75,6.1,-4.2],['#ffd84d',5.0,5.3,-4],['#38c6c0',-4.6,5.2,-4.4]].map(([c,x,y,z])=>{const b=put(P.balloon(c));b.userData.p=[x,y,z];return b});
const gifts=[['#0053E2','#FFC220',4.75,1.15,-.9],['#ffffff','#ff5a4d',3.6,1,.1],['#7a5cf0','#7fe0b2',3.0,.75,2.0]].map(([a,b,x,s,z])=>{const g=G();g.userData={x,z,s};const m=(w,h,d,c,y=0)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),P.mat(c));q.position.y=y;q.castShadow=q.receiveShadow=true;g.add(q)};m(1.3,1.1,1.3,a,.55);m(1.4,.25,1.4,a,1.1);m(.26,1.26,1.42,b,.62);m(1.42,1.26,.26,b,.62);for(const k of[-1,1]){const q=new T.Mesh(new T.TorusGeometry(.24,.07,12,30),P.mat(b));q.position.set(k*.22,1.42,0);q.rotation.z=k*.5;q.castShadow=true;g.add(q)}return g});
const NF=170,conf=inst(new T.PlaneGeometry(.16,.1),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.5}),NF);{const c=['#FFC220','#0053E2','#ffffff','#38c6c0','#ff5a4d','#8a63e6'];for(let i=0;i<NF;i++)conf.setColorAt(i,new T.Color(c[i%6]))}
const flag=G();{const c=['#0053E2','#FFC220','#ffffff','#38c6c0'],s=new T.Shape();s.moveTo(-.38,0);s.lineTo(.38,0);s.lineTo(0,-.85);for(let i=0;i<19;i++){const x=-9+i,y=7.05-1.1*(1-((i%9.5-4.75)/4.75)**2)*.9,m=new T.Mesh(new T.ShapeGeometry(s),new T.MeshStandardMaterial({color:c[i%4],side:T.DoubleSide,roughness:.8}));m.position.set(x*1.05+1,y,-4.5);m.castShadow=false;flag.add(m)}const cd=new T.CatmullRomCurve3(flag.children.map(m=>m.position.clone())),cm=new T.Mesh(new T.TubeGeometry(cd,160,.022,6),P.mat('#f3efe6'));cm.castShadow=false;flag.add(cm)}
const smoke=[...Array(72)].map(()=>{const s=new T.Sprite(new T.SpriteMaterial({map:haloT,color:'#8fa0d8',transparent:true,depthWrite:false,opacity:0}));S.add(s);return s});
// receipt
const RW=5.0,RH=8.6,rcv=K.canvasTex(1000,1720,(x)=>{x.fillStyle='#fffef9';x.fillRect(0,0,1000,1720);x.fillStyle='#14204a';x.textBaseline='alphabetic';x.font='800 74px Figtree';x.fillText('Growing up',110,150);x.fillRect(110,196,780,5);
  [['night light','1'],['rain boots','2'],['fast wheels','3'],['fort poles','4'],['new pencils','5'],['candles','6']].forEach(([a,n],i)=>{const y=330+i*150;x.font='800 76px Figtree';x.textAlign='left';x.fillText(n,250,y);x.font='700 68px Figtree';x.fillText(a,350,y);x.textAlign='right';x.font='700 44px Figtree';x.fillStyle='#5b6690';x.fillText('age '+(i+1),890,y);x.fillStyle='#14204a'});x.textAlign='left';x.fillRect(110,1170,780,5);x.font='800 92px Figtree';x.fillText('Total',110,1310);x.textAlign='right';x.fillText('six years',890,1310);const r=rng(3);let k=110;while(k<880){const w=3+r()*9;x.fillRect(k,1420,w,130);k+=w+4+r()*8}});
const rec=put(new T.Mesh(new T.PlaneGeometry(RW,RH,1,80),new T.MeshStandardMaterial({map:rcv,side:T.DoubleSide,roughness:.9,emissive:'#fff',emissiveMap:rcv,emissiveIntensity:.5})));rec.castShadow=true;
const recY=i=>RH/2-(300+i*150)/1720*RH;

/* ---- the family ---- */
const girl={skin:'#a9683f',hair:'#241512'},kid2=put(person({...girl,top:'#e8433f',legs:'#e8433f'})),kid3=put(person({...girl,top:'#ffffff',legs:'#38c6c0'})),kid4=put(person({...girl,top:'#ff8fc0',legs:'#5b6fe0'})),kid5=put(person({...girl,top:'#FFC220',legs:'#26324f'})),kid6=put(person({...girl,top:'#38c6c0',legs:'#26324f',hat:true})),
 mum=put(person({skin:'#a9683f',hair:'#241512',top:'#ff7d6b',legs:'#26324f',style:'bob',adult:true})),mum6=put(person({skin:'#a9683f',hair:'#241512',top:'#8a63e6',style:'bob',adult:true})),dad=put(person({skin:'#7d4a2c',hair:'#1a100e',top:'#ffb84d',style:'short',adult:true})),cash=put(person({skin:'#e3ad86',hair:'#8a4a22',top:'#f3f5fa',vest:'#0053E2',style:'bun',adult:true}));
const baby=G();{const h=person({...girl,style:'none'});h.userData.pose({shut:true});const w=new T.Mesh(new T.CapsuleGeometry(.36,.75,12,28),P.mat('#ffe6a8',{roughness:.95,clearcoat:0}));w.rotation.z=PI/2;w.castShadow=true;baby.add(w);const hd=h.children[0].children.find(c=>c.type==='Group');hd.position.set(-.95,.1,0);hd.rotation.set(-.25,-.35,.9);baby.add(hd);baby.userData={w,hd}}
const chkX=t=>19*(1-pr(t,TT[3]-.3,TT[3]+.12,out))-33*pr(t,TT[3]+2.62,TT[3]+3.02,inn);
function family(t){const s=TT.map(x=>t-x),P2=o=>o.userData.pose;
  {const k=pop(t,TT[0]-.25,TT[1]-1.05,.6);show(baby,k*.92);baby.position.set(3.6,1.22,-1.75);baby.userData.w.scale.setScalar(1+.035*Math.sin(t*2.6))}
  // 2: into the boots, march, jump
  {const a=s[1],k=pop(t,TT[1]+3.0,TT[2]-1.05,.35);show(kid2,k*1.3);if(kid2.visible){const y=(bootY[0]+bootY[1])/2,mn=Math.min(...bootY),ju=win(a,4.25,4.5,4.7,4.85,out,inn),sq=a>4.8?.12*Math.exp(-(a-4.8)*7)*Math.cos((a-4.8)*20):0,st=Math.sin((a-3.2)*PI/.5333);kid2.position.set(3.18,mn,.7);kid2.rotation.y=-.62;const f=i=>[(i?1:-1)*.25,(bootY[i]-mn)/1.3+.5,0];P2(kid2)({ll:0,hip:1.13+(y-mn)*.3-sq-(a>4.05&&a<4.25?.12*pr(a,4.05,4.25,sine):0),roll:(1-ju)*.06*st,h:[-.12*ju,0,.05*st],hl:[-.62-.1*ju,lerp(1.25+.2*st,2.35,ju),.12],hr:[.62+.1*ju,lerp(1.25-.2*st,2.35,ju),.12],fl:f(0),fr:f(1),feet:false})}}
  // 3: mum pushes, the girl rides in the cart; then the tricycle
  {const b=s[2],k=t>TT[2]-.45&&b<2.9?1:0,run=t*9*win(b,.0,.4,2.3,2.8);show(mum,k*1.92);const cx=cart.position.x;mum.position.set(cx-2.72,0,.4);mum.rotation.y=PI/2;const l=Math.sin(b*8.5),c=Math.cos(b*8.5);P2(mum)({lean:.1*win(b,0,.5,1.8,2.3,sine,sine),hip:.99+.02*Math.abs(l),h:[-.02,-.8,0],hl:[-.28,1.4,.56],hr:[.28,1.4,.56],fl:[-.15,.1+Math.max(0,c)*.22,l*.42],fr:[.15,.1+Math.max(0,-c)*.22,-l*.42]});
   show(kid3,b<3.0?k*1.05:0);if(b<3.0){kid3.position.set(cx+.8,1.05,.4);kid3.rotation.y=PI/2-.55;const w=win(b,.4,.8,1.8,2.2,sine,sine);P2(kid3)({hip:.55,lean:-.08*w,h:[-.06*w,-.35,.07*Math.sin(b*6)],hl:[-.55-.5*w,lerp(.9,1.75,w)+.1*Math.sin(b*11),.2],hr:[.55+.5*w,lerp(.9,1.75,w)+.1*Math.cos(b*11),.2],fl:[-.17,.42,.08],fr:[.17,.42,.08]})}
   else if(trike.visible){const z=pop(t,TT[2]+3.48,TT[3]-1.0,.3);kid3.visible=z>.01;const q=trike.userData.ped.rotation.z,o=new T.Vector3(-.5,.62,0).applyMatrix4(trike.matrix);kid3.position.copy(o);kid3.quaternion.copy(trike.quaternion);kid3.rotateY(PI/2);kid3.scale.setScalar(1.12*Math.max(z,.001));const wh=pr(b,5.6,5.8)*(1-pr(b,5.8,6));P2(kid3)({hip:1.02,lean:.14,h:[-.12,.72+.12*Math.sin(b*2.4),0],hl:[-.72,1.84,1.02],hr:[.72,1.84,1.02],fl:[-.36,.3+.17*Math.cos(q),1.7-.17*Math.sin(q)],fr:[.36,.3-.17*Math.cos(q),1.7+.17*Math.sin(q)],kp:[0,1,.2],ep:[0,-.3,-.6]})}}
  // 4: the cashier; then she sits in the fort with the bear
  {const c=s[3];show(cash,chk.visible?2.0:0);cash.position.set(-.75+chkX(t),0,-1.75);const sw=Math.sin(c*5.9);P2(cash)({h:[.22,.2+.25*sw,0],roll:.03*sw,hl:[-.4,1.0,.52],hr:[.36+.14*sw,1.04+.05*Math.cos(c*11.8),.56]});
   const k=pop(t,TT[3]+3.46,TT[4]-1.05,.4);show(kid4,k*1.14);kid4.position.set(FC[0]+.55,.12,FC[1]+1.35);kid4.rotation.y=-.12;const wv=pr(c,4.4,4.65)*(1-pr(c,5.05,5.3)),q=Math.sin(c*13);P2(kid4)({hip:.2,lean:.02,h:[0,-.1,.09*Math.sin(c*3.9)],hl:[-.4,.42,.3],hr:[lerp(.4,.72+.12*q,wv),lerp(.42,1.55,wv),.3],fl:[-.26,.12,.85],fr:[.26,.12,.85],kp:[0,1,0]})}
  // 5: at the paper, watching it fill up
  {const d=s[4],k=pop(t,TT[4]+3.36,TT[5]-1.05,.4);show(kid5,k*1.3);kid5.position.set(PC[0]-.3,0,PC[1]-3.95);kid5.rotation.y=.0;P2(kid5)({hip:.22,lean:.3,h:[-.05+.08*Math.sin(d*3),.35*Math.sin(d*2.2),.08*Math.sin(d*4)],hl:[-.62,.1,.72],hr:[.62,.1,.72],fl:[-.5,.12,.1],fr:[.5,.12,.1],kp:[0,1,.4],feet:false})}
  // 6: everyone round the cake
  {const e=s[5],x=EMB-1.0,al=t<x,k=al?pop(t,TT[5]+1.4,99,.45):0,br=pr(t,BLOW-1.0,BLOW-.5,sine)*(1-pr(t,BLOW-.45,BLOW-.25,out)),bl=win(t,BLOW-.48,BLOW-.3,BLOW+.1,BLOW+.4),cl=pr(e,1.7,1.9)*(1-pr(e,2.7,3.0)),cp=Math.abs(Math.sin(e*PI/.5333));
   show(kid6,k*1.75);kid6.position.set(CX,1.2,-1.9);P2(kid6)({hip:.95,lean:.05-.12*br+.3*bl,h:[.1-.12*br+.05*bl,.1*Math.sin(e*2)*(1-br),.05*Math.sin(e*3.1)*(1-bl)],blow:bl,shut:e>3.2&&t<BLOW-1.05,hl:[-.4,1.2,.35],hr:[.4,1.2,.35]});
   show(mum6,al?2.1*pop(t,TT[5]+1.25,99,.45):0);mum6.position.set(CX-3.25,.1,-2.3);mum6.rotation.y=.42;P2(mum6)({h:[.05,.15,.06*Math.sin(e*3)],hl:[-lerp(.3,.11+.2*cp,cl),lerp(1.2,1.62,cl),.45],hr:[lerp(.3,.11+.2*cp,cl),lerp(1.2,1.62,cl),.45],ep:[0,-.4-1.4*cl,-1+.6*cl]});
   show(dad,al?2.2*pop(t,TT[5]+1.33,99,.45):0);dad.position.set(CX+3.3,.1,-2.4);dad.rotation.y=-.42;P2(dad)({h:[.05,-.15,.06*Math.cos(e*2.7)],hl:[-lerp(.3,.11+.2*cp,cl),lerp(1.2,1.6,cl),.45],hr:[lerp(.3,.11+.2*cp,cl),lerp(1.2,1.6,cl),.45],ep:[0,-.4-1.4*cl,-1+.6*cl]})}}

/* ---- the six rays: where each one is, when ---- */
// station: t = moment it lands, p = place (or function of t), s = size, h = jump height. Each jump takes .5 s
const RS=.82,ry=1.0725*RS,PL=1.01,BOOT=[[2.35,.1],[4.15,.1]],TK=[3.1,.5],stn=[...Array(6)].map(()=>[]),SHOW=[...Array(6)].map(()=>[]);
const add=(j,t,p,h=2.6,s=RS,d=.5)=>stn[j].push({t,p,h,s,d});
const bedP=[.12,1.34+ry,.3],trkW=(()=>{const c=Math.cos(PI-.0),k=1.12;return[[1.2,.86,0],[-1.05,.6,.82],[-1.05,.6,-.82]].map(([x,y,z])=>[TK[0]-x*k,y*k,TK[1]-z*k])})();
const cartX=t=>2.75+kf(t-TT[2],[[0,0],[1.4,.5],[2.7,.2]]);
const beltX=(j,t)=>7.4+j*1.05-(t-TT[3])*3.35-2.6;
const BT=[[2.92,.5],[3.44,.9]],bootY=[0,0];
const PN=[0,1,2,3,4].map(i=>[1.0+i*1.25,2.2]);
const ringP=(j,r=1.6,y=5)=>{const q=j*PI/3;return[CX+Math.cos(q)*r,y,Math.sin(q)*r]};
add(0,.55,[2.4,ry,0],0,RS,.55);add(0,1.6,[1.6,ry,0],1.1);add(0,2.4,[2.4,ry,0],1.5);
for(let j=0;j<6;j++){const come=(k)=>j<k;// already here
  const L=[[TT[0],1,()=>bedP],[TT[1],2,i=>[BOOT[i][0],PL+ry,BOOT[i][1]]],[TT[2],3,i=>t=>[cartX(t)-.68+i*.4,1.2+ry*.72,(i%2)*.3-.15]],[TT[3],4,i=>t=>[beltX(i,t),1.56+ry,0]],[TT[4],5,i=>t=>[2.9+(i-2)*.2,(t>TT[4]+1.5?.47:0)+.68,(i%2)*.3-.15]],[TT[5],6,i=>[CX+(i-2.5)*.98,4.9+.5*Math.cos((i-2.5)*.55),0]]];
  L.forEach(([t,n,f])=>{if(j<n){if(j===n-1&&j>0)stn[j].push({t:t-1,p:[f(j) instanceof Function?f(j)(t)[0]:f(j)[0],13,0],h:0,s:RS,d:.5});add(j,t+(n>1&&j<n-1?-.0+j*.03:0),f(j),j===n-1&&j>0?0:2.8)}
    if(n===3&&j<3)add(j,t+2.9+j*.03,trkW[j],5.2,.8);if(n===4&&j<4)add(j,t+3.22+j*.03,[FC[0]+PO[j][0],FH/2,FC[1]+PO[j][1]],1.8,RS);if(n===5&&j<5)add(j,t+3.28+j*.04,[PN[j][0],1.2,PN[j][1]],3,.8,.52);
    if(n===6)add(j,t+1.0+j*.06,[CX+CP[j][0],TOP+1.0,CP[j][1]],.5,.2,.5)})}
// where an item hands its place back to a ray, before the next jump
const OFF=[[],[[.2,6.05]],[[3.4,5.95]],[],[[3.65,5.85]],[]];
stn.forEach((s,j)=>{// return stations after boots, trike and pencils
  if(j<2)s.push({t:TT[2]-.72,p:[BT[j][0],ry,BT[j][1]],h:0,s:RS,d:0,cut:1});if(j<3)s.push({t:TT[3]-.72,p:trkW[j],h:0,s:.7,d:0,cut:1});if(j<5)s.push({t:TT[5]-.72,p:[PN[j][0],1.2,PN[j][1]],h:0,s:.8,d:0,cut:1});s.sort((a,b)=>a.t-b.t)});
const V=new T.Vector3(),QX=new T.Quaternion(),pv=(p,t)=>typeof p==='function'?p(t):p;
const FLU=(t,j)=>1+.09*Math.sin(t*23+j*2.1)+.06*Math.sin(t*37+j*4);
const LK={k:1000/252.998,cx:460+226.5*1000/252.998,cy:422+29.95*1000/252.998};
function rays(t){SP.forEach((m,j)=>{const g=HA[j];g.material.opacity=0;m.rotation.set(0,0,0);m.castShadow=true;
  let em=.08,vis=true;
  if(t<BLOW+.7){const s=stn[j];if(t<s[0].t-s[0].d){m.visible=false;return}
    let i=0;while(i<s.length-1&&t>=s[i+1].t-s[i+1].d)i++;const b=s[i],u=b.d?clamp((t-(b.t-b.d))/b.d):1,a=i?s[i-1]:{p:[2.4,j?9.5:7.4,0],s:RS};
    const B=pv(b.p,t),A=u<1?pv(a.p,Math.min(t,b.t)):B,fall=b.h===0&&b.d;const e=fall?u*u:sine(u)*.5+u*.5;
    m.position.set(lerp(A[0],B[0],e),lerp(A[1],B[1],fall?u*u:u)+b.h*4*u*(1-u),lerp(A[2],B[2],e));let sc=lerp(a.s,b.s,u);
    const s0=t-b.t,q=u<1?1+.22*Math.sin(u*PI):1-.34*Math.exp(-s0*9)*Math.cos(s0*24)*(b.cut?0:1);m.rotation.z=b.h>0&&u<1&&b.s>.3?-2*PI*sine(u)*Math.sign(B[0]-A[0]||1):0;
    let sx=sc/Math.sqrt(q),sy=sc*q,yy=-(1-q)*1.07*sc;m.position.y+=u<1?0:yy;
    // hidden while it is a boot, a wheel or a pencil
    const hide=(x,y)=>{const k=(1-pr(t,x,x+.16,inn))+pr(t,y,y+.16,out);sx*=clamp(k);sy*=clamp(k)};
    if(j<2&&t>TT[1]&&t<TT[2]-.3)hide(TT[1]+.1,TT[2]-.68);if(j<3&&t>TT[2]+2.9&&t<TT[3]-.3)hide(TT[2]+3.1+j*.04,TT[3]-.68);if(j<5&&t>TT[4]+3.2&&t<TT[5]-.3)hide(TT[4]+3.38+j*.04,TT[5]-.68);
    if(j<5&&t>TT[4]-.1&&t<TT[4]+3.2){const k=t<TT[4]+1?1-.6*pr(t,b.t,b.t+.1):.4+.6*pr(t,TT[4]+2.74+j*.04,TT[4]+2.98+j*.04);sx*=k;sy*=k}
    if(j<5&&t>TT[4]+.2&&t<TT[4]+2.74){m.visible=false;return}
    if(j<4&&t>TT[3]+3.1&&t<TT[4]){const k=pr(t,TT[3]+3.15,TT[3]+3.45,back)*(1-pr(t,TT[4]-.85,TT[4]-.55,io));sx=lerp(sx,.3,k);sy=lerp(sy,FH/2.145,k);if(k>.5&&u>=1){m.position.y=lerp(m.position.y,FH/2,1);m.rotation.set(0,0,0)}}
    if(t<4.9&&j===0&&t>TT[0]){}
    if(j===0&&t<TT[1]){em=.3+.35*pr(t,TT[0]+1.6,TT[0]+1.75)*(1-pr(t,TT[1]-1.15,TT[1]-.95))}
    if(t>TT[5]+.97+j*.06){// a flame
      const f=FLU(t,j),bl=pr(t,BLOW-.18+j*.05,BLOW+.12+j*.05,inn);em=1.8;sy=.27*f*(1-bl);sx=.23*(1-bl)*(2-f);m.rotation.z=-.05*Math.sin(t*9+j);m.rotation.x=1.05*pr(t,BLOW-.45,BLOW-.05,sine);m.position.z+=.22*pr(t,BLOW-.45,BLOW-.05,sine);m.position.y=TOP+.79+sy;m.castShadow=false;g.position.copy(m.position);g.scale.setScalar(2.1*f);g.material.opacity=.4*(1-bl)*pr(t,TT[5]+1.2,TT[5]+2.6)}
    m.scale.set(sx,sy,sx);if(sx<.004)vis=false}
  else{ // embers, receipt marks, the spark
    const a=EMB+j*EST;vis=t>a-.02;const lineP=[RX-RW/2+.2+.55,recC(t)+recY(j)+.05,.05+(y=>.1*Math.sin(y*1.1+t*1.3)+.028*Math.max(0,-y-1)**2)(recY(j)+.05)],k=pr(t,a,a+.45,out),q=j*PI/3+PI/2-PI/3*0,sn=pr(t,SNAP-.55,SNAP,x=>x*x*x*x),sp=(1-pr(t,SNAP-.55,SNAP+.9,out))*3.6;
    const lock=pr(t,SNAP+1.3,SNAP+2.05,io),un=LK.k*10/108.32,big=1.02,s=lerp(big,un,lock),cx=lerp(0,(LK.cx-960)/108.32,lock),cy=3+lerp(0,(540-LK.cy)/108.32,lock),an=q-sp,hit=t>SNAP?1+.16*Math.exp(-(t-SNAP)*7)*Math.cos((t-SNAP)*20):1;
    const lift=pr(t,SNAP-1.1,SNAP-.5,sine),R0=1.9135*s*hit,rx=cx+Math.cos(an)*R0,ry_=cy+Math.sin(an)*R0;
    m.position.set(lerp(lineP[0],rx,sn),lerp(lineP[1],ry_,sn),lerp(lineP[2]+lift*.5,0,sn));const sc=lerp(.19*back(k)*(1+.35*Math.exp(-(t-a)*6)),s,sn);m.scale.setScalar(Math.max(.001,sc));m.rotation.z=lerp(PI/2*0+j*0,an+PI/2,sn);em=lerp(1.3,.42,sn);g.position.copy(m.position);g.scale.setScalar(1.6);g.material.opacity=0}
  m.visible=vis;m.material.emissiveIntensity=em})}
const RX=1.9,recC=t=>3-(recY(0)+recY(5))/2+.1+kf(t,[[EMB-.9,-9.5],[EMB+.1,-2.3,out],[EMB+5*EST,-.5,lin],[EMB+6*EST+.3,.95,io],[SNAP-.6,.95],[SNAP-.1,1.6,inn]])-0;

/* ---- camera ---- */
function camera(t){const s=i=>t-TT[i];let p=[0,4.6,21],l=[0,2.75,0];
  p[0]+=kf(t,[[0,-1],[TT[1]-.4,.8,sine],[TT[1]+2.6,-.8,io],[TT[2]-.3,1.2,sine],[TT[2]+2.8,-1.2,sine],[TT[3]-.3,1.0,sine],[TT[3]+2.7,-1,sine],[TT[4]-.3,.9,sine],[TT[4]+2.8,-.5,sine]]);
  {const k=.95*win(t,TT[3]-.3,TT[3]+.2,TT[3]+2.8,TT[3]+3.4,io,io);p[1]-=k;l[1]-=k}
  const z=(a,b,d,x=0,y=0,e=sine)=>{const k=pr(t,a,b,e)*(1-pr(t,b+.6,b+1.2,io));p[2]-=d*k;l[0]+=x*k;p[0]+=x*k;l[1]+=y*k;p[1]+=y*k};
  z(TT[0]+.5,TT[1]-1.1,2.2,.3,.1);z(TT[1]+3.6,TT[2]-1.1,2,.35,-.4);z(TT[3]+4,TT[4]-1.1,2.4,.4,-.3);
  const o=pr(t,TT[4]+2.76,TT[4]+3.36,io)*(1-pr(t,TT[5]-.95,TT[5]-.15,io));p=p.map((v,i)=>lerp(v,[.45,15.2,14][i],o));l=l.map((v,i)=>lerp(v,[.45,.5,-.1][i],o));
  const c=pr(t,TT[5]+1.4,BLOW,sine)*(1-pr(t,BLOW+.7,EMB-1,io));p[2]-=5.6*c;p[0]+=1.0*c;l[0]+=1.05*c;l[1]+=.95*c;p[1]+=1.3*c;
  const e=pr(t,BLOW+.7,EMB-1,io);p=p.map((v,i)=>lerp(v,[0,3,20][i],e));l=l.map((v,i)=>lerp(v,[0,3,0][i],e));
  // the store shakes a little when things land
  for(const a of[TT[0]+99,TT[1]+4.8,SNAP]){const q=t-a;if(q>0&&q<.6){const k=.09*Math.exp(-q*9);p[1]+=k*Math.sin(q*60);l[1]+=k*Math.sin(q*60)}}
  cam.position.set(...p);cam.lookAt(...l);cam.updateMatrixWorld()}
const rr=rng(77),RN=[...Array(400)].map(()=>[rr(),rr(),rr(),rr()]);
const bal=(t0,t,i,sp=1)=>{const [a,b,c,d]=RN[i],q=a*2*PI,v=(1.4+b*3.4)*sp,u=(5+c*5.5)*sp,s=t-t0;return[Math.cos(q)*v*s,u*s-11*s*s,Math.sin(q)*v*s*.7,s]};
function world(t,j){camera(t);const s=TT.map(x=>t-x);
  // light: bright shop days, a dark bedroom, a fort at dusk, candles
  const lit=kf(t,[[0,.46],[TT[1]-.5,.46],[TT[1],1],[TT[3]+3.4,1],[TT[3]+4.2,.42],[TT[4]-.5,.42],[TT[4]+.2,1],[TT[5]+1.9,1],[TT[5]+3,.2],[BLOW-.1,.2],[BLOW+.25,.13],[BLOW+.75,.13],[BLOW+1.35,.01],[EMB-.6,.01],[EMB+.8,.5],[SNAP-.3,.5],[SNAP+.1,1]]);
  sun.intensity=2.5*lit;fill.intensity=1.15*lit;hideM.visible=floor.visible=t<BLOW+1.5;S.environmentIntensity=.8*lerp(.06,1,lit)*(lit<.05?.15:1);sun.color.set(lit<.45&&t<TT[1]?'#9db4ff':'#fff4e4');
  const f=[2,1,-.5],ex=11;Object.assign(sun.shadow.camera,{left:-ex,right:ex,top:ex,bottom:-ex,near:1,far:120});sun.shadow.camera.updateProjectionMatrix();sun.position.set(f[0]+(-.45+j[0]*.075)*50,f[1]+48,f[2]+(.5+j[1]*.075)*50);sun.target.position.set(...f);sun.target.updateMatrixWorld();sun.shadow.normalBias=.03;
  shM.opacity=t>SNAP-.4?.0:.3;
  // warm light: lamp, fort, candles
  const lp=pr(t,TT[0]+1.6,TT[0]+1.78)*(1-pr(t,TT[1]-1.15,TT[1]-.95)),ft=pr(t,TT[3]+4.3,TT[3]+4.55)*(1-pr(t,TT[4]-1.1,TT[4]-.95)),cl=pr(t,TT[5]+1.2,TT[5]+2.2)*(1-pr(t,BLOW-.15,BLOW+.2));
  warm.intensity=lp*46+ft*34+cl*44*(1+.06*Math.sin(t*21)+.05*Math.sin(t*33));if(t<TT[2])warm.position.set(bedP[0]+.1,bedP[1]+.4,bedP[2]+.9);else if(t<TT[4])warm.position.set(FC[0],1.9,FC[1]+.2);else warm.position.set(CX,TOP+1.7,2.6);
  lampH.position.set(bedP[0],bedP[1],bedP[2]+.6);lampH.scale.setScalar(8+.2*Math.sin(t*2));lampH.material.opacity=lp*.5;
  // 1 bedroom
  {const x=TT[1]-1.05,u=bed.userData;bed.visible=t<TT[1];if(bed.visible){show(u.stool,pop(t,TT[0]-.75,x));u.stool.position.set(bedP[0],0,bedP[2]);show(u.crib,pop(t,TT[0]-.35,x+.05,.6));show(u.mob,pop(t,TT[0]-.1,x+.02,.6));u.mob.userData.spin.rotation.y=t*.7}show(clock,pop(t,TT[0]-.45,x));clock.scale.multiplyScalar(.62);clock.position.set(bedP[0]+.36,1.29,bedP[2]+.74);clock.rotation.y=.12}
  // 2 and 3: the store
  {const a=s[1],b=s[2],i2=t>TT[1]-.3&&a<2.85,i3=b>-.3&&b<2.65,rise=i2?-7.5*(1-pr(t,TT[1]-.28,TT[1]+.3,out))-7.5*pr(a,2.4,2.8,inn):-7.5*(1-pr(t,TT[2]-.28,TT[2]+.3,out))-7.5*pr(b,2.2,2.6,inn);shelf.visible=i2||i3;shelf.position.set(i2?kf(a,[[-.4,7],[2.7,2.2,out]]):14-kf(b,[[-.5,0],[.2,1.2,inn],[1.9,19,lin],[2.4,21.5,out]]),0,-2.7);shelf.position.x-=rise*(i2?(a<1?1:-1):(b<1?1:-1))*6.4;
   sign2.visible=i2;sign2.position.set(-3.6+(kf(a,[[-.4,7],[2.7,2.2,out]])-2.2)*.5,6.15-rise*.8,-1.2);sign2.rotation.x=.05*Math.sin(t*2.4);sign3.visible=i3;sign3.position.set(kf(b,[[-.5,-3.6],[3.4,-3.6]]),6.15-rise*.8,-1.2);sign3.rotation.x=.12*Math.sin(b*4)*Math.exp(-b*.4);
   show(plinth,pop(t,TT[1]-.32,TT[1]+2.42,.3));plinth.position.set(3.25,0,.1);
   // boots: try them on the shelf, hop down, march, jump
   boots.forEach((o,i)=>{const k=pop(t,TT[1]+.18+i*.05,TT[2]-1.0,.4);show(o,k);const e=1.6/6;let y=PL,z=BOOT[i][1],x=BOOT[i][0],r=0;const dn=pr(a,2.42+i*.05,2.98+i*.05,lin);if(a<2.4&&a>.9){const h=((a-.9-i*e)%(2*e)+2*e)%(2*e)/e;y+=h<1?.55*4*h*(1-h)*.6:0;r=h<1?.12*Math.sin(h*PI):0}y=lerp(PL,0,dn*dn)+(dn>0&&dn<1?2.2*4*dn*(1-dn):0)+(dn===0?y-PL:0);z=lerp(z,BT[i][1],dn);x=lerp(x,BT[i][0],dn);const bz=lerp(1.12,.68,dn);bootY[i]=0;
     if(a>3.2&&a<4.25){const h=((a-3.2-i*e)%(2*e)+2*e)%(2*e)/e;y=h<1?.3*4*h*(1-h):0;r=h<1?.12*Math.sin(h*PI):0;}const ju=clamp((a-4.25)/.55);if(ju>0&&ju<1){y=3.0*4*ju*(1-ju);r=-.2*Math.sin(ju*2*PI)}const la=a-4.8,q=la>0?1-.3*Math.exp(-la*8)*Math.cos(la*22):1;o.position.set(x,y,z);o.rotation.set(0,lerp(-.22+(i?.1:0),.95,dn),r);o.scale.set(k/Math.sqrt(q)*bz,k*q*bz,k/Math.sqrt(q)*bz);bootY[i]=y})
   const w0=TT[1]+2.86,w1=TT[2]-1.05;show(pud,pop(t,w0,w1));pud.position.set(3.1,.0,.7);show(umb,pop(t,w0+.12,w1,.6)*1.15);umb.position.set(6.7,1.52,-1.9);umb.rotation.set(0,-.35,-1.028);show(frog,pop(t,w0+.25,w1)*1.15);{const h=clamp((a-4.82)/.55);frog.position.set(-.9-h*1.0,2.0*4*h*(1-h),1.5);frog.rotation.set(0,-.4,.4*Math.sin(h*2*PI))}
   rain.visible=drops.visible=a>2.75&&a<5.8;if(rain.visible){const am=pr(a,2.9,3.4,lin)*(1-pr(a,5.0,5.45,lin));for(let i=0;i<NR;i++){const [x,y,z,q]=RN[i];setI(rain,i,-10+x*21,11-((t*15+y*30)%13),-5+z*8,q<am?1:0,0,0,.06)}rain.instanceMatrix.needsUpdate=true;for(let i=0;i<ND;i++){const big=i<100,t0=big?TT[1]+4.8:TT[1]+3.47+(i%4)*.267,p=bal(t0,t,i,big?1:.45),ok=p[3]>0&&p[1]>-.05;setI(drops,i,(big?3.18:BT[i%2][0])+p[0]*1.2,.1+p[1],.8+p[2],ok?.3+RN[i][3]*.6:0)}drops.instanceMatrix.needsUpdate=true}
   rings.forEach((r,i)=>{const t0=[4.8,4.94,3.47,3.74][i],k=(a-t0)/.9;r.visible=k>0&&k<1&&a>0&&a<5.4;if(r.visible){const z=.3+out(k)*(i<2?1.75:.8);r.scale.set(z,z*.55,1);r.position.set(i<2?3.18:BT[i-2][0],.07,.7);r.material.opacity=(1-k)*(1-pr(a,5.05,5.38,sine))}})}
  // 3 cart run, then the tricycle
  {const b=s[2],k=t>TT[2]-.45&&b<2.9?1:0,cr=-15*(1-pr(t,TT[2]-.45,TT[2]+.02,out))+16*pr(b,2.42,2.88,inn),go=cr+kf(b,[[-.5,0],[.2,1.2,inn],[1.9,19,lin],[2.4,21.5,out]]);show(cart,k*.86);cart.position.set(cartX(t)+cr,0,.4);cart.rotation.set(0,0,0);cart.userData.wh.forEach(w=>{w.rotation.set(PI/2,0,0);w.rotateY(go/.22)});
   goods.forEach((o,i)=>{const t0=.3+i*.2667,u=clamp((b-t0)/.42),x=[-.95,1.2,-.3,1.25,.2,-1.15][i],y=1.55+[0,0,.2,.6,0,.55][i];o.visible=b>t0&&b<2.9;const e=0;o.position.set(lerp(3.5+i*.7,cart.position.x+x*.86,u),lerp(3.2+(i%2)*1.3,y*.86,u*u)+1.5*4*u*(1-u),lerp(-1.7,.4+(i<5?-.34:.3),Math.min(1,u*1.3)));o.rotation.set((1-u)*4,(1-u)*3+i,.2*(i%3-1));o.scale.setScalar((1-e)*.8*Math.min(1,u*4))});
   const tk=b>3.1&&t<TT[3]-.5;trike.visible=tk;if(tk){const D=trike.userData,ko=1-pr(t,TT[3]-1.0,TT[3]-.68,inn),r=pr(b,3.8,5.32,x=>x<.5?2*x*x:1-2*(1-x)*(1-x)),q=r*2*PI,RR=2.35;trike.position.set(TK[0]-RR*Math.sin(q),0,TK[1]-RR+RR*Math.cos(q));trike.rotation.set(0,PI+q,0);const lean=.16*win(b,3.9,4.3,4.8,5.25,sine,sine);trike.rotateX(lean);trike.scale.setScalar(1.12);
    D.wh.forEach(({q:w,r:rd},i)=>{const z=pop(t,TT[2]+3.2+i*.04,TT[3]-1.0,.32);w.scale.setScalar(Math.max(z,.001));w.rotation.z=-r*2*PI*RR/rd/1.12});const fd=clamp((b-3.22)/.25),la=b-3.47;D.f.position.y=(1-fd*fd)*9;const sq=la>0?1-.22*Math.exp(-la*8)*Math.cos(la*24):1;D.f.scale.set(ko,Math.max(.001,sq*ko),ko);D.f.visible=b>3.2;D.ped.rotation.z=-r*2*PI*RR/.86/1.12}}
  // 4 checkout, then the fort
  {const c=s[3],k=1,y=0,cX=chkX(t);chk.visible=c>-.3&&c<3.02;chk.position.set(-.35+cX,y,0);const run=(t-TT[3])*3.35;if(chk.visible){const U=chk.userData;U.bt.offset.x=-(-run)/4.1%1;let be=0;const bp=[];for(let i=0;i<4;i++)bp.push(TT[3]+(7.4+i*1.05-2.6+.35)/3.35);items.slice(0,3).forEach((o,i)=>bp.push(TT[3]+(.9+i*1.25+.35)/3.35));for(const b of bp){const q=t-b;if(q>-.03&&q<.2)be=Math.max(be,1-Math.max(0,q)/.2)}U.gl.material.color.setRGB(lerp(.75,.3,be),lerp(.06,2.2,be),lerp(.08,.6,be));U.las.position.x=.22*Math.sin(t*26);U.las.scale.x=1+be*2;
     const n=pr(c,.6,2.7,lin)*2.2+.15,p=U.rp.geometry.attributes.position;for(let i=0;i<p.count;i++){const v=1-Math.floor(i/2)/30,h=v*n;p.setY(i,2.08+h*(1-.13*h));p.setZ(i,-1.0+.16*h*h)}p.needsUpdate=true;U.rp.geometry.computeVertexNormals();U.rp.position.x=-2.75}
   items.forEach((o,i)=>{o.visible=chk.visible&&i<3;if(!o.visible)return;const x=.9+i*1.25-run+0,q=clamp((-3.1-x)/1.5);o.position.set(-.35+x+cX,y+1.58+[.4,.31,.25][i]*1.15+2.9*Math.sin(q*PI)+q*.15-.07*pr(-x,.5,.9,sine),.05);o.scale.setScalar(1.15*(x<-4.6?0:1));o.rotation.set(0,.3*i,q*1.5);if(x>5)o.visible=true});bag.visible=chk.visible;bag.scale.setScalar(.82);bag.position.set(-4.95+cX,y+1.52,.05);
   const F=c>2.9&&t<TT[4];cloth.visible=c>3.3&&t<TT[4]-.62;if(cloth.visible){cloth.userData.play((c-3.36)*1.12);const up=pr(t,TT[4]-1.05,TT[4]-.65,inn);cloth.position.set(FC[0],up*14+11*(1-pr(c,3.3,3.66,out)),FC[1]);cloth.scale.setScalar(1);cloth.material.emissiveIntensity=.12*ft}
   show(ted,pop(t,TT[3]+3.42,TT[4]-1.05,.4)*.95);ted.position.set(FC[0]-.95,.1,FC[1]+1.45);ted.rotation.y=.12+.1*Math.sin(t*2);ted.rotation.z=.05*Math.sin(t*3.9);pil.forEach((o,i)=>{show(o,pop(t,TT[3]+3.3+i*.06,TT[4]-1.05,.4));o.position.set(FC[0]+[1,-1.6,.75][i],[.28,.28,.72][i],FC[1]+[.7,1.75,.5][i]);o.rotation.set(0,[.3,-.4,.7][i],i===2?.12:0)});
   const lk=pr(t,TT[3]+4.3,TT[3]+4.7)*(1-pr(t,TT[4]-1.1,TT[4]-.95));wire.visible=bulbs.visible=c>3.96&&t<TT[4]-.62;if(wire.visible){const wy=9*(1-pr(c,3.96,4.28,out))+14*pr(t,TT[4]-1.05,TT[4]-.65,inn);wire.position.y=wy;for(let i=0;i<NB;i++){const p=wire.userData.f(i/NB);setI(bulbs,i,p.x,p.y-.1+wy,p.z,1.05)}bulbs.instanceMatrix.needsUpdate=true;bulbs.material.emissiveIntensity=2.6*lk*(.88+.12*Math.sin(t*6));wire.scale.setScalar(1)}}
  // 5 drone, then the drawing
  {const d=s[4],on=d>.02&&d<3.05;drone.visible=on;const land=pr(d,1.85,2.35,io),away=pr(d,2.45,3.05,inn);const sk=-22*pr(d,2.8,3.22,inn),by=kf(d,[[-.5,0],[.66,0],[1.2,2.4,io],[1.85,2.55],[2.38,.47,io]]);
   parcel.visible=d>-.35&&d<3.24;if(on){drone.position.set(2.9+away*9,by+2.75+land*2.1+away*4+9*(1-pr(d,.05,.6,out))+.07*Math.sin(t*5),0);drone.rotation.set(0,-.25,-.14*win(d,.7,1.1,1.8,2.1)-.3*away);drone.scale.setScalar(1.05);drone.userData.ro.forEach((r,i)=>r.rotation.y=t*47*(i%2?1:-1))}
   const pk=pop(t,TT[4]-.34,TT[4]+9,.3);parcel.scale.setScalar(Math.max(.001,pk)*1.02);parcel.position.set(2.9+sk,by,0);parcel.rotation.set(0,-.18,.05*Math.sin(t*4)*win(d,.6,1,1.9,2.4));parcel.userData.open(d<1?1-pr(d,.18,.38,io):pr(d,2.46,2.66,out));
   const rt_=drone.position.y-.7,rl=(rt_-(by+1.3))*(1-pr(d,2.4,2.58,sine));rope.visible=on&&d>.58&&d<2.58&&rl>.02;rope.position.set(drone.position.x,rt_-rl/2,0);rope.scale.set(1,Math.max(rl,.01),1);
   town.visible=d>.4&&d<1.96;town.position.set(12-kf(d,[[.3,0],[.9,3,inn],[1.9,17,lin],[2.4,21,out]])+46*(1-pr(d,.4,.95,out))-66*pr(d,1.4,1.95,inn),0,0);clouds.forEach((o,i)=>{o.visible=d>.2&&d<1.92;o.position.set(26+i*4.7-(d*17+i*1.1)*(1+.12*(i%3))-4-30*pr(d,1.45,1.92,inn),[5.9,4.6,6.9,5.2,4.4,6.5,4.9][i]+0,i%2?-4:-6.5);o.scale.setScalar(.75+.2*(i%3))});
   house.visible=d>1.5&&d<3.24;house.position.set(2.9+16*(1-pr(d,1.55,2.15,out))+sk,0,-.1);
   const pk5=Math.min(1,pop(t,TT[4]+3.3,TT[5]-1.05,.45));paper.visible=pk5>.01;paper.position.set(PC[0],.03,PC[1]);paper.scale.setScalar(Math.max(pk5,.001));paper.rotation.y=-.0;
   const u=pr(d,3.8,5.12,x=>x);pens.forEach((o,i)=>{const k=pop(t,TT[4]+3.46+i*.04,TT[5]-1.0,.3);show(o,k*.85);if(!o.visible)return;const a=at(DP[i],clamp(u*1.0)),[x,z]=p2w(a[0],a[1]),en=pr(d,3.58,3.8,io)*(1-pr(d,5.16,5.38,io)),w=[PN[i][0],PN[i][1]];const wob=u>0&&u<1?1:0;o.position.set(lerp(w[0],x,en),lerp(.1,.06+a[2]*wob,en)+.8*4*en*(1-en)*.5,lerp(w[1],z,en));o.rotation.set(.12*en+.07*Math.sin(t*31+i)*wob,0,-.6*en+.09*Math.sin(t*27+i*2)*wob)})}
  // 6 party
  {const e=s[5],x=EMB-1.0,on=e>-.4&&t<x;cake.visible=on;if(on){const k=pop(t,TT[5]-.1,99,.5);cake.scale.setScalar(Math.max(k,.001));cake.position.set(CX,0,0);if(k===0)cake.visible=false}
   ball.forEach((o,i)=>{const [bx,by,bz]=o.userData.p,k=pr(e,.4+i*.1,1.5+i*.1,out);o.visible=e>.35&&t<x;o.position.set(CX+bx*1.15+.12*Math.sin(t*1.1+i*2),by-3*(1-k)+.12*Math.sin(t*1.5+i),bz);o.scale.setScalar(Math.max(.001,Math.min(1,k*1.25)));o.rotation.z=.06*Math.sin(t*1.2+i)});gifts.forEach((o,i)=>{const u=o.userData;show(o,t<x?pop(t,TT[5]+.3+i*.1,99)*u.s:0);o.position.set(CX+u.x*1.15,0,u.z);o.rotation.y=.3+i*.5});flag.visible=e>.2&&t<x;flag.position.y=5*(1-pr(e,.3,1,out));
   conf.visible=e>1.55&&t<x;if(conf.visible){for(let i=0;i<NF;i++){const [a,b,c,q]=RN[i],z=e-1.6,vx=(a-.5)*13,vy=7+b*7,dr=1.7,y=3+vy*(1-Math.exp(-dr*z))/dr*1.5-1.9*z*(.7+q*.5),X=CX+vx*(1-Math.exp(-dr*z))/dr*1.6+.2*Math.sin(t*3+i);setI(conf,i,X,Math.max(y,.02),-5.2+c*2.4,z>0?1.1:0,y>.03?t*5*(a+.3)+i:-PI/2,y>.03?t*4*(b+.2):0,i)}conf.instanceMatrix.needsUpdate=true}
   smoke.forEach((m,n)=>{const c=n%6,i=Math.floor(n/6),a=t-(BLOW+.05+c*.05+i*.07);m.visible=a>0&&a<1.7;if(m.visible){m.position.set(CX+CP[c][0]+.12+.16*Math.sin(a*3.4+c+i*.12)*a+.2*a,TOP+.9+a*1.15,CP[c][1]);m.scale.setScalar(.14+a*.42);m.material.opacity=.17*Math.sin(clamp(a/1.7)*PI)*(1-pr(t,BLOW+1.0,BLOW+1.9,lin))}})}
  // receipt
  rec.visible=t>EMB-.95&&t<SNAP-.12;rec.material.transparent=true;rec.material.opacity=1-pr(t,SNAP-.6,SNAP-.14,sine);if(rec.visible){const p=rec.geometry.attributes.position;for(let i=0;i<p.count;i++){const y=RH/2-Math.floor(i/2)/80*RH;p.setZ(i,.1*Math.sin(y*1.1+t*1.3)+.028*Math.max(0,-y-1)**2)}p.needsUpdate=true;rec.geometry.computeVertexNormals();rec.position.set(RX,recC(t),0)}
  trike.updateMatrix();family(t);rays(t)}

/* ---- colour worlds: a new colour spreads from where the ray lands ---- */
const CW=[[-9,'#071a55'],[TT[1]-.42,'#1b62e0',1180,800],[TT[1]+2.62,'#1f8fe0',1280,860],[TT[2]-.42,'#0b8f8c',1200,800],[TT[2]+2.42,'#f2604d',1280,860],[TT[3]-.42,'#5a45d8',1180,760],[TT[3]+2.82,'#33298f',1280,860],[TT[4]-.42,'#2a93ea',1260,820],[TT[4]+2.9,'#0f9a66',1260,800],[TT[5]-.42,'#ea5a94',1260,700],[SNAP,'#0053E2',960,540]];
const NUM=[[0,1,TT[0]+.1,TT[1]-1.05],[1,2,TT[1]+3.0,TT[2]-1.05],[2,3,TT[2]+2.75,TT[3]-1.05],[3,4,TT[3]+3.2,TT[4]-1.05],[5,6,TT[5]+.15,TT[5]+2.6]];
function bg(t){let i=0;while(i<CW.length-1&&t>=CW[i+1][0])i++;const dim=kf(t,[[0,0],[TT[5]+1.9,0],[TT[5]+3,.84],[BLOW-.1,.84],[BLOW+.3,1],[SNAP,1]]);
  bx.globalAlpha=1;bx.fillStyle=i?CW[i-1][1]:CW[0][1];bx.fillRect(0,0,W,H);const w=CW[i];if(i===CW.length-1){bx.fillStyle='#020922';bx.fillRect(0,0,W,H)}
  const u=i?pr(t,w[0],w[0]+.75,x=>1-Math.pow(1-x,2.4)):1;bx.fillStyle=w[1];if(u<1){for(const [k,a] of[[1.13,.35],[1.06,.55],[1,1]]){bx.globalAlpha=a;bx.beginPath();bx.ellipse(w[2],w[3],2100*u*k,2100*u*k*lerp(.6,1,u),0,0,7);bx.fill()}bx.globalAlpha=1}else bx.fillRect(0,0,W,H);
  {const g=pr(t,TT[4]+.1,TT[4]+.7,sine)*(1-pr(t,TT[4]+2.85,TT[4]+3.1,sine));if(g>0){const q=bx.createLinearGradient(0,640,0,770);q.addColorStop(0,'rgba(63,170,84,0)');q.addColorStop(.35,'rgba(63,170,84,1)');q.addColorStop(1,'rgba(52,150,76,1)');bx.globalAlpha=g;bx.fillStyle=q;bx.fillRect(0,640,W,440);bx.globalAlpha=1}}
  if(dim>0&&i<CW.length-1){bx.globalAlpha=dim;bx.fillStyle='#020922';bx.fillRect(0,0,W,H);bx.globalAlpha=1}
  for(const [,n,a,b] of NUM){const p=pr(t,a,a+.7,out),q=pr(t,b,b+.35,sine),o=p*(1-q);if(o>0){bx.globalAlpha=o*.17;bx.fillStyle='#fff';bx.font='800 830px Figtree';bx.textBaseline='alphabetic';bx.fillText(n,80,668+(1-p)*30-q*30);bx.globalAlpha=1}}
  bgT.needsUpdate=true}
/* ---- words: arrive and leave whole, never cut ---- */
const TX=[];function text(h,x,y,z,a,b,css=''){const d=document.createElement('div');d.className='h';d.style.cssText=`left:${x}px;top:${y}px;font-size:${z}px;${css}`;d.innerHTML=h.split(' ').map(w=>`<i>${w}</i>`).join(' ');$('texts').append(d);TX.push({w:[...d.querySelectorAll('i')],a,b,z})}
function soft(e,p,q,z){const m=1-p,b=z*.09*(m*m+q);e.style.opacity=clamp(p*1.25)*(1-q);e.style.visibility=p>0&&q<1?'visible':'hidden';e.style.transform=`translateY(${z*.3*m-z*.16*q}px)`;e.style.filter=b>.05?`blur(${b.toFixed(2)}px)`:'none'}
const cap=(i,tag,l,b=TT[i+1]-1.05,a=TT[i]+.3,tag2,sw)=>{const c='font-weight:700;letter-spacing:0;color:#fff';text(tag,112,822,40,a,tag2?TT[i]+sw:b,c);if(tag2)text(tag2,112,822,40,TT[i]+sw+.4,b,c);text(l,108,874,112,a+.12,b)};
text('It starts small.',108,874,112,.7,2.65);
cap(0,'Age 1, 3:07 am','One night light.');cap(1,'Age 2, in the aisle','Two rain boots.',undefined,undefined,'Age 2, in the puddle',2.5);cap(2,'Age 3, in the cart','Three fast wheels.',undefined,undefined,'Age 3, on her way',2.3);cap(3,'Age 4, at checkout','Four poles, one fort.',undefined,undefined,'Age 4, at home',2.7);cap(4,'Age 5, by drone','Five new pencils.',undefined,undefined,'Age 5, at home',2.9);cap(5,'Age 6, at home','Six candles.',TT[5]+2.6);
text('Make a wish.',108,874,112,TT[5]+3.1,BLOW-.8);text('It adds up.',108,470,128,EMB+.4,SNAP-.75);
text('Here for every one.',0,700,84,SNAP+2.6,99,'width:1920px;text-align:center;letter-spacing:-.03em');
function dom(t){TX.forEach(({w,a,b,z})=>w.forEach((e,i)=>soft(e,pr(t,a+i*.1,a+.8+i*.1,out),pr(t,b+i*.03,b+.34+i*.03,sine),z)));soft($('wm'),pr(t,SNAP+1.95,SNAP+2.7,out),0,1);$('wm').style.transform=`translateX(${(pr(t,SNAP+1.95,SNAP+2.7,out)-1)*50}px)`;
  const u=pr(t,TT[4]+3.8,TT[4]+5.12,x=>x);if(t>TT[4]+3&&t<TT[5]){px.fillStyle='#fffdf6';px.fillRect(0,0,1600,1120);px.lineCap=px.lineJoin='round';px.lineWidth=17;DP.forEach((d,i)=>{let r=u*d.tot;px.strokeStyle=DC[i];px.beginPath();for(const [a,b,l,p] of d.L){if(r<=0)break;const k=Math.min(1,r/l);if(p){px.moveTo(a[0]*160,a[1]*160);px.lineTo(lerp(a[0],b[0],k)*160,lerp(a[1],b[1],k)*160)}r-=l}px.stroke()});pT.needsUpdate=true}}
const H2=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
await $('wm').decode();
window.seek=t=>{bg(t);dom(t);R.setRenderTarget(acc);R.setClearColor(0,1);R.clear();
  for(let i=0;i<SMP;i++){world(Math.max(0,t+(i/SMP-.5)*.55/FPS),[H2(i+1,2)*2-1,H2(i+1,3)*2-1]);cam.setViewOffset(W,H,(H2(i+1,5)-.5)*.9,(H2(i+1,7)-.5)*.9,W,H);R.setRenderTarget(rt);R.autoClear=true;R.render(S,cam);R.setRenderTarget(acc);R.autoClear=false;R.render(aS,qc);R.autoClear=true}
  cam.clearViewOffset();R.setRenderTarget(null);R.render(oS,qc);R.getContext().finish()};
window.X={S,cam,world,bg,dom,T,SP,HA,lampH,smoke,sun,fill,warm,bgM,floor,hideM,dyn:[rain,drops,bulbs,conf],morph:[cloth,rec,chk.userData.rp],bgC,pc,R,rt,END};
if(Q.get('x'))await import('./export.js');
window.seek(0);window.ready=true;
