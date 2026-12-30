import {animateExpert,boulevard,cityParking} from './expertise.js'
import {addRooftops,varyFacades} from './rooftops.js'
import {addSeaLife} from './sealife.js'
import {openJunction,carLine,sideAxis,frontRoad,centre as expertCentre,axis,outward,island,coast,ramp} from './harbour.js'
import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {M,mats,mesh,box,cyl,ball,bar,tube,canvasTex,decal,person,boat,rover,sub} from './models.js';
import {buildWall,drawLoading,drawBreak,progress} from './wall.js';
import {loadWorld} from './world.js'
const AERIAL_ROUTE_HEIGHT=1.55,AERIAL_AIM_HEIGHT=.45,CAMPUS_ROTATION=.35;
const ABOUT_PAD_ANGLE=+0.25; // radians; try -0.35, then +0.35 if it moves the wrong way
const ABOUT_OFF=80;
const ABOUT_WALK_Y=1.2; // raise to lift him onto the pad, lower to sink him  
(async()=>{
await Promise.race([document.fonts.load('800 40px "Hanken Grotesk"'),new Promise(r=>setTimeout(r,800))]);
await progress(.08);
const [world,sunset]=await Promise.all([loadWorld(),new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'blender/tall-sunset.jpg')])
// Rooftop units and facade variety on the city models (full detail level only).
{
 const isFacade=m=>/^(win_|ivory_panel|white_panel)/.test(m.material?.name||'')
 const exp=world.cities.expert.levels[0].object,abo=world.cities.about.levels[0].object
 addRooftops(exp,isFacade,{count:420,unitsPerWorld:1/.19,seed:11,minHeight:20})
 addRooftops(abo,m=>/^City_white_(top|side)$/.test(m.name),{count:260,unitsPerWorld:1/.54,seed:23,minHeight:20})
 const mats=new Set();for(const r of [exp,abo])r.traverse(m=>{if(m.isMesh&&m.material&&m.material.name&&/^(win_|ivory_panel|white_panel|web_white)/.test(m.material.name))mats.add(m.material)})
 varyFacades([...mats])
}
sunset.colorSpace=T.SRGBColorSpace
sunset.mapping=T.EquirectangularReflectionMapping
const HQ={xz:[0,69],roofY:7}
const V=(x,y,z)=>new T.Vector3(x,y,z), $=id=>document.getElementById(id), PI=Math.PI;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
const small=Math.min(screen.width,screen.height)<600;R.shadowMap.enabled=true;R.shadowMap.autoUpdate=false;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.1,7000);
const SKY=new T.Color('#b5defa'),DEEP=new T.Color('#12507f');
scene.background=SKY.clone();scene.fog=new T.Fog(SKY.clone(),650,1700);
scene.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55;
const hemi=new T.HemisphereLight('#ffffff','#7a756c',.9);scene.add(hemi);
const sun=new T.DirectionalLight('#fff8f0',2.2);sun.position.set(150,220,90);sun.castShadow=true;sun.shadow.mapSize.set(small?1024:2048,small?1024:2048);
Object.assign(sun.shadow.camera,{left:-390,right:390,top:390,bottom:-390,near:20,far:900});sun.shadow.bias=-.0006;sun.shadow.normalBias=.4;scene.add(sun);
const fill=new T.DirectionalLight('#cfe6ff',.35);fill.position.set(-150,90,-120);scene.add(fill);
const violet=new T.DirectionalLight(new T.Color(.8,.5,1),0)
violet.position.set(-.3214,.117,.93969);scene.add(violet)
const deepSky=new T.Color('#031b32')
const defaultSun=new T.Color('#fff8f0'),nexusSun=new T.Color('#ffefd7'),defaultHemi=new T.Color('#ffffff'),nexusHemi=new T.Color('#a6c8eb'),defaultGround=new T.Color('#7a756c'),nexusGround=new T.Color('#55504d'),defaultFill=new T.Color('#cfe6ff'),nexusFill=new T.Color('#95b8e1');
let lightMix=0;
function dayProfile(active,dt){
 const target=active?1:0;lightMix=reduce?target:T.MathUtils.lerp(lightMix,target,1-Math.exp(-dt*5));
 sun.color.copy(defaultSun).lerp(nexusSun,lightMix);sun.intensity=T.MathUtils.lerp(2.2,2.9,lightMix);
 hemi.color.copy(defaultHemi).lerp(nexusHemi,lightMix);hemi.groundColor.copy(defaultGround).lerp(nexusGround,lightMix);hemi.intensity=T.MathUtils.lerp(.9,1.6,lightMix);
 fill.color.copy(defaultFill).lerp(nexusFill,lightMix);fill.intensity=T.MathUtils.lerp(.35,1.1,lightMix);
 R.toneMappingExposure=T.MathUtils.lerp(.92,1.05,lightMix);
}

function ring(x,y,z,r,t,m,p){const sm=r<4,o=mesh(new T.TorusGeometry(r,t,sm?6:10,sm?24:64),m,x,y,z,p);o.rotation.x=PI/2;if(sm&&p)(p.userData.fine=p.userData.fine||[]).push(o);return o}
// sky
const skyTex=canvasTex(8,512,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);[[0,'#3f8fd8'],[.4,'#7fc0f0'],[.5,'#b5defa'],[.62,'#86c2ef'],[1,'#4f94d4']].forEach(q=>g.addColorStop(...q));c.fillStyle=g;c.fillRect(0,0,W,H)});skyTex.mapping=T.EquirectangularReflectionMapping;
scene.background=skyTex;scene.backgroundIntensity=1.05;
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const puff=canvasTex(128,128,(c,W,H)=>{const g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,H)});
const clouds=new T.Group();scene.add(clouds);
for(let i=0;i<85;i++){const a=rnd()*PI*2,r=560+rnd()*520,y=110+rnd()*300,w=60+rnd()*110;
 for(let j=0;j<4;j++){const s=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,opacity:.97,depthWrite:false,fog:false,toneMapped:false}));s.position.set(Math.cos(a)*r+(rnd()-.5)*w,y+(rnd()-.5)*10,Math.sin(a)*r+(rnd()-.5)*w);s.scale.set(w*(.6+rnd()*.6),w*.36,1);clouds.add(s)}}

// one floating landmass: ground in the south, open water in the north
const BED=-60,ISLE={home:110,expert:87,offer:76};
// underwater city dome: radius and height cover the whole city; the sea gate sits on the wall facing the approach
const DOME_R=64,DOME_H=50,GATE_W=9,GATE_H=16,STATION_ANG=22*PI/180;
// gate bearing turned from the approach so it sits in front of the central tower; the submarine berth sits beside the gate
const GATE_TURN=-0.05,SUB_ANG=16*PI/180,SUB_R=55;
let seaGate=null,seaLife=null
world.ocean.envMap=skyTex
const sea=new T.Mesh(new T.PlaneGeometry(9600,9600),world.ocean)
sea.rotation.x=-PI/2;scene.add(sea)
const floor=mesh(new T.CircleGeometry(4800,96),M('#092338',{roughness:1}),0,BED,0,scene)
floor.rotation.x=-PI/2;floor.castShadow=false
// clouds drifting just above the sky city, heaped like cumulus
const low=new T.Group();scene.add(low);
const puffy=canvasTex(128,128,(c)=>{const g=c.createRadialGradient(64,64,10,64,64,63);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.62,'rgba(255,255,255,.93)');g.addColorStop(.82,'rgba(244,249,255,.45)');g.addColorStop(1,'rgba(240,247,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)});
for(let i=0;i<15;i++){const a=i/15*PI*2+rnd()*.3,r=i%3?98+rnd()*30:85+rnd()*23,y=(i%3?ABOUT_OFF+87:ABOUT_OFF+101)+rnd()*9,w=24+rnd()*18;
 for(let j=0;j<8;j++){const s=new T.Sprite(new T.SpriteMaterial({map:puffy,transparent:true,depthWrite:false,toneMapped:false,fog:false})),u=(j/7-.5),q=w*(.75-Math.abs(u)*.55)*(.85+rnd()*.3);
  s.position.set(-232+Math.cos(a)*r-Math.sin(a)*u*w*1.3,y+q*.22*(j%2),92+Math.sin(a)*r+Math.cos(a)*u*w*1.3);s.scale.set(q*1.25,q*.8,1);low.add(s)}}

await progress(0.18);
// ---------- city
const isl={home:{name:'Home',c:V(0,0,0),r:46,sub:'Daevor headquarters'},
 about:{name:'About us',off:ABOUT_OFF,c:V(-232,0,92),r:54,veh:'drone',ride:'Autonomous aerial drone'},
 offer:{name:'What we offer',c:V(224,0,-190),r:54,veh:'boat',ride:'Autonomous boat'},
 expert:{name:'Our expertise',c:expertCentre,r:54,veh:'rover',ride:'All-terrain vehicle'},
 contact:{name:'Contact us',off:-60.4,sy:1,c:V(-224,0,-182),r:54,veh:'sub',ride:'Underwater drone'}};
const TOP=.58,pick=[];
const polar=(c,a,r,y=0)=>V(c.x+Math.cos(a)*r,y,c.z+Math.sin(a)*r);
for(const[k,I]of Object.entries(isl)){
 I.in=k==='home'?PI/2:Math.atan2(-I.c.z,-I.c.x);
 I.slot=I.in+(k==='offer'?0:.62);I.pad=polar(I.c,I.in-.62,k==='home'?30:33,TOP);
 I.park=polar(I.c,I.in,k==='home'?34:36,TOP);
 I.dock=polar(I.c,I.slot,I.r-17,0);I.mouth=polar(I.c,I.slot,I.r+14,0);
}
const toward=(a,b)=>Math.atan2(b.c.z-a.c.z,b.c.x-a.c.x);
{const H=isl.home,A=toward(H,isl.about),O=toward(H,isl.offer),E=toward(H,isl.expert),C=toward(H,isl.contact),at=(a,r,y=0)=>V(Math.cos(a)*r,y,Math.sin(a)*r);

 H.pad=at(A,116,TOP);H.park=carLine(79)
 H.dock=at(O,122);H.subA=C;H.subR=125;H.slot=O
 isl.about.pad=polar(isl.about.c,isl.about.in+ABOUT_PAD_ANGLE,37,TOP)
 isl.expert.park=boulevard.at(-1).clone()
 isl.offer.dock=polar(isl.offer.c,isl.offer.in,73,0)}
for(const I of Object.values(isl)){I.off=I.off||0;I.sy=I.sy||1;I.fy=TOP*I.sy+I.off}
const road=M('#2e3035',{roughness:.85}),paint=new T.MeshBasicMaterial({color:'#f1ebe0'}),line=new T.MeshBasicMaterial({color:'#b8283d'});
// Real-looking water for the about-island falls: blue-teal, translucent, with flowing highlights.
const waterTime={value:0}
// Unlit, so the falls read the same colour from every side and do not go grey or black in shadow.
// The colour is the sea texture's average (#156770), so the water matches the sea.
const fallWater=new T.MeshBasicMaterial({color:0x2aa8b8,transparent:true,opacity:.92,depthWrite:false,side:T.DoubleSide})
fallWater.onBeforeCompile=sh=>{
  sh.uniforms.uTime=waterTime
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal=position;')
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLocal;\nuniform float uTime;').replace('#include <color_fragment>',`#include <color_fragment>
    float r=vLocal.x*.9+vLocal.z*.37;
    float flow=vLocal.y*.22+uTime*2.4;
    float streak=sin(r*11.0+sin(flow*1.3)*.8)*sin(flow*.9+r*2.3);
    float hi=smoothstep(.45,1.0,streak);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.99,1.0),hi*.25);
    diffuseColor.a*=.9+.1*hi;
  `)
}
const fallFoam=new T.MeshStandardMaterial({color:0xe9f7fb,roughness:.9,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide})
{const S=.54,seaVy=49-(TOP+ABOUT_OFF)/S-8,SPILL=12
 // Island surfaces the waterfalls must start from: rock, ring and walkways (every 6th vertex keeps the search quick).
 const surf=[],full=world.cities.about.levels[0].object
 full.traverse(o=>{
   if(!o.isMesh||['City_fall','City_foam'].includes(o.name)||/water|glass/i.test(o.material?.name||''))return
   const a=o.geometry.attributes.position
   for(let i=0;i<a.count;i+=6)surf.push([a.getX(i),a.getY(i),a.getZ(i)])
 })
 let cx=0,cz=0;for(const r of surf){cx+=r[0];cz+=r[2]};cx/=surf.length;cz/=surf.length
 const nearestSurf=(x,y,z)=>{let best=Infinity,hit=null;for(const r of surf){const d=(r[0]-x)**2+(r[1]-y)**2+(r[2]-z)**2;if(d<best){best=d;hit=r}}return hit}
 world.cities.about.traverse(o=>{
   if(!o.isMesh||!['City_fall','City_foam'].includes(o.name))return
   const a=o.geometry.attributes.position
   if(o.name==='City_foam'){
     // Splash sits on the water: its base goes to sea level and its height is squashed.
     let lo=Infinity;for(let i=0;i<a.count;i++)lo=Math.min(lo,a.getY(i))
     for(let i=0;i<a.count;i++)a.setY(i,seaVy+(a.getY(i)-lo)*.2)
   }else{
     // Each waterfall column: top pinned to the nearest island surface, leaves the edge outward in a
     // curve, then drops vertically to sea level.
     const cols=new Map()
     for(let i=0;i<a.count;i++){const k=Math.round(a.getX(i)/4)+','+Math.round(a.getZ(i)/4);if(!cols.has(k))cols.set(k,[]);cols.get(k).push(i)}
     for(const idx of cols.values()){
       let lo=Infinity,hi=-Infinity,top=idx[0]
       for(const i of idx){const y=a.getY(i);if(y<lo)lo=y;if(y>hi){hi=y;top=i}}
       const A=nearestSurf(a.getX(top),a.getY(top),a.getZ(top))||[a.getX(top),hi,a.getZ(top)]
       const ox=A[0]-cx,oz=A[2]-cz,len=Math.hypot(ox,oz)||1,dx=ox/len,dz=oz/len
       const tx=a.getX(top),tz=a.getZ(top)
       for(const i of idx){
         const t=hi-lo<1e-3?1:(a.getY(i)-lo)/(hi-lo),s=1-t
         const h=SPILL*(1-(1-s)*(1-s))          // 0 at the edge, then levels out to vertical
         a.setX(i,A[0]+(a.getX(i)-tx)+dx*h)
         a.setZ(i,A[2]+(a.getZ(i)-tz)+dz*h)
         a.setY(i,seaVy+t*(A[1]-seaVy))
       }
     }
   }
   o.material=o.name==='City_foam'?fallFoam:fallWater
   a.needsUpdate=true
   o.geometry.computeBoundingSphere()
   o.geometry.computeBoundingBox()
 })}

let hqSign
const guides={}
const LINES={home:'Daevor headquarters.',about:'The people and thinking behind Daevor.',offer:'Innovative, custom-built solutions, engineered with precision.',expert:'From intelligence to hardware, we engineer it end to end.',contact:'Got a limit to break? Let\u2019s talk.'};
function label(k,y){const h=k==='home',b=document.createElement(h?'div':'button');b.className=h?'tag brand':'tag';if(h)b.hidden=true;else{b.innerHTML=`<span>${isl[k].name}</span><small>${LINES[k]}</small>`;b.dataset.k=k;b.onclick=()=>lookAt_(k)}$('tags').appendChild(b);isl[k].tag={b,p:V(isl[k].c.x,y,isl[k].c.z)}}
for(const[k,I]of Object.entries(isl)){

 const at=new T.Group();at.position.copy(I.c);scene.add(at);I.at=at
 const city=world.cities[k];at.add(city);if(k==="expert")city.rotation.y=outward;if(k==="contact")city.rotation.y=0.9
 at.position.y=({home:1.26*.46,offer:.34,expert:.065})[k]??I.fy
 if(k==='contact')at.position.y=BED+.1
 city.traverse(o=>{if(o.isMesh){o.userData.k=k;pick.push(o)}})
 label(k,I.fy+({about:77,home:55,expert:57,offer:51,contact:54})[k])
 if(k==='home'){
  // Leave the original canal open. No rectangular platform beneath the island.
  hqSign=new T.Group();hqSign.position.set(HQ.xz[0],HQ.roofY+4.2,HQ.xz[1]);at.add(hqSign);
  const tex=canvasTex(2048,720,()=>{}),draw=()=>{const c=tex.image.getContext('2d');c.fillStyle='#17181b';c.fillRect(0,0,2048,720);c.fillStyle='#bc1f2d';c.fillRect(0,0,2048,34);c.fillRect(0,686,2048,34);
   c.textBaseline='middle';c.textAlign='left';let size=250,w;const name='DAEVOR AI PVT LTD';do{c.font=`800 ${size}px "Hanken Grotesk",sans-serif`;w=c.measureText(name).width;size-=4}while(w>1900);
   const x=(2048-w)/2;c.fillStyle='#f1efea';c.fillText(name,x,285);c.fillStyle='#e0303f';c.fillText('D',x,285);
   c.fillStyle='#f1efea';c.textAlign='center';c.font='600 112px "Hanken Grotesk",sans-serif';c.fillText('Designed to defy limits',1024,525);c.fillStyle='#bc1f2d';c.fillRect(724,412,600,10);tex.needsUpdate=true};
  draw();document.fonts.load('800 40px "Hanken Grotesk"').then(draw);tex.anisotropy=8;
  const face=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false});
  box(26,9.2,1.0,mats.dark,0,0,0,hqSign);
  box(26.4,.35,1.25,mats.white,0,4.75,0,hqSign);box(26.4,.35,1.25,mats.white,0,-4.75,0,hqSign);
  for(const side of[1,-1]){const q=mesh(new T.PlaneGeometry(25.6,9),face,0,0,side*.52,hqSign);if(side<0)q.rotation.y=PI;q.castShadow=false}

 for(const x of [-9,9])box(.6,8,.6,mats.dark,x,3.6,69,at)
 box(34,1.1,9,mats.white,0,-.6,69,at)
 }
}
await progress(.45)
function pier(I,p,inner,width,y){
 const delta=p.clone().sub(I.c).setY(0),len=delta.length()-inner
 const g=new T.Group();scene.add(g);g.position.copy(I.c);g.rotation.y=Math.atan2(delta.x,delta.z)
 box(width,1.6,len,mats.white,0,y-.82,inner+len/2,g)
 box(width-.55,.08,len,road,0,y,inner+len/2,g)
 for(const x of [-1,1])box(.16,.1,len,paint,x*(width/2-.6),y+.06,inner+len/2,g)
 if(I===isl.about)return
 for(let z=inner+6;z<delta.length();z+=14)cyl(1,1.4,9,mats.dark,0,y-5,z,g)
}
const GATE_A=isl.contact.in+GATE_TURN
const subSpot=k=>k==='home'?polar(isl.home.c,isl.home.subA,125,.12):
 k==='offer'?polar(isl.offer.c,PI,72,.08):
 k==='contact'?polar(isl.contact.c,GATE_A+SUB_ANG,SUB_R,BED+4):k==='expert'?island(-361,530,0).setY(.08):polar(isl[k].c,PI,94,.08)
isl.expert.dock=island(-362,616,0).setY(0)
const berths=[]
function berth(k,v,p,y,angle,scale=1){
 const bay=world.bays[v].clone()
 bay.scale.setScalar(scale);bay.rotation.y=angle
 bay.position.copy(p);bay.position.y=y;scene.add(bay)
 berths.push({k,v,angle,p:p.clone()})
}
// Scale each vehicle with its berth, keeping hulls and rotor tips clear.
const sizes={boat:.62,sub:.62,drone:.61,rover:.39}
for(const [key,f] of Object.entries(world.fleet))f.scale.setScalar(sizes[key])
for(const k of ['home','about','expert','offer']){
 const I=isl[k],onSite=k==='expert'
 const angle=p=>Math.atan2(p.x-I.c.x,p.z-I.c.z)
 if(k==='offer')I.pad=polar(I.c,I.in-.65,65,TOP)
 if(onSite)I.pad=island(-136,360,2.07)
 const padBase=onSite?I.pad.y+.4:I.fy-.32
 if(!onSite&&k!=='about')pier(I,I.pad.clone().lerp(I.c,4/I.pad.distanceTo(I.c)),k==='home'?78:k==='about'?50:49,3,I.fy-.25)
 I.pad.y=padBase+(1.34+1.30)*sizes.drone
 const helipadScale=k==='about'?sizes.drone*1.6:sizes.drone
berth(k,'drone',I.pad,padBase,onSite?outward:angle(I.pad)+PI,helipadScale)
 if(onSite){
   cityParking(scene,I.park,M)
   berth(k,'rover',I.park,I.park.y,outward,sizes.rover)
 }else if(k==='home'){
   const p=I.park,heading=Math.atan2(axis.x,axis.z)+(onSite?PI:0)
   // A tapered lay-by shares the viaduct deck instead of blocking the centre.
   const verts=[]
   for(const [a,b] of [[-2.8,3.2],[3.2,13.4]]){
     const corners=[]
     for(const d of [a,b]){
       const q=ramp((onSite?200-d:79+d))
       for(const w of [.92,d>10?1.05:6.04])corners.push(q.clone().addScaledVector(sideAxis,w).add(V(0,-.008,0)))
     }
     for(const i of [0,1,2,1,3,2])verts.push(...corners[i].toArray())
     for(const [i,j] of [[1,3],[0,1],[2,3]]){
       const A=corners[i],B=corners[j],C=A.clone().add(V(0,-.23,0)),D=B.clone().add(V(0,-.23,0))
       for(const pt of [A,B,C,C,B,D])verts.push(...pt.toArray())
     }
   }
   const apron=new T.BufferGeometry()
   apron.setAttribute('position',new T.Float32BufferAttribute(verts,3));apron.computeVertexNormals()
   scene.add(new T.Mesh(apron,M('#999ca0',{side:T.DoubleSide})))
   cyl(.34,.51,p.y+1,mats.grey,p.x,(p.y-1)/2,p.z,scene)
   berth(k,'rover',p,p.y,heading,sizes.rover)
 }
 if(k!=='about')for(const v of ['boat','sub']){
   const p=v==='boat'?I.dock:subSpot(k)
   if(!onSite){
     const end=p.clone().lerp(I.c,6/p.distanceTo(I.c))
     pier(I,end,k==='home'?70:48,2.8,.30)
   }
   berth(k,v,p,v==='boat'?(onSite?.405:.30):1.36,onSite?coast:angle(p),sizes[v]*(v==='boat'?1:1.25))
 }
}
berth('contact','sub',subSpot('contact'),BED+4,PI/2-GATE_A+PI/2-0.3,1.25*sizes.sub)
// glass dome over the underwater city, with a two-panel sea gate on the wall facing the approach
{const c=isl.contact.c,dir=GATE_A
 const glass=new T.MeshStandardMaterial({color:0xbfeaff,transparent:true,opacity:.2,roughness:.05,metalness:0,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.2})
 const dome=new T.Mesh(new T.SphereGeometry(DOME_R,72,36,0,PI*2,0,PI/2),glass)
 dome.scale.y=DOME_H/DOME_R;dome.position.set(c.x,BED,c.z);dome.renderOrder=2;scene.add(dome)
 const rib=new T.MeshStandardMaterial({color:0xe8f6ff,roughness:.3,metalness:.2,transparent:true,opacity:.6})
 const ring=(hf,rad)=>{const t=new T.Mesh(new T.TorusGeometry(rad,.35,6,96),rib);t.rotation.x=PI/2;t.position.set(c.x,BED+hf*DOME_H,c.z);scene.add(t)}
 ring(0,DOME_R-.2);for(const hf of [.3,.6])ring(hf,DOME_R*Math.sqrt(1-hf*hf))
 const gateC=polar(c,dir,DOME_R,BED)
 const tan=V(-Math.sin(dir),0,Math.cos(dir))          // direction along the wall
 const yaw=Math.atan2(-tan.z,tan.x)                    // rotates a box so its width runs along the wall
 // circular glass gate: a transparent disc in a round frame, facing outward along the wall
 const gateY=BED+GATE_W+1                                  // centre height: the bottom of the circle sits just above the seabed
 const gateRot=Math.atan2(Math.cos(dir),Math.sin(dir))     // turns a circle lying in the XY plane to face outward along the wall
 const gateGlass=new T.MeshStandardMaterial({color:0xbfeaff,transparent:true,opacity:.22,roughness:.05,metalness:0,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.2})
 const disc=new T.Mesh(new T.CircleGeometry(GATE_W,48),gateGlass)
 disc.rotation.y=gateRot;disc.position.set(gateC.x,gateY,gateC.z);disc.renderOrder=2;scene.add(disc)
 const hoop=new T.Mesh(new T.TorusGeometry(GATE_W,.6,8,64),rib)
 hoop.rotation.y=gateRot;hoop.position.set(gateC.x,gateY,gateC.z);scene.add(hoop)
 seaGate={disc,gateC,gateY,open:0}
// 7 coral rocks and a reduced swarm of fish outside the dome
 {const fishSources=[],found={rock:null}
 world.cities.contact.levels[0].object.traverse(o=>{
   if(!o.isInstancedMesh)return
   if(o.name.startsWith('Fish'))fishSources.push(o)
   if(o.name==='Particles')found.rock=o
 })
 seaLife=addSeaLife(scene,{centre:c,bed:BED,domeR:DOME_R,fishSources,rockSource:found.rock,rockCount:7,swarm:40})
 // the fish now swim outside, so hide the copies inside the dome (both LOD levels)
 for(const lod of world.cities.contact.levels)lod.object.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('Fish'))o.count=0})}
}
scene.add(world.auv)
for(const [x,c] of [[-4.536,[1,.8,.7]],[8.424,[.6,.85,1]]]){
 const light=new T.PointLight(new T.Color(...c),3500*.51*.51/(4*PI),45)
 light.position.set(-224+(x-9)*.51,BED+37*.51,-182+100*.51)
 scene.add(light)
}
const updateDistrict=animateExpert(world.cities.expert)
openJunction(world.cities.expert)
scene.add(frontRoad(world))
await progress(0.62);
// ---------- vehicles

const fleet=world.fleet
const size={drone:11,boat:16,rover:7.5,sub:12};
for(const f of Object.values(fleet))scene.add(f);
const foam=[];for(let i=0;i<60;i++){const f=mesh(new T.CircleGeometry(.7,10),new T.MeshBasicMaterial({color:'#fbf8f2',transparent:true,opacity:0,depthWrite:false}),0,.15,0,scene);f.rotation.x=-PI/2;f.castShadow=false;foam.push({f,life:0})}
let foamI=0,foamT=0;
const head=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const parked=berths.map(b=>{
 const copy=fleet[b.v].clone()
 copy.position.copy(b.p)

 if(b.v==='rover')copy.position.y+=.018
 copy.rotation.y=b.angle;scene.add(copy)
 return {...b,copy}
})
function parkAll(){
 for(const f of Object.values(fleet))f.visible=false
 for(const b of parked)b.copy.visible=true
}
parkAll()
// ---------- routes
// ---------- routes
const NAMES={drone:'Drone taxi',boat:'Speedboat',rover:'Aurelia X-7',sub:'Nereid submarine'};
// which vehicle links two places: air islands by drone, the underwater city by underwater drone, the two sea-level districts by boat
// the sea gate opens while a submarine is passing through it and closes again behind it
function updateSeaGate(dt){
 if(!seaGate)return
 const near=trip&&trip.v==='sub'&&fleet.sub.position.distanceTo(seaGate.gateC)<38
 seaGate.open+=((near?1:0)-seaGate.open)*(1-Math.exp(-dt*2.5))
 seaGate.disc.position.y=seaGate.gateY-(2*GATE_W+2)*seaGate.open
}
function vehFor(a,b){if(a==='home')return isl[b].veh;if(b==='home')return isl[a].veh;const has=k=>a===k||b===k;return has('about')?'drone':has('contact')?'sub':'boat'}
const spot=(k,v)=>{const I=isl[k];return v==='drone'?I.pad.clone():v==='rover'?I.park.clone().add(V(0,.018,0)):v==='sub'?subSpot(k).clone():I.dock.clone()};
function route(from,to,v){
 const a=spot(from,v),b=spot(to,v),has=k=>from===k||to===k;
 if(v==='rover'){
   const road=Array.from({length:34},(_,i)=>carLine(79+131*i/33).add(V(0,.05,0)))
   road.push(...boulevard.map(p=>p.clone().add(V(0,.045,0))))
   return from==='home'?road:road.reverse()
 }
 if(v==='boat'){
   if(has('home'))return [a,b]
   const leave=(k,p)=>p.clone().addScaledVector(k==='expert'?V(Math.sin(coast),0,Math.cos(coast)):p.clone().sub(isl[k].c).normalize(),32)
   return [a,leave(from,a),leave(to,b),b]
 }
if(v==='drone'&&has('expert')){
   const top=new T.Box3().setFromObject(world.cities.expert).max.y+6
   const high=Math.max(top,a.y+14,b.y+30)
   // Cruise high, then bank down in one smooth arc that lands tangentially on the pad.
   // Height follows an ease-out curve (1-(1-u)^2) of the distance to the pad: flat at cruise height,
   // then a rounded descent that stays above the elevated road and steepens toward the pad.
   const GLIDE=90
   const inbound=a.clone().sub(b).setY(0).normalize()
   const arc=u=>b.clone().addScaledVector(inbound,GLIDE*u).setY(b.y+(high-b.y)*(1-(1-u)*(1-u)))
   return [a,a.clone().lerp(b,.25).setY(high),a.clone().lerp(b,.6).setY(high),arc(1),arc(.75),arc(.5),arc(.3),arc(.15),arc(.05),b]
}
 if(v==='drone'){const p=(f,up)=>a.clone().lerp(b,f).setY(a.y+(b.y-a.y)*f+up);
  return[a,...(from==='home'?[a.clone().add(V(0,25,0)),p(.08,35)]:[p(.03,18)]),p(.18,32),p(.4,38),p(.65,38),p(.85,33),...(to==='home'?[p(.92,35),b.clone().add(V(0,25,0))]:[a.clone().lerp(b,.97).setY(b.y+22)]),b]}
 // Move clear of each gantry before diving or turning.
 // Move clear of each gantry before diving or turning.
const exit=(p,k)=>p.clone().addScaledVector(k==='expert'?V(Math.sin(coast),0,Math.cos(coast)):p.clone().sub(isl[k].c).setY(0).normalize(),26)
// the gate on the dome wall: the submarine comes in from behind it and leaves the same way
const gateOut=polar(isl.contact.c,GATE_A,DOME_R+30,BED+4),gateIn=polar(isl.contact.c,GATE_A,DOME_R,BED+4),gateBack=polar(isl.contact.c,GATE_A,DOME_R-8,BED+4)
const leaving=from==='contact'&&v==='sub',arriving=to==='contact'&&v==='sub'
const u=leaving?gateOut.clone():exit(a,from),w=arriving?gateOut.clone():exit(b,to)
// depth eases in at the surface and eases out at the seabed, so the dive and the parking are both smooth
const ease=t=>t*t*(3-2*t)
const top=from==='contact'?a.y:-6 // leaving Contact: rise gradually from the seabed; otherwise dive just below the surface
const depth=t=>top+(b.y-top)*ease(t)
const pts=[a,...(leaving?[gateBack.clone().setY(BED+4),gateIn.clone().setY(BED+4)]:[]),u.clone().setY(top)]
for(const t of [.2,.4,.6,.8])pts.push(u.clone().lerp(w,t).setY(depth(t)))
pts.push(w.clone().setY(b.y),...(arriving?[gateIn.clone().setY(BED+4),gateBack.clone().setY(BED+4)]:[]),b)
return pts
}
// the visitor, walking to the vehicle
// walkways from each boarding island's ground down to its submarine station, so visitors walk to the submarine on a deck
{const deckMat=new T.MeshStandardMaterial({color:0xdfe6ea,roughness:.55,metalness:.15}),WALK_LEN=14
 for(const k of ['home','offer','expert','contact']){
  const I=isl[k],S=subSpot(k).clone()
  const inw=V(I.c.x-S.x,0,I.c.z-S.z).normalize()
  const G=S.clone().addScaledVector(inw,WALK_LEN);G.y=I.fy           // ground end of the deck
  const d=S.clone().sub(G),hl=Math.hypot(d.x,d.z),dh=d.y
  const deck=new T.Mesh(new T.BoxGeometry(3.4,.5,Math.hypot(hl,dh)),deckMat)
  deck.rotation.order='YXZ';deck.rotation.y=Math.atan2(d.x,d.z);deck.rotation.x=-Math.atan2(dh,hl)
  deck.position.copy(G).add(S).multiplyScalar(.5);deck.position.y-=.25   // the top surface follows the line from ground to station
  scene.add(deck)
 }}
const walker=person('#b8283d');walker.scale.setScalar(.8);walker.visible=false;scene.add(walker);

// ---------- state + camera
let explored=false,look_=false,focus=null,intro=.55,entering=false;
let at='home',trip=null,yaw=0,pitch=.34,zoom=1,ready=false,arriveT=0;
const look=V(0,8,0),camPos=V(0,300,420);
const TABS=['home','about','offer','expert','contact'];
for(const k of TABS){const b=document.createElement('button');b.textContent=isl[k].name;b.dataset.k=k;b.onclick=()=>travel(k);$('nav').appendChild(b)}
// look_: the text is put away and you are free to look around. focus: the island being looked at, or null for the whole city
function show(){ui();reframe()}
function lookAt_(k){if(look_&&focus===k)return;look_=true;focus=k;yaw=0;pitch=.34;zoom=1;show()}
function rest(){look_=at==='home'&&explored;focus=null;yaw=0;pitch=at==='home'?.34:.3;zoom=1}
function ui(){pageFit=null;
 const active=trip?trip.next||trip.to:at;document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.k===active));
 $('views').hidden=!trip;$('tags').hidden=!!trip||!look_||!!focus;
 const home=!trip&&at==='home';$('hero').hidden=!home||look_;$('foot').hidden=!home||!!focus;
 $('hint').hidden=!trip&&!look_;
 $('hint').textContent=trip?trip.calling?`Calling the ${trip.ride.toLowerCase()} to ${at==='home'?'headquarters':isl[at].name}…`:`${trip.ride} to ${isl[trip.to].name}${trip.next?', then on to '+isl[trip.next].name:''} · drag to look around`:focus?'Drag to turn · pinch or scroll to zoom':'Drag to turn · tap an island to look closer';
 $('zoom').hidden=!!trip||!look_;
 $('card').hidden=!!trip||!look_||(at==='home'&&!focus);
 $('cname').textContent=focus?(focus==='home'?'Daevor headquarters':isl[focus].name):'Whole city';
 $('cline').textContent=focus&&focus!=='home'?LINES[focus]:'';$('cline').hidden=!$('cline').textContent;
 $('binfo').hidden=at==='home'||(!!focus&&focus!==at);$('bgo').hidden=!focus||focus===at;$('bgo').textContent=focus==='home'?'Ride back home':'Travel there';
 $('bcity').hidden=!focus;$('bhome').hidden=at==='home'||focus!==at;
 $('panel').hidden=!!trip||at==='home'||look_;
 document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!=='p-'+at);
}
let jumped=false;
function jump(to){walker.visible=false;trip=null;at=to;rest();arriveT=0;parkAll(to);for(const o of foam)o.life=0;jumped=true;show()}
function start(to,next){
 const from=at,v=vehFor(from,to),called=false,flyCity=v==='drone'&&(from==='expert'||to==='expert');
 parkAll();for(const b of parked)if(b.v===v&&(b.k===from||b.k===to))b.copy.visible=false;const f=fleet[v];f.visible=true;
 const pts=route(from,to,v),curve=pts.length===2?new T.LineCurve3(...pts):new T.CatmullRomCurve3(pts,false,'centripetal');
 const dur=T.MathUtils.clamp(curve.getLength()/45,6,13),pre=called?2.6:1.4;
 const tan=curve.getTangentAt(.02),I=isl[from],inward=V(I.c.x-pts[0].x,0,I.c.z-pts[0].z);if(inward.lengthSq()<1)inward.set(0,0,1);inward.normalize();
 f.position.copy(pts[0]);f.rotation.set(0,head(pts[0],pts[pts.length-1]),0);if(Math.hypot(tan.x,tan.z)>.3)f.rotation.y=Math.atan2(tan.x,tan.z);
 if(f.userData.me)f.userData.me.visible=false;
 // a vehicle that is called in drops from the sky, surfaces or pulls up from the open water
 const comes=called?pts[0].clone().add(v==='drone'?V(0,34,0):v==='sub'?V(0,-22,0):inward.clone().multiplyScalar(-34)):null;
 const wy=v==='boat'?I.fy-.18:v==='drone'&&from==='about'?I.fy+ABOUT_WALK_Y:I.fy,stand=pts[0].clone().addScaledVector(inward,3).setY(wy),door=pts[0].clone().addScaledVector(inward,14).setY(wy);
 // submarine: the visitor walks the deck from the ground to the station (the stand point is 3 of the 14 units short of it)
 if(v==='sub')stand.setY(I.fy+(pts[0].y-I.fy)*11/14);
 look_=false;focus=null;trip={to,next,v,curve,t:-pre/dur,dur,pre,comes,dock:pts[0].clone(),stand,door,calling:called,ride:NAMES[v],fly:flyCity};yaw=(flyCity||v==='sub')?0:.7;pitch=flyCity?.45:.3;zoom=1;ui()}
function travel(to){
 if(!ready)return;if(trip){jump(to);return}if(to===at){rest();look_=false;explored=at==='home'?false:explored;show();return}
 // air and deep water don't meet: that one pair changes vehicle at headquarters
 const air=(at==='about'&&to==='contact')||(at==='contact'&&to==='about');
 if(air)start('home',to);else start(to)}
function arrive(){const{to,v,curve,next}=trip;walker.visible=false;fleet[v].position.copy(curve.getPointAt(1));if(fleet[v].userData.me)fleet[v].userData.me.visible=false;const seat=fleet[v].getObjectByName('seat');if(seat)seat.visible=true;if(v==='drone'){fleet[v].rotation.x=0;fleet[v].rotation.z=0;}trip=null;at=to;parkAll();rest();arriveT=0;if(next){start(next);return}show()}
$('skip').onclick=()=>{if(trip)jump(trip.next||trip.to)};
$('back').onclick=()=>travel('home');
$('explore').onclick=()=>{explored=true;rest();show()};
$('around').onclick=()=>lookAt_(at);
$('binfo').onclick=()=>{look_=false;focus=null;yaw=0;zoom=1;pitch=.3;show()};
$('bgo').onclick=()=>travel(focus);$('bhome').onclick=()=>travel('home');
$('bcity').onclick=()=>{focus=null;yaw=0;zoom=1;pitch=.34;show()};
const zmin=()=>look_?(focus==='home'?.21:.08):.5,zmax=()=>look_?2.2:1.8,setZoom=z=>zoom=T.MathUtils.clamp(z,zmin(),zmax());
$('zin').onclick=()=>setZoom(zoom*.78);$('zout').onclick=()=>setZoom(zoom*1.28);
$('talk').onclick=()=>travel('contact');
let drag=null,moved=0;const ptr=new Map();let pinch=0;
$('c').addEventListener('pointerdown',e=>{ptr.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];moved=0;$('c').setPointerCapture(e.pointerId)});
$('c').addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;ptr.set(e.pointerId,[e.clientX,e.clientY]);
 if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)setZoom(zoom*pinch/d);pinch=d;moved=99;return}
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];moved+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.006;pitch=T.MathUtils.clamp(pitch+dy*.004,.08,1.2)});
const ray=new T.Raycaster();
const blenderXY=p=>{const v=new T.Vector3(p.x-centre.x,0,p.z-centre.z).applyAxisAngle(new T.Vector3(0,1,0),-outward).divideScalar(.19);return{x:+(v.x+10).toFixed(1),y:+(409-v.z).toFixed(1)}}
$('c').addEventListener('click',e=>{if(!e.shiftKey)return;ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1),cam);const h=ray.intersectObjects(pick,false)[0];if(h&&h.object.userData.k==='expert')console.log('EXPERT PAD',JSON.stringify(blenderXY(h.point)))})
const up=e=>{ptr.delete(e.pointerId);pinch=0;if(moved<8&&ready&&!trip&&look_){ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1),cam);const h=ray.intersectObjects(pick,false)[0];if(h)lookAt_(h.object.userData.k)}};
$('c').addEventListener('pointerup',up);$('c').addEventListener('pointercancel',up);
$('c').addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*(1+e.deltaY*.001))},{passive:false});
// ---------- framing: everything is measured from the real screen, header and panel
let W=1,H=1,homeFit=null,pageFit=null,area=null;const off=[0,0],probe=new T.PerspectiveCamera();
function freeArea(){const top=document.querySelector('header').getBoundingClientRect().bottom;let l=0,r=W,b=H;
 if(!$('panel').hidden){const p=$('panel');const w=p.offsetWidth,h=p.offsetHeight;if(p.offsetLeft>W*.3&&p.offsetLeft+w>=W-2)r=W-w;else b=H-h}
 else b=H-document.querySelector('.bottom').offsetHeight-16;
 let t=top;if(!$('hero').hidden){const h=$('hero').getBoundingClientRect();if(h.right<W*.55)l=h.right;else t=h.bottom}
 return{l:l+8,r:r-8,t:t+8,b:Math.max(b-4,t+90)}}
function frame(aim,yw,ph,fov,d,pts){probe.fov=fov;probe.aspect=W/H;probe.near=1;probe.far=9000;probe.updateProjectionMatrix();
 probe.position.set(Math.sin(yw)*Math.cos(ph),Math.sin(ph),Math.cos(yw)*Math.cos(ph)).multiplyScalar(d).add(aim);probe.lookAt(aim);probe.updateMatrixWorld();
 let a=1e9,b=-1e9,c=1e9,e=-1e9;for(const p of pts){const q=p.clone().project(probe),x=(q.x+1)/2*W,y=(1-q.y)/2*H;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);e=Math.max(e,y)}
 return{w:b-a,h:e-c,cx:(a+b)/2,cy:(c+e)/2}}
function fit(aim,yw,ph,fov,pts,A){let lo=60,hi=5000;for(let i=0;i<22;i++){const d=(lo+hi)/2,f=frame(aim,yw,ph,fov,d,pts);f.w<=A.r-A.l&&f.h<=A.b-A.t?hi=d:lo=d}
 return{d:hi,...frame(aim,yw,ph,fov,hi,pts)}}
function outline(k){const I=isl[k],R=k==='home'?121:k==='about'?66:ISLE[k]||I.r+26,y=I.fy,o=[];
 for(let i=0;i<8;i++){const a=i*PI/4;o.push(V(I.c.x+Math.cos(a)*R,y,I.c.z+Math.sin(a)*R));o.push(V(I.c.x+Math.cos(a)*R*.4,k==='contact'?14:y+(k==='home'?50:k==='about'?72:66),I.c.z+Math.sin(a)*R*.4))}
 return o}
const centre=V(-4,0,-26),HQAIM=V(HQ.xz[0],HQ.roofY*.6,HQ.xz[1]);
function reframe(){const tall=W<H,fov=tall?56:42,ph=tall?.52:.32,A=freeArea(),pts=Object.keys(isl).flatMap(outline);
 // turn the map if that lets the islands appear larger on this shape of screen
 let best=null;for(const yw of[0,PI/2,-PI/2]){const f=fit(centre,yw,ph,fov,pts,A);if(!best||f.d<best.d*(yw?.86:1))best={...f,yw}}
 const roomy=best.h<(A.b-A.t)*.8;
 homeFit={...best,ph,fov,tx:(A.l+A.r)/2,ty:A.t+(A.b-A.t)*(roomy?.57:.5)};area=A;
 if(hqSign&&$('panel').hidden)hqSign.rotation.y=focus==='home'||(!look_&&at==='home')?CAMPUS_ROTATION+.28:best.yw;
 pageFit=null}
function framePage(k){const A=freeArea(),I=isl[k],deep=k==='contact',fov=W<H?56:46,ph=deep?.205:k==='home'?.55:k==='about'?.32:k==='expert'?.135:.42,yw=k==='home'?CAMPUS_ROTATION+.28:k==='expert'?outward+.44:Math.atan2(Math.cos(I.in),Math.sin(I.in))+(deep?.15:.35);
 const aim=V(I.c.x,I.fy+(deep?18:k==='home'?8:k==='about'?15:22),I.c.z),R=(deep?75:k==='home'?111+8:ISLE[k]||I.r+26),pts=[];
 for(let i=0;i<8;i++){const a=i*PI/4;pts.push(V(I.c.x+Math.cos(a)*R,I.fy,I.c.z+Math.sin(a)*R));pts.push(V(I.c.x+Math.cos(a)*R*.35,I.fy+(deep?49:k==='home'?50:k==='about'?86:58),I.c.z+Math.sin(a)*R*.35))}
 if(k==='about'){pts.splice(0,pts.length,...outline(k));A.l+=9;A.r-=9;A.t+=7;A.b-=8;}
 if(k==='expert'){
    aim.copy(island(-6,412,92))
    const d=Math.max(127,115*H/(A.b-A.t),114*H/(A.r-A.l))
    return {k,d,aim,yw,ph,fov:40,cx:W/2,cy:H/2,tx:(A.l+A.r)/2,ty:(A.t+A.b)/2}
 }
 let f=fit(aim,yw,ph,fov,pts,A);
 // the underwater city must be viewed from below the surface
 if(deep){const d=Math.max(162,f.d);f={d,...frame(aim,yw,ph,fov,d,pts)}}
 return{k,d:f.d,cx:f.cx,cy:f.cy,aim,yw,ph,fov,tx:(A.l+A.r)/2,ty:(A.t+A.b)/2}}
// Performance: render at a pixel budget, not at the full screen size. Big or high-DPI windows cost many times
// more fill than small ones, so the resolution is capped by total pixels and then trimmed by measured frame time.
const SHARP=/[?&]sharp/.test(location.search),PXMAX=SHARP?1e9:4.5e6,PRMIN=SHARP?1:.85;let qual=1,curPR=0,renderW=0,renderH=0;
function setRes(){const pr=Math.max(PRMIN,Math.min(devicePixelRatio,W*H<600000?1.75:1.5,Math.sqrt(PXMAX/(W*H)))*qual);
 if(Math.abs(pr-curPR)<.01&&renderW===W&&renderH===H)return;curPR=pr;renderW=W;renderH=H;R.setPixelRatio(pr);R.setSize(W,H,false);R.shadowMap.needsUpdate=true}
function resize(){W=innerWidth;H=innerHeight;document.documentElement.style.setProperty('--head',document.querySelector('header').offsetHeight+'px');setRes();cam.aspect=W/H;cam.updateProjectionMatrix();if(typeof ui==='function'){reframe();jumped=true}}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250));

const clock=new T.Clock();let time=0;
function step(dt){
 time+=dt;if(entering)intro*=Math.exp(-dt*1.7);world.ocean.normalMap.offset.set(time*.023,time*.014);for(const c of clouds.children)c.visible=c.position.distanceTo(cam.position)>Math.max(560,cam.position.length()*.8);
 const want=V(),aim=V();let snap=1-Math.exp(-dt*4),fov=50,goal=[0,0];
 if(trip){
  trip.t+=dt/trip.dur;const v=trip.v,f=fleet[v];
  if(trip.t<=0){const q=T.MathUtils.clamp(1+trip.t*trip.dur/trip.pre,0,1),ease=x=>x*x*(3-2*x);
   if(trip.comes)f.position.lerpVectors(trip.comes,trip.dock,ease(Math.min(1,q/.62)));
   const w=T.MathUtils.clamp((q-(trip.comes?.5:.1))/(trip.comes?.48:.85),0,1);walker.visible=true;walker.position.lerpVectors(trip.door,trip.stand,ease(w));walker.position.y+=Math.abs(Math.sin(time*9))*(w<1?.12:0);
   walker.rotation.y=head(walker.position,trip.dock);{const L=walker.userData,sw=w<1?Math.sin(time*9)*.7:0;if(L.legs){L.legs[0].rotation.x=sw;L.legs[1].rotation.x=-sw;L.arms[0].rotation.x=-sw*.8;L.arms[1].rotation.x=sw*.8}}}
  else{walker.visible=false;if(trip.calling){trip.calling=false;ui()}}
  if(trip.t>0){const x=Math.min(1,trip.t),u=x*x*(3-2*x)*.6+x*.4,p=trip.curve.getPointAt(u),d=trip.curve.getTangentAt(Math.min(.999,Math.max(.001,u)));
   f.position.copy(p);const h=Math.hypot(d.x,d.z);
   if(h>.25){const ty=Math.atan2(d.x,d.z),dy=Math.atan2(Math.sin(ty-f.rotation.y),Math.cos(ty-f.rotation.y));f.rotation.y+=dy*Math.min(1,dt*(v==='sub'?1.5:5));f.rotation.z=T.MathUtils.lerp(f.rotation.z,v==='rover'?0:T.MathUtils.clamp(-dy*.5,-.16,.16),dt*3)}
   if(v==='drone'){const flight=T.MathUtils.smoothstep(x,0,.08)*(1-T.MathUtils.smoothstep(x,.92,1));f.rotation.z*=flight;}
   f.rotation.order='YXZ';f.rotation.x=v==='rover'?-Math.atan2(d.y,h):v==='sub'?-Math.atan2(d.y,h)*.5:v==='drone'?.085*T.MathUtils.smoothstep(x,0,.10)*(1-T.MathUtils.smoothstep(x,.88,1)):Math.sin(time*3)*.012;
   if(v==='boat'){f.position.y=Math.sin(time*2.6)*.08;foamT+=dt;if(foamT>.07){foamT=0;for(const s of[-1,1]){const o=foam[foamI++%60];o.life=1;o.f.position.set(s*1.3,.12,-4.1).applyAxisAngle(V(0,1,0),f.rotation.y).add(V(f.position.x,0,f.position.z));o.f.userData.s=1}}}
   
  }
  const yw=f.rotation.y;
  if(f.userData.me)f.userData.me.visible=trip.t>-.02;{const d=size[v]*zoom*T.MathUtils.clamp(.95/cam.aspect,1,1.8)*(trip.fly?1.8:1),ph=pitch,a=yw+PI+yaw;
   aim.copy(f.position).add(V(0,v==='drone'?AERIAL_AIM_HEIGHT:v==='rover'?.6:1.0,0));want.set(Math.sin(a)*Math.cos(ph),Math.sin(ph),Math.cos(a)*Math.cos(ph)).multiplyScalar(d).add(aim);
   if(v==='sub'){const s=T.MathUtils.smoothstep(f.position.y,-8,1);want.y=T.MathUtils.lerp(Math.min(want.y,-1.2),Math.max(want.y,2.2),s)}
   if(v!=='sub')want.y=Math.max(want.y,2.2);snap=1-Math.exp(-dt*7)}
  if(trip.t>=1.08)arrive();
 }else if(look_&&!focus){
  const F=homeFit,d=F.d*zoom*(1+intro),a=F.yw+yaw+(reduce||look_?0:Math.sin(time*.05)*.05),ph=T.MathUtils.clamp(F.ph+pitch-.34,look_?.1:.2,1.35);
  aim.copy(centre).lerp(HQAIM,1-T.MathUtils.smoothstep(zoom,.08,.5));want.set(Math.sin(a)*Math.cos(ph),Math.sin(ph),Math.cos(a)*Math.cos(ph)).multiplyScalar(d).add(aim);fov=F.fov;goal=[F.cx-F.tx,F.cy-F.ty];
 }else{
  const who=look_?focus:at;if(!pageFit||pageFit.k!==who)pageFit=framePage(who);
  const F=pageFit,deep=who==='contact';arriveT+=dt;const a=F.yw+yaw+(reduce||look_?0:Math.sin(arriveT*.2)*(deep?.08:who==='expert'?.05:.15)),d=F.d*zoom*(who==='home'&&!look_?1+intro:1),ph=T.MathUtils.clamp(F.ph+(look_?pitch-.34:0),.06,1.35);
  aim.copy(F.aim);want.set(Math.sin(a)*Math.cos(ph),Math.sin(ph),Math.cos(a)*Math.cos(ph)).multiplyScalar(d).add(aim);if(deep)want.y=Math.min(want.y,-4);fov=F.fov;goal=[F.cx-F.tx,F.cy-F.ty];
  snap=1-Math.exp(-dt*(look_?3.2:1.8));
 }
 if(jumped){snap=1;jumped=false;cam.fov=fov;cam.updateProjectionMatrix()}
 {const k=snap===1||reduce?1:1-Math.exp(-dt*3);off[0]+=(goal[0]-off[0])*k;off[1]+=(goal[1]-off[1])*k;cam.setViewOffset(W,H,off[0],off[1],W,H)}
 camPos.lerp(want,reduce?1:snap);look.lerp(aim,reduce?1:(snap===1?1:1-Math.exp(-dt*6)));
 cam.position.copy(camPos);cam.lookAt(look);if(Math.abs(cam.fov-fov)>.1){cam.fov+=(fov-cam.fov)*(snap===1?1:.1);cam.updateProjectionMatrix()}
 const under=cam.position.y<0;dayProfile(!trip&&(look_?focus==='about':at==='about')||!!trip&&cam.position.distanceTo(V(isl.about.c.x,isl.about.fy+18,isl.about.c.z))<120,dt);scene.fog.color.copy(under?DEEP:SKY);
 const golden=!under && (trip ? (trip.t<.5?at:trip.to) : (look_?focus:at))==='expert'
 scene.background=golden?sunset:skyTex
 world.ocean.envMap=scene.background
 clouds.visible=low.visible=!golden
 if(golden)scene.fog.color.set(0xf2c6ae)
 const near=(look_&&!focus)&&!trip&&homeFit?Math.max(700,homeFit.d*zoom*(1+intro)*1.12):700;scene.fog.near=under?40:near;scene.fog.far=under?420:near+1150;violet.intensity=under?.6:0
 if(under){
   scene.background=deepSky;scene.fog.color.copy(scene.background)
   scene.fog.near=80;scene.fog.far=410
   hemi.intensity=.16
   sun.position.set(-.2962,.8138,.5).multiplyScalar(280)
   sun.color.setRGB(.45,.75,1);sun.intensity=2.2
   fill.position.set(.16637,.19827,.96593);fill.color.setRGB(.2,.5,1);fill.intensity=1
 }else{
   sun.position.set(150,220,90);fill.position.set(-150,90,-120)
 }
 for(const [key,city] of Object.entries(world.cities)){
   city.visible=!under || key==='contact' || cam.position.y>-6
   if(city.visible)city.update(cam)
 }
 for(const b of parked)b.copy.visible=(!trip||b.v!==trip.v||(b.k!==at&&b.k!==trip.to)) && (b.k==='contact'?under:!under) && cam.position.distanceTo(b.p)<480
 world.update(dt)
 waterTime.value=time
 updateDistrict(time)
 updateSeaGate(dt)
 if(seaLife)seaLife(time)
 world.auv.position.set(-224+67*Math.cos(time*.12),-31+3*Math.sin(time*.32),-182+67*Math.sin(time*.12))
 world.auv.rotation.y=-time*.12
 for(const o of foam){o.life=Math.max(0,o.life-dt*.6);o.f.material.opacity=o.life*.55;o.f.scale.setScalar(1+(1-o.life)*2.2)}
 {const dx=cam.position.x-isl.about.c.x,dz=cam.position.z-isl.about.c.z,L=Math.hypot(dx,dz)||1;
  // clouds on the viewer's side thin out, so they never hide the city under them
  for(const c of low.children){const front=((c.position.x-isl.about.c.x)*dx+(c.position.z-isl.about.c.z)*dz)/L;
   c.material.opacity=.95*(L<520?T.MathUtils.clamp(1-front/31,0,1):1);c.visible=c.material.opacity>.02&&c.position.distanceTo(cam.position)>60}}
 // labels: kept on screen, below the header and clear of each other
 if(!$('tags').hidden){const placed=[],hb=$('hero').hidden?null:$('hero').getBoundingClientRect(),min=hb&&hb.right>=W*.55?hb.bottom:document.querySelector('header').offsetHeight,left=hb&&hb.right<W*.55?hb.right:0;
  for(const I of Object.values(isl)){const p=I.tag.p.clone().project(cam),el=I.tag.b,w=el.offsetWidth,h=el.offsetHeight;
   const x=T.MathUtils.clamp((p.x+1)/2*W,left+w/2+6,W-w/2-6);let y=T.MathUtils.clamp((1-p.y)/2*H,min+h/2+4,H-h/2-50);
   for(let n=0;n<6;n++){const o=placed.find(o=>Math.abs(o.x-x)<(o.w+w)/2+4&&Math.abs(o.y-y)<h+3);if(!o)break;y=o.y+h+4}
   if(!el.classList.contains('open'))placed.push({x,y,w});el.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;el.style.visibility=p.z<1?'visible':'hidden'}}
 
}
let paused=false;
let fr=0,acc=0,cnt=0,calm=0;
function govern(d){if(d>1.5||fr<30)return;acc+=d;if(++cnt<30)return;const avg=acc/cnt;acc=cnt=0;
 if(avg>.034&&qual>PRMIN){qual=Math.max(PRMIN,qual*.92);calm=0;setRes()}
 else if(avg<.026&&qual<1&&++calm>=2){qual=Math.min(1,qual/.9);calm=0;setRes()}else if(avg>=.026)calm=0}
function draw(){fr++;R.render(scene,cam)}
function loop(){if(!paused){const d=clock.getDelta();govern(d);step(Math.min(d,.05));draw()}requestAnimationFrame(loop)}
await progress(.82);
resize();ui();reframe();jumped=true;step(.016);R.shadowMap.needsUpdate=true;R.render(scene,cam);
// ---------- the wall breaks and the city opens
function enter(){ready=true;entering=true;rest();ui();reframe();jumped=true}
function openWall(){
 enter();loop();
 if(reduce){intro=0;$('load').hidden=true;return}
 let t0=0;const tick=now=>{t0=t0||now;const t=(now-t0)/1000;if(t>1.45){$('load').hidden=true;return}drawBreak(t);requestAnimationFrame(tick)};
 requestAnimationFrame(tick);
}
window.__d={grove:()=>world.cities.expert.children.at(-1).children.filter(o=>o.name.startsWith("Rear grove")).map(o=>o.count),patrol:()=>world.cities.expert.children.at(-1).children.slice(0,2).map(o=>[o.name,o.position.toArray(),o.children.length]),look:k=>lookAt_(k),drag(a,b){yaw+=a;pitch+=b},wall:{load:p=>drawLoading(p),brk:t=>drawBreak(t)},pause(){paused=true},go:travel,ready:()=>ready,adv(s,n=1,render=true){for(let i=0;i<n;i++)step(s/n);if(render){R.shadowMap.needsUpdate=true;R.render(scene,cam)}},quality:()=>({qual,pr:curPR}),gov:(d,n)=>{fr=Math.max(fr,999);for(let i=0;i<n;i++)govern(d);return{qual,pr:curPR,w:R.domElement.width}},route:(a,b)=>{const v=vehFor(a,b),p=route(a,b,v),c=p.length===2?new T.LineCurve3(...p):new T.CatmullRomCurve3(p,false,'centripetal');return{v,pts:c.getSpacedPoints(80).map(q=>[q.x,q.y,q.z])}},state:()=>({at,look:look_,focus,zoom,trip:trip&&{t:trip.t,dur:trip.dur}}),models:()=>Object.keys(world.cities),parking:()=>parked.map(b=>[b.k,b.v,b.copy.position.toArray()])};
await progress(1);
if(window.__hold){enter();loop();buildWall()}else setTimeout(openWall,180);
})().catch(error=>{console.error(error.stack);const el=document.getElementById('load');el.hidden=false;el.innerHTML='<p>Unable to start the 3D scene. Please reload with WebGL enabled.</p>';});