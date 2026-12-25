import * as T from 'three';import {mat} from './props.js';
// simple vinyl-toy people. Local units: feet y=0, hip .95, shoulder 1.62, head centre 2.2. Face looks along +z
const V=(a)=>new T.Vector3(...a),UP=new T.Vector3(0,1,0),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
export function person({skin='#b9764a',hair='#2b1a16',top='#ff5a4d',legs='#26324f',shoe='#ffffff',style='pig',vest,hat,adult}={}){
  const g=new T.Group(),bod=new T.Group(),head=new T.Group(),sk=mat(skin,{roughness:.5,clearcoat:.1}),hr=mat(hair,{roughness:.5,clearcoat:.1}),tp=mat(top,{roughness:.8,clearcoat:0}),lg=mat(legs,{roughness:.8,clearcoat:0}),sh=mat(shoe),dk=mat('#1d1210',{roughness:.2});g.add(bod);bod.add(head);
  sk.userData.k='skin';hr.userData.k='hair';tp.userData.k=lg.userData.k='cloth';
  const m=(p,geo,mt,x=0,y=0,z=0,sx=1,sy=sx,sz=sx)=>{const o=new T.Mesh(geo,mt);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;p.add(o);return o},S=new T.SphereGeometry(1,36,26);
  const w=adult?.36:.33,torso=m(bod,new T.LatheGeometry([[0,-.12],[w*.9,-.12],[w*1.04,0],[w*.98,.3],[w*.86,.6],[w*.55,.76],[.14,.82],[0,.82]].map(p=>new T.Vector2(...p)),40),tp);torso.scale.z=.78;m(bod,new T.CylinderGeometry(.11,.12,.2,20),sk,0,.84,0);
  if(vest){const v=m(bod,new T.LatheGeometry([[w*.94,-.13],[w*1.1,0],[w*1.04,.3],[w*.92,.6],[w*.62,.75]].map(p=>new T.Vector2(...p)),40,.42,Math.PI*2-.84),new T.MeshPhysicalMaterial({color:vest,roughness:.8,side:T.DoubleSide}));v.scale.z=.8;const y=mat('#FFC220',{emissive:'#FFC220',emissiveIntensity:.2});for(let i=0;i<6;i++){const q=i*Math.PI/3,o=m(bod,new T.CapsuleGeometry(.011,.03,4,8),y,.2+Math.sin(q)*.045,.48+Math.cos(q)*.045,.262);o.rotation.z=-q}}
  const hs=adult?.4:.5;head.position.y=adult?1.27:1.3;m(head,S,sk,0,0,0,hs,hs*.98,hs*.94);for(const x of[-1,1]){m(head,S,sk,x*hs*.97,-.03,0,.09,.11,.07);head.userData['e'+x]=m(head,S,dk,x*hs*.36,.02,hs*.87,hs*.085,hs*.115,hs*.05);m(head,S,mat('#e8756a',{roughness:.9,clearcoat:0}),x*hs*.58,-hs*.25,hs*.74,hs*.13,hs*.08,hs*.05);const b=m(head,new T.CapsuleGeometry(.014,hs*.17,4,8),hr,x*hs*.37,hs*.29,hs*.86);b.rotation.z=Math.PI/2+x*-.14}
  m(head,S,sk,0,-hs*.09,hs*.96,hs*.085);const smile=m(head,new T.TorusGeometry(hs*.2,.018,8,24,Math.PI*.8),mat('#7a2a26'),0,-hs*.2,hs*.88);smile.rotation.set(.22,0,Math.PI*1.1);const oh=m(head,S,mat('#7a2a26'),0,-hs*.36,hs*.88,hs*.1,hs*.11,hs*.05);oh.visible=false;
  const cap=m(head,new T.SphereGeometry(1,40,24,0,Math.PI*2,0,Math.PI*.53),hr,0,.05,-.05,hs*1.07,hs*1.07,hs*1.07);cap.rotation.x=-.6;
  if(style==='pig')for(const x of[-1,1]){m(head,S,hr,x*hs*1.12,hs*.62,-.08,hs*.36);m(head,new T.TorusGeometry(hs*.17,.035,10,24),mat('#FFC220'),x*hs*.9,hs*.5,-.06).rotation.y=Math.PI/2+x*-.5}
  if(style==='bob'){for(const x of[-1,1])m(head,S,hr,x*hs*.86,-hs*.3,-.1,hs*.3,hs*.72,hs*.5);m(head,S,hr,0,-hs*.32,-hs*.55,hs*.85,hs*.8,hs*.5)}
  if(style==='beard'){const b=m(head,new T.SphereGeometry(1,36,20,0,Math.PI*2,Math.PI*.66,Math.PI*.34),hr,0,-.02,.0,hs*1.05,hs*1.07,hs*.98);b.rotation.x=.3}
  if(style==='bun')m(head,S,hr,0,hs*1.12,-hs*.3,hs*.42);
  if(hat){const c=m(head,new T.ConeGeometry(.24,.62,32),mat('#0053E2'),0,hs*1.28,0);c.rotation.x=-.08;m(head,S,mat('#FFC220'),0,hs*1.28+.33,.02,.08)}
  // limbs: two capsules each, bent to reach their target
  const limb=(r,mt,mt2)=>{const a=new T.Mesh(new T.CapsuleGeometry(r,1,8,18),mt),b=new T.Mesh(new T.CapsuleGeometry(r*.92,1,8,18),mt2);for(const o of[a,b]){o.castShadow=o.receiveShadow=true;g.add(o)}return[a,b]};
  const L={hl:limb(.085,tp,sk),hr:limb(.085,tp,sk),fl:limb(.115,lg,lg),fr:limb(.115,lg,lg)},hand={},foot={};for(const k of['hl','hr'])hand[k]=m(g,S,sk,0,0,0,.115);for(const k of['fl','fr'])foot[k]=m(g,S,sh,0,0,0,.14,.1,.22);
  const bone=(o,a,b,r)=>{C.copy(b).sub(a);const l=Math.max(C.length(),.01);o.position.copy(a).addScaledVector(C,.5);o.quaternion.setFromUnitVectors(UP,C.normalize());o.scale.set(1,1,1);o.geometry.userData.l??=1;o.scale.y=l/(1+2*r)*1.12},J=new T.Vector3(),D=new T.Vector3(),PO=new T.Vector3();
  const ik=(k,a,b,l,pole,r)=>{D.copy(b).sub(a);let d=D.length();if(!l)l=d/1.98;if(d>l*1.99){b.copy(a).addScaledVector(D,l*1.99/d);D.copy(b).sub(a);d=l*1.99}D.normalize();PO.copy(V(pole));PO.addScaledVector(D,-PO.dot(D)).normalize();J.copy(a).addScaledVector(D,d/2).addScaledVector(PO,Math.sqrt(Math.max(0,l*l-d*d/4)));bone(L[k][0],a,J,r);bone(L[k][1],J,b,r)};
  // hip height, lean, head turn [x,y,z], hands and feet in local units
  g.userData.pose=({hip=.95,z=0,lean=0,roll=0,h=[0,0,0],hl=[-.45,.95,.1],hr=[.45,.95,.1],fl=[-.17,.1,0],fr=[.17,.1,0],feet=true,blow=0,shut=false,ep=[0,-.4,-1],kp=[0,.1,1],ll=.47}={})=>{bod.position.set(0,hip,z);bod.rotation.set(lean,0,roll);head.rotation.set(...h);bod.updateMatrix();smile.visible=blow<.5;oh.visible=blow>=.5;for(const x of[-1,1])head.userData['e'+x].scale.y=shut?hs*.018:hs*.115;
    for(const [k,s,t] of[['hl',-1,hl],['hr',1,hr]]){A.set(s*(w*.8),.6,0).applyMatrix4(bod.matrix);B.set(...t);ik(k,A,B,.42,[s*.9+ep[0],ep[1],ep[2]],.085);hand[k].position.copy(B)}
    for(const [k,s,t] of[['fl',-1,fl],['fr',1,fr]]){A.set(s*.16,-.03,0).applyMatrix4(bod.matrix);B.set(...t);ik(k,A,B,ll,kp,.115);foot[k].position.copy(B);foot[k].position.z+=.07;foot[k].visible=feet}};
  g.userData.pose();return g}
