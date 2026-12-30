import * as T from 'three';
export const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.45,metalness:.2,...o});
export const mats={
 white:M('#f1ebe0',{roughness:.28,metalness:.25}), grey:M('#8d8a84',{roughness:.45,metalness:.35}),
 dark:M('#2e3035',{roughness:.55,metalness:.4}), black:M('#17181b',{roughness:.6}),
 red:M('#bc1f2d',{roughness:.35}), bronze:M('#8f897e',{metalness:.8,roughness:.35}), orange:M('#bc1f2d'),
 glass:new T.MeshPhysicalMaterial({color:'#d9d4ca',roughness:.04,metalness:.1,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}),
 tower:M('#55575c',{metalness:.85,roughness:.12}), lens:M('#17181b',{metalness:1,roughness:.05}),
 lamp:M('#ffffff',{emissive:'#fff7e8',emissiveIntensity:1.4}), green:M('#4d8a3f',{roughness:.9}), rubber:M('#17181a',{roughness:.95})
};
export function mesh(g,m,x=0,y=0,z=0,p){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;if(p)p.add(o);return o}
export const box=(w,h,d,m,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
export const cyl=(a,b,h,m,x,y,z,p,s=24)=>mesh(new T.CylinderGeometry(a,b,h,s),m,x,y,z,p);
export const ball=(r,m,x,y,z,p)=>mesh(r<.3?new T.SphereGeometry(r,12,8):new T.SphereGeometry(r,24,16),m,x,y,z,p);
export function bar(a,b,r,m,p){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);const o=cyl(r,r,d.length(),m,0,0,0,p,10);o.position.copy(A).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o}
export const tube=(pts,r,m,p,closed=false)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)),closed,'catmullrom',.15),pts.length*14,r,10,closed),m,0,0,0,p);
// loft: sections = [z, [[x,y],...]] ; rings joined into a hard-edged skin
export function loft(secs,m,p,caps=true){
 const pos=[],uv=[],n=secs[0][1].length,v=(i,j)=>{const[z,r]=secs[i];return[r[j%n][0],r[j%n][1],z]};
 const tri=(a,b,c)=>{for(const q of[a,b,c]){pos.push(...q);uv.push(q[2]*.16,(q[0]+q[1])*.22)}};
 for(let i=0;i<secs.length-1;i++)for(let j=0;j<n;j++){tri(v(i,j),v(i,j+1),v(i+1,j+1));tri(v(i,j),v(i+1,j+1),v(i+1,j))}
 if(caps)for(let j=1;j<n-1;j++){tri(v(0,0),v(0,j+1),v(0,j));const l=secs.length-1;tri(v(l,0),v(l,j),v(l,j+1))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const mm=m.clone();mm.side=T.DoubleSide;return mesh(g,mm,0,0,0,p)}
export function canvasTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function decal(text,w,h,color='#fff',p,bg){const draw=(g,W,H)=>{g.clearRect(0,0,W,H);if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}g.fillStyle=color;g.font=`800 ${H*.7}px "Hanken Grotesk",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,W/2,H/2,W*.95)};const t=canvasTex(512,Math.round(512*h/w),draw);
 document.fonts.load('800 40px "Hanken Grotesk"').then(()=>{draw(t.image.getContext('2d'),t.image.width,t.image.height);t.needsUpdate=true});

 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));if(p)p.add(o);return o}
export function person(shirt='#bc1f2d',sit=false){
 const g=new T.Group(),s=M(shirt,{roughness:.8}),skin=M('#c68e65',{roughness:.7}),pant=M('#2e3035',{roughness:.9});
 const hip=sit?.55:.95,legs=[],arms=[];
 // legs and arms hang from pivots at the hip and shoulders, so the walker can swing them
 for(const x of[-.14,.14]){const lp=new T.Group();lp.position.set(x,hip,0);g.add(lp);legs.push(lp);
  if(sit){bar([0,0,0],[0,0,.5],.1,pant,lp);bar([0,0,.5],[0,.08-hip,.62],.09,pant,lp);box(.16,.1,.3,mats.black,0,.05-hip,.7,lp)}
  else{bar([0,0,0],[0,.08-hip,0],.1,pant,lp);box(.16,.1,.3,mats.black,0,.05-hip,.06,lp)}}
 mesh(new T.CapsuleGeometry(.25,.45,6,14),s,0,hip+.42,0,g);box(.46,.08,.3,mats.black,0,hip+.24,0,g);
 for(const x of[-.33,.33]){const ap=new T.Group();ap.position.set(x,hip+.68,0);g.add(ap);arms.push(ap);
  const e=[x*1.1-x,-.34,sit?.18:0],h=[x*(sit?.8:1.12)-x,(sit?.3:0)-.68,sit?.48:.05];
  bar([0,0,0],e,.075,s,ap);bar(e,h,.065,skin,ap)}
 ball(.2,skin,0,hip+1.05,0,g);mesh(new T.SphereGeometry(.215,20,12,0,7,0,1.5),M('#24170f',{roughness:.9}),0,hip+1.08,-.02,g);
 for(const x of[-.07,.07])ball(.024,mats.black,x,hip+1.07,.19,g);
 g.userData.legs=legs;g.userData.arms=arms;return g}
function seat(p,x,y,z){const g=new T.Group();g.name='seat';g.position.set(x,y,z);p.add(g);box(.8,.14,.7,mats.dark,0,.4,.1,g);box(.8,.95,.14,mats.dark,0,.9,-.3,g);box(.55,.25,.16,mats.red,0,1.42,-.3,g);box(.3,.35,.4,mats.black,0,.17,.1,g);return g}
function console_(p,y,z){const g=new T.Group();g.position.set(0,y,z);p.add(g);box(1.1,.12,.35,mats.dark,0,0,0,g);
 const scr=decal('DAEVOR AUTONOMY · ON',.75,.24,'#f1ebe0',g,'#17181b');scr.scale.set(.8,.8,1);scr.position.set(0,.2,-.02);scr.rotation.y=Math.PI;scr.rotation.x=.3;return g}

export function boat(){
 const g=new T.Group();
 const bone=M('#f1efea',{roughness:.45,metalness:.2}),dark=M('#1d1e23',{roughness:.5,metalness:.4}),red=mats.red;
 const sec=(z,w,top,keel)=>[z,[[0,keel],[w*.75,keel+.35],[w*.95,.45],[w,top],[w*.85,top+.2],[-w*.85,top+.2],[-w,top],[-w*.95,.45],[-w*.75,keel+.35]]];
 loft([sec(-6.6,2.35,1.05,-.45),sec(-2,2.75,1.1,-.75),sec(2.4,2.5,1.15,-.7),sec(5.4,1.45,1.3,-.35),sec(7.8,.05,1.55,.6)],dark,g);
 for(const s of[-1,1]){tube([[s*2.36,.92,-6.6],[s*2.76,.96,-2],[s*2.51,1.02,2.4],[s*1.46,1.18,5.4],[s*.07,1.46,7.78]],.13,red,g);
  tube([[s*2.2,1.3,-6.55],[s*2.56,1.34,-2],[s*2.33,1.39,2.4],[s*1.35,1.52,5.4],[s*.07,1.76,7.7]],.09,bone,g);
  const d=decal('DAEVOR  AUTONOMOUS',5,.5,'#f1efea',g);d.position.set(s*2.79,.55,-.7);d.rotation.y=s*Math.PI/2;
  const n=decal('AUTONOMOUS',3.2,.56,'#bc1f2d',g);n.position.set(s*1.84,1.98,.25);n.rotation.y=s*Math.PI/2;
  for(const z of[-5.6,-4,-2.6])bar([s*2.25,1.3,z],[s*2.25,2.05,z],.05,mats.grey,g);
  tube([[s*2.25,2.05,-5.6],[s*2.3,2.05,-4],[s*2.25,2.05,-2.6]],.05,mats.grey,g)}
 box(4,.06,9.5,bone,0,1.32,-1.2,g);box(2.2,.3,2.2,bone,0,1.45,4,g);box(1.4,.08,1.4,dark,0,1.63,4,g);
 // cabin: low walls, glazing all round, roof overhead
 const F=1.36,x=1.75,z0=-1.55,z1=2.05,roof=4.05;
 for(const s of[-1,1]){box(.14,1.2,z1-z0,bone,s*x,F+.6,(z0+z1)/2,g);box(.17,.12,z1-z0,red,s*x,F+1.22,(z0+z1)/2,g);
  const w=box(.04,roof-F-.9,z1-z0-.2,mats.glass,s*x,(F+.85+roof)/2,(z0+z1)/2,g);w.castShadow=false;
  for(const z of[z0,.25,z1])bar([s*x,F,z],[s*x*.95,roof,z===z1?z-.35:z],.08,dark,g)}
 box(2*x,1.2,.14,bone,0,F+.6,z1,g);box(2*x,1.2,.14,bone,0,F+.6,z0,g);const ws=box(2*x-.1,1.75,.04,mats.glass,0,F+1.87,z1-.18,g);ws.rotation.x=-.13;ws.castShadow=false;
 box(2*x+.4,.24,z1-z0+.3,bone,0,roof+.1,(z0+z1)/2-.2,g);box(2*x+.46,.07,z1-z0+.36,red,0,roof-.03,(z0+z1)/2-.2,g);
 const aft=decal('AUTONOMOUS',3,.56,'#bc1f2d',g);aft.position.set(0,F+.62,z0-.09);aft.rotation.y=Math.PI;
 console_(g,F+.85,1.45);
 seat(g,0,F,-.15);const me=person('#b8283d',true);me.position.set(0,F,-.1);g.add(me);g.userData.me=me;
 // roof sensors
 cyl(.34,.38,.45,dark,0,roof+.45,.6,g);ball(.34,dark,0,roof+.7,.6,g);const l=cyl(.14,.14,.1,mats.lens,0,roof+.65,.92,g);l.rotation.x=Math.PI/2;
 bar([0,roof+.2,-.9],[0,roof+1.6,-1.2],.09,dark,g);cyl(.55,.6,.3,bone,0,roof+1.7,-1.2,g);ball(.5,bone,0,roof+1.8,-1.2,g).scale.y=.45;
 for(const sx of[-1.3,1.3])cyl(.035,.035,1.5,mats.black,sx,roof+.95,-1.4,g);
 for(const sx of[-.9,.9])box(.28,.6,.28,mats.black,sx,-.3,-6.7,g);
 ball(.11,red,-1.5,1.65,4.9,g);ball(.11,mats.white,1.5,1.65,4.9,g);
 return g}

export function drone(){
 const g=new T.Group(),props=[];
 const oct=(w,lo,hi)=>[[-w*.55,lo],[w*.55,lo],[w,lo+.25],[w,hi],[w*.7,hi+.12],[-w*.7,hi+.12],[-w,hi],[-w,lo+.25]];
 loft([[-2.6,oct(.55,.2,.8)],[-1.7,oct(1.05,-.1,.95)],[.6,oct(1.15,-.15,.65)],[1.9,oct(.9,0,.55)],[2.3,oct(.55,.15,.45)]],mats.grey,g);
 for(const s of[-1,1]){const d=decal('AUTONOMOUS',2,.38,'#17181b',g);d.position.set(s*1.18,.33,-.25);d.rotation.y=s*Math.PI/2}
 {const d=decal('AUTONOMOUS',1.1,.24,'#17181b',g);d.position.set(0,.5,-2.63);d.rotation.y=Math.PI}
 // open glass cabin
 const cab=mesh(new T.SphereGeometry(1,28,18,0,Math.PI*2,0,Math.PI/2),mats.glass,0,.72,.35,g);cab.scale.set(.98,1.75,1.45);cab.castShadow=false;
 for(const s of[-1,1])tube([[s*.97,.72,.35],[s*.7,1.95,.35],[0,2.47,.35]],.045,mats.grey,g);
 seat(g,0,.35,.05);const me=person('#b8283d',true);me.position.set(0,.35,.1);me.scale.setScalar(.9);g.add(me);g.userData.me=me;console_(g,.95,1.25);
 cyl(.55,.6,.55,mats.white,0,1.35,-1.55,g);ball(.55,mats.white,0,1.62,-1.55,g).scale.y=.45;
 const d=decal('DAEVOR',1.5,.3,'#bc1f2d',g);d.position.set(0,1.09,-.95);d.rotation.x=-Math.PI/2;
 for(const[sx,sz,y]of[[-1,1,.55],[1,1,.55],[-1,-1,1],[1,-1,1]]){
  const end=[sx*3.5,y,sz*2.5];bar([sx*.8,y-.15,sz*.9],end,.17,mats.grey,g);
  cyl(.34,.34,.55,mats.dark,end[0],y+.2,end[2],g);cyl(.36,.36,.08,mats.grey,end[0],y+.05,end[2],g);
  const leg=bar([end[0],y,end[2]],[end[0]*1.04,-1.15,end[2]*1.04],.1,mats.grey,g);
  const pr=new T.Group();pr.position.set(end[0],y+.55,end[2]);g.add(pr);props.push(pr);
  cyl(.12,.12,.16,mats.black,0,0,0,pr);
  for(const k of[0,Math.PI]){const b=new T.Group();b.rotation.y=k;pr.add(b);
   const s=new T.Shape();s.moveTo(.1,-.06);s.quadraticCurveTo(.8,-.28,1.95,-.07);s.lineTo(1.95,.05);s.quadraticCurveTo(.9,.16,.1,.06);
   const bl=mesh(new T.ShapeGeometry(s),M('#141416',{side:T.DoubleSide}),0,.05,0,b);bl.rotation.x=-Math.PI/2+.08;
   box(.24,.03,.13,mats.orange,1.95,.05,0,b)}
  const disc=mesh(new T.CircleGeometry(2,32),new T.MeshBasicMaterial({color:'#222',transparent:true,opacity:.08,side:T.DoubleSide,depthWrite:false}),0,.05,0,pr);disc.rotation.x=-Math.PI/2;disc.castShadow=false}
 for(const[sx,sz,y]of[[-1,1,.55],[1,1,.55],[-1,-1,1],[1,-1,1]])ball(.1,mats.lamp,sx*3.5,y+.36,sz*2.5,g);
 // gimbal
 cyl(.3,.3,.3,mats.dark,0,-.2,1.85,g);box(1.15,1,.75,mats.dark,0,-.75,1.9,g);
 for(const x of[-.72,.72]){const c=cyl(.22,.22,.28,mats.black,x,-.7,1.9,g);c.rotation.z=Math.PI/2}
 for(const[x,y,r]of[[-.27,-.52,.21],[.27,-.52,.17],[-.25,-.98,.2],[.28,-.98,.18]]){const a=cyl(r,r,.16,mats.black,x,y,2.3,g);a.rotation.x=Math.PI/2;ball(r*.62,mats.lens,x,y,2.36,g).scale.z=.4}
 for(const x of[-.75,.75])ball(.11,mats.lens,x,.3,2.05,g);
 g.userData.props=props;return g}

export function rover(){
 const g=new T.Group(),wheels=[];
 const sec=(z,w,lo,hi)=>[z,[[-w*.8,lo],[w*.8,lo],[w,lo+.3],[w,hi-.25],[w*.75,hi],[-w*.75,hi],[-w,hi-.25],[-w,lo+.3]]];
 // lower body + nose
 loft([sec(-3,1.35,1,2.1),sec(-1,1.4,.85,1.75),sec(1.6,1.4,.85,1.7),sec(2.7,1.25,.9,1.55),sec(3.2,.95,1.05,1.35)],mats.white,g);
 // rear cabin
 loft([sec(-3,1.3,2.1,2.75),sec(-2.2,1.25,1.9,3.15),sec(-.9,1.15,1.7,3.25)],mats.white,g);
 // canopy
 const can=mesh(new T.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI/2),mats.glass,0,1.65,.55,g);can.scale.set(1.22,1.7,2.15);can.castShadow=false;
 for(const s of[-1,1])tube([[s*1.22,1.7,.55],[s*.95,2.75,.3],[s*.75,3.15,-.7],[s*.9,3.25,-.95]],.08,mats.dark,g);
 tube([[-1.22,1.7,.55],[-.85,2.9,.55],[0,3.35,.55],[.85,2.9,.55],[1.22,1.7,.55]],.04,mats.dark,g);
 seat(g,0,1.3,.1);const me=person('#b8283d',true);me.position.set(0,1.3,.15);me.scale.setScalar(.95);g.add(me);g.userData.me=me;console_(g,1.95,1.6);
 // roof rack + twin lens pod
 box(2.1,.12,1.9,mats.dark,0,3.35,-1.6,g);for(const x of[-.9,.9])box(.1,.1,2.3,mats.black,x,3.45,-1.6,g);
 for(const x of[-.55,.55]){const c=cyl(.45,.45,2,mats.white,x,4,-1.6,g);c.rotation.x=Math.PI/2;const r=cyl(.48,.48,.18,mats.dark,x,4,-.7,g);r.rotation.x=Math.PI/2;
  ball(.3,mats.lens,x,4,-.62,g).scale.z=.45;ball(.45,mats.white,x,4,-2.6,g).scale.z=.6}
 box(.55,.45,1.6,mats.dark,0,4,-1.7,g);
 // nose kit
 box(1.8,.4,.3,mats.black,0,1.05,3.2,g);for(const x of[-.55,-.3,-.05,.2,.45])box(.1,.3,.1,mats.bronze,x,1.02,3.38,g);
 for(const x of[-1,1]){const c=cyl(.22,.22,.3,mats.bronze,x,1.05,3.2,g);c.rotation.x=Math.PI/2;box(.6,.09,.08,mats.lamp,x*.7,1.5,3.02,g)}
 for(const s of[-1,1]){const d=decal('AUTONOMOUS',1.65,.34,'#bc1f2d',g);d.position.set(s*1.44,1.4,0);d.rotation.y=s*Math.PI/2}
 const aft=decal('AUTONOMOUS',2.2,.44,'#bc1f2d',g);aft.position.set(0,1.55,-3.03);aft.rotation.y=Math.PI;
 for(const sx of[-1,1])for(const z of[-2.15,2]){
  const w=new T.Group();w.position.set(sx*1.75,1.02,z);g.add(w);wheels.push(w);
  const ty=cyl(.95,.95,.68,mats.rubber,0,0,0,w,28);ty.rotation.z=Math.PI/2;
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2;for(const q of[-.17,.17]){const t=box(.32,.16,.2,mats.rubber,q,Math.cos(a+q)*.98,Math.sin(a+q)*.98,w);t.rotation.x=a+q}}
  const rim=cyl(.55,.55,.72,mats.dark,0,0,0,w);rim.rotation.z=Math.PI/2;
  const hub=cyl(.18,.18,.8,mats.grey,0,0,0,w);hub.rotation.z=Math.PI/2;
  for(let i=0;i<6;i++){const s=box(.08,.1,.95,mats.grey,sx*.36,0,0,w);s.rotation.x=i/6*Math.PI}
  // fender
  const pts=[];for(let i=0;i<=6;i++){const a=.35+i/6*(Math.PI-.7);pts.push([a,1.2])}
  for(let i=0;i<6;i++){const a=(pts[i][0]+pts[i+1][0])/2;const f=box(.8,.16,.52,mats.white,sx*1.72,1.02+Math.sin(a)*1.22,z+Math.cos(a)*1.22,g);f.rotation.x=a-Math.PI/2}
  bar([sx*.9,1.2,z],[sx*1.5,1.02,z],.16,mats.dark,g)}
 box(.3,.15,1.6,mats.bronze,1.5,.95,-.05,g);box(.3,.15,1.6,mats.bronze,-1.5,.95,-.05,g);
 g.userData.wheels=wheels;return g}

export function sub(){
 const g=new T.Group(),blk=M('#141519',{roughness:.32,metalness:.55}),mat=M('#22242a',{roughness:.7,metalness:.3}),white=new T.MeshBasicMaterial({color:'#ffffff'});
 const blob=(sx,sy,sz,x,y,z,m=blk)=>{const o=mesh(new T.SphereGeometry(1,40,24),m,x,y,z,g);o.scale.set(sx,sy,sz);return o};
 const ring=(r,t,x,y,z,m=mat,p=g)=>mesh(new T.TorusGeometry(r,t,12,44),m,x,y,z,p);
 // wide rounded shell with a raised spine
 blob(2.35,.85,2.9,0,1.05,-.1);blob(1.45,.55,2.2,0,1.55,-.5,mat);
 for(const z of[-.3,-1.6]){const r=ring(.34,.09,0,2.08-(z<-1?.07:0),z,blk);r.rotation.x=Math.PI/2}
 cyl(.14,.18,.45,mat,0,2.15,-2.35,g);cyl(.2,.2,.14,blk,0,2.42,-2.35,g);
 // nose: camera window between two oval lamps
 box(3.9,1.15,.8,blk,0,.85,2.35,g);box(1.5,.9,.25,mat,0,.85,2.8,g);
 const lens=cyl(.34,.34,.2,blk,0,.85,2.96,g);lens.rotation.x=Math.PI/2;ring(.27,.06,0,.85,3.07,M('#77808c',{metalness:.9,roughness:.2}));ball(.16,mats.lens,0,.85,3.02,g);
 for(const x of[-1.5,1.5]){const hood=ring(.5,.14,x,.85,2.78,blk);hood.scale.set(1.15,.82,1);const l=mesh(new T.CircleGeometry(.46,32),M('#cfd6de',{emissive:'#9fb0c0'}),x,.85,2.8,g);l.scale.set(1.15,.82,1);for(const d of[-.17,.17])mesh(new T.CircleGeometry(.12,16),white,x+d,.85,2.82,g)}
 // four ducted thrusters
 const spin=[];for(const[x,z,r]of[[-2.75,1,.72],[2.75,1,.72],[-2.6,-2,.9],[2.6,-2,.9]]){const d=new T.Group();d.position.set(x,1.3,z);d.rotation.y=Math.sign(x)*(z>0?.55:-.45);g.add(d);
  ring(r,.2,0,0,0,blk,d);const duct=mesh(new T.CylinderGeometry(r,r,.62,36,1,true),M('#1b1c21',{roughness:.4,metalness:.5,side:T.DoubleSide}),0,0,0,d);duct.rotation.x=Math.PI/2;
  const pr=new T.Group();d.add(pr);spin.push(pr);for(let i=0;i<5;i++){const h=new T.Group();h.rotation.z=i*Math.PI*2/5;pr.add(h);box(.26,r*.82,.05,mat,0,r*.45,0,h).rotation.y=.55}ball(.2,blk,0,0,0,pr);
  bar([x*.62,1.1,z*.8],[x,1.3-r*.8,z],.22,blk,g);bar([x*.55,1.35,z*.7],[x*.9,1.55,z],.26,blk,g)}
 // twin skids with lamp caps
 for(const x of[-1.55,1.55]){const k=cyl(.33,.33,3.9,blk,x,-.05,.45,g);k.rotation.x=Math.PI/2;ball(.33,blk,x,-.05,-1.5,g);const c=mesh(new T.CircleGeometry(.24,24),M('#6c7480',{emissive:'#2a333f'}),x,-.05,2.41,g);c.scale.x=1.2;for(const z of[1.5,-.8])bar([x,0,z],[x*.75,.6,z],.14,mat,g)}
 // clear rider pod let into the deck
 seat(g,0,1.2,.75);const me=person('#b8283d',true);me.position.set(0,1.2,.8);me.scale.setScalar(.8);g.add(me);g.userData.me=me;console_(g,1.85,1.75);
 const dome=mesh(new T.SphereGeometry(1.05,32,18,0,Math.PI*2,0,Math.PI/2),M('#dff2ff',{transparent:true,opacity:.14,metalness:.4,roughness:.05,depthWrite:false}),0,1.75,.95,g);dome.scale.set(1,1.45,1.15);dome.castShadow=false;
 const rim=ring(1.1,.08,0,1.78,.95,mats.red);rim.rotation.x=Math.PI/2;rim.scale.y=1.15;
 for(const s of[-1,1]){const d=decal('DAEVOR',1.5,.3,'#f1ebe0',g);d.position.set(s*2.34,1.05,-.2);d.rotation.y=s*Math.PI/2}
 // name plate across the stern, tilted up to face the following view
 const plate=new T.Group();plate.position.set(0,1.62,-2.95);plate.rotation.y=Math.PI;g.add(plate);const tilt=new T.Group();tilt.rotation.x=-.5;plate.add(tilt);
 box(2.5,.56,.1,mats.red,0,0,0,tilt);const nm=decal('AUTONOMOUS',2.4,.46,'#ffffff',tilt);nm.position.z=.07;
 g.userData.spin=spin;return g}
