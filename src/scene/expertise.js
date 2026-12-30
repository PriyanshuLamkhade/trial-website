import grove from './rear-grove.json' with {type:'json'}
import * as T from 'three'
import {island,outward} from './harbour.js'

const V=(...p)=>new T.Vector3(...p)
const flights=[[37.68,139,-380],[21.75,154.6,-300]]
const tau=2*Math.PI

function separate(mesh,craft,full){
 const g=mesh.geometry,idx=g.index?.array,p=g.attributes.position
 if(!idx)return
 const keep=[],parts=[[],[]]
 for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   const x=(p.getX(a)+p.getX(b)+p.getX(c))/3
   const y=(p.getY(a)+p.getY(b)+p.getY(c))/3
   const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
   // Replace the pier over the new canopy with a pair of overhead braces.
   if(mesh.name==='solid_palette' && Math.abs(x+55.25)<2 && Math.abs(z+351.8)<2 &&
      (Math.max(p.getY(a),p.getY(b),p.getY(c))-Math.min(p.getY(a),p.getY(b),p.getY(c))>20 || y<.2))continue
   if(mesh.name==='clear_glass_water'){
     // Replace the baked spray only. Leave the pools, road glass and roofs.
     if(y>2.3 && g.attributes.uv.getY(a)>.84 &&
       (Math.hypot(x-25,z+222.5)<23 || Math.hypot(x-18.6,z+122.5)<4))continue
   }
   const k=flights.findIndex(([u,h,v])=>Math.abs(x-u)<11&&Math.abs(y-h)<3&&Math.abs(z-v)<3)
   ;(k<0?keep:parts[k]).push(a,b,c)
 }
 if(keep.length===idx.length)return
 g.setIndex(keep)
 if(!full)return
 parts.forEach((indices,k)=>{
   if(!indices.length)return
   const geo=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(g.attributes)){
     const data=[]
     for(const i of indices)for(let j=0;j<attr.itemSize;j++)data.push(attr.getComponent(i,j))
     geo.setAttribute(name,new T.Float32BufferAttribute(data,attr.itemSize))
   }
   geo.translate(...flights[k].map(n=>-n))
   const body=mesh.name==='solid_palette'
   const m=new T.MeshStandardMaterial({color:body?0x197ecb:0xd6e6eb,metalness:.42,roughness:.28,emissive:body?0x063562:0x102332,side:T.DoubleSide})
   craft[k].add(new T.Mesh(geo,m))
 })
}

function landscaping(o){
 if(!o.isInstancedMesh)return
 const tree=o.name.startsWith('Trees_')
 const m=new T.Matrix4(),s=new T.Vector3()
 const base=o.geometry.boundingBox?.min.y||0
 const adjust=new T.Matrix4()
 if(tree){
   const far=o.name.includes('far')
   const w=far?1.58:1.34,h=far?2.75:2.08
   adjust.makeScale(w,h,w).setPosition(0,base*(1-h),0)
   o.material=new T.MeshStandardMaterial({color:far?0x1b552d:0x236537,roughness:.93,side:T.DoubleSide})
 }
 for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);s.setFromMatrixPosition(m)
   const approach=s.z< -244 && s.z> -388 && Math.abs(s.x+35)<10
   const bend=s.z>=-248 && s.z< -148 && Math.abs(s.x+Math.min(76,36+(247+s.z)*.72))<11
   const canopy=s.x>-74 && s.x< -37 && s.z< -305 && s.z> -372
   if(s.y<6 && (canopy||approach||bend))m.makeScale(0,0,0)
   else if(tree && s.y<7)m.multiply(adjust)
   if(tree){
     const hue=.34+.025*Math.sin(i*2.7)
     o.setColorAt(i,new T.Color().setHSL(hue,.19,.75+.19*Math.cos(i*1.36)))
   }
   o.setMatrixAt(i,m)
 }
 o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()
}

function fountain(root,x,y,z,r,n,height){
 const base=new T.Group()
 base.position.set(x,z,-y);root.add(base)
 const count=n*72
 const positions=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry();geo.setAttribute('position',positions)
 const disc=document.createElement('canvas')
 disc.width=disc.height=32
 const ctx=disc.getContext('2d'),grad=ctx.createRadialGradient(16,16,0,16,16,16)
 grad.addColorStop(0,'#fff');grad.addColorStop(.5,'#e3fcffd0');grad.addColorStop(1,'#74ddff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,32,32)
 const spray=new T.Points(geo,new T.PointsMaterial({map:new T.CanvasTexture(disc),color:0x94e7ff,size:Math.max(.18,r*.026),transparent:true,opacity:.64,depthWrite:false}))
 spray.frustumCulled=false;base.add(spray)
 const waves=[]
 const ring=new T.RingGeometry(.92,1,48)
 for(let i=0;i<4;i++){
   const ripple=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xcafaff,transparent:true,depthWrite:false}))
   ripple.rotation.x=-Math.PI/2;ripple.position.y=.14+i*.012;base.add(ripple);waves.push(ripple)
 }
 const angles=Array.from({length:n},(_,i)=>[Math.cos(i*tau/n),Math.sin(i*tau/n)])
 return time=>{
   for(let i=0;i<n;i++){
     const [dx,dz]=angles[i],inner=i%3===0
     const h=height*(inner?1:.48)*(.83+.17*Math.sin(1.8*time+i*.65))
     for(let j=0;j<72;j++){
       const k=i*72+j,u=(time*(inner?.55:.79)+j/72+i*.381)%1
       const d=r*(inner?.08+u*.29:.88-u*.60),spread=u*u*r*.092
       positions.setXYZ(k,dx*d+spread*Math.sin(k*21),4*h*u*(1-u),dz*d+spread*Math.cos(k*15))
     }
   }
   positions.needsUpdate=true
   waves.forEach((w,i)=>{const u=(time*.57+i*.25)%1;w.scale.setScalar(r*(.28+.69*u));w.material.opacity=.5*(1-u)})
 }
}

export function animateExpert(city){
 const craft=flights.map(()=>new T.Group())
 const root=new T.Group()
 root.position.set(-1.9,0,409*.19);root.scale.setScalar(.19);city.add(root)
 const tuned=new Set()
 for(const [i,level] of city.levels.entries())level.object.traverse(o=>{
   if(!o.isMesh)return
   landscaping(o)
   if(['clear_glass_water','solid_palette','white_panel002','white_panel.002'].includes(o.name))separate(o,craft,i===0)
   const m=o.material
   if(tuned.has(m))return
   tuned.add(m)
   if(m.name==='grass'){
     m.onBeforeCompile=shader=>{
       shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
         #include <map_fragment>
         float variation = smoothstep(0.015,0.42,diffuseColor.g);
         diffuseColor.rgb = .93 * mix(vec3(.14,.34,.055),vec3(.40,.66,.18),variation);
       `)
     }
     m.roughness=.92
   }else if(m.name.startsWith('win_')){
     m.emissiveIntensity=m.name.includes('pink')?3.6:m.name.includes('warm')?2.1:1.65
     m.envMapIntensity=.84;m.roughness=.26
   }
 })
 craft.forEach((g,i)=>{
   if(!g.children.length)throw Error('Blue drone mesh missing')
   g.name='City patrol '+(i+1);root.add(g)
   const lamp=new T.MeshBasicMaterial({color:0x72fcff,toneMapped:false})
   for(const x of [-9,9]){
     const l=new T.Mesh(new T.SphereGeometry(.52,8,6),lamp)
     l.position.set(x,0,0);g.add(l)
   }
   g.scale.setScalar(1.22)
 })
 const trees=[]
 city.levels[0].object.traverse(o=>{
   if(o.isInstancedMesh && o.name.startsWith('Trees_'))trees.push(o)
 })
 trees.sort((a,b)=>Number(b.name.includes('far'))-Number(a.name.includes('far')))
 // Keep the helipad clear: hide GLB trees and shrubs within HELIPAD_CLEAR of the pad.
// The pad is island(-136,360,2.07) in main.js (Blender X, Y), i.e. (x,z) = (-136,-360) in GLB space.
// Hidden instances are moved far below the scene instead of being zeroed: a zero matrix has w=0,
// which turns the instanced bounds into NaN and breaks the drone route into the expertise island.
const HELIPAD_GLB={x:-136,z:-360},HELIPAD_CLEAR=60,HIDDEN_Y=-5000
const scratch=new T.Matrix4()
city.levels.forEach(({object})=>object.traverse(o=>{
  if(!o.isInstancedMesh||!(o.name.startsWith('Trees_')||o.name==='Shrubs'))return
  for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,scratch)
    const x=scratch.elements[12],z=scratch.elements[14]
    if(Math.hypot(x-HELIPAD_GLB.x,z-HELIPAD_GLB.z)<HELIPAD_CLEAR){
      scratch.elements[13]=HIDDEN_Y
      o.setMatrixAt(i,scratch)
    }
  }
  o.instanceMatrix.needsUpdate=true
}))
const variants=trees.slice(0,4)
 variants.forEach(({geometry,material},j)=>{
   geometry.computeBoundingBox()
   const box=geometry.boundingBox,size=box.getSize(V()),center=box.getCenter(V())
   const points=grove.filter((_,i)=>i%variants.length===j)
   const batch=new T.InstancedMesh(geometry,material,points.length)
   batch.name='Rear grove '+j
   points.forEach(([x,y,h],i)=>{
     const w=(7+.7*Math.sin(i)+.09*h)/Math.max(size.x,size.z)
     const m=new T.Matrix4().makeRotationY(i*2.39+j).scale(V(w,h/size.y,w))
     m.multiply(new T.Matrix4().makeTranslation(-center.x,-box.min.y,-center.z))
     m.premultiply(new T.Matrix4().makeTranslation(x,2,-y))
     batch.setMatrixAt(i,m)
     batch.setColorAt(i,new T.Color().setHSL(.34+.025*Math.sin(i*2.7),.19,.75+.19*Math.cos(i*1.36)))
   })
   root.add(batch)
 })
 const main=fountain(root,25,222.5,3.22,21,30,29)
 const small=fountain(root,18.6,122.5,2.42,1.7,9,11)
 return time=>{
   main(time);small(time)
   craft.forEach((g,i)=>{
     const a=time*(i?-.164:.134)+i*3.4
     const x=i?148:210,z=i?63:78
     g.position.set(x*Math.sin(a),147+i*43+11*Math.sin(2*a),-269+z*Math.cos(a))
     g.rotation.set(.04*Math.cos(a),Math.atan2(z*Math.sin(a),x*Math.cos(a))+(i?Math.PI:0),.09*Math.sin(a),'YXZ')
   })
 }
}

// Surveyed centreline of the elevated road in Tall buildings.blend.
export const boulevard=[
 [-77.2,157,10.2],[-74.8,178.4,9.35],[-74,189,9.32],[-71,198,9.55],
 [-64,206,9.94],[-53,216,10.63],[-45,226,11.37],[-40,236,11.94],
 [-36.7,249,12.08],[-34.5,268,11.82],[-33.75,295,10.52],[-34,310,9.49],
 [-35,317,8.99],[-40,325,8.44],[-48,332,7.73],[-54,340,7.43],[-55,346,7.4],[-55,354,7.4]
].map(q=>island(...q))

export function cityParking(scene,bay,makeMaterial){
 const apex=island(-55.25,351.8,33.8)
 for(const base of [island(-62.9,332.5,20),island(-46.62,370.1,20)]){
   const delta=apex.clone().sub(base)
   const brace=new T.Mesh(new T.CylinderGeometry(.21,.24,delta.length(),14),makeMaterial('#e8e8dd'))
   brace.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize())
   brace.position.lerpVectors(base,apex,.5);scene.add(brace)
 }
 const path=new T.CatmullRomCurve3(boulevard.slice(11))
 function ribbon(left,right,level,color){
   const vertices=[],indices=[]
   for(let i=0;i<=48;i++){
     const p=path.getPointAt(i/48),dir=path.getTangentAt(i/48)
     const lateral=V(-dir.z,0,dir.x).normalize()
     for(const width of [left,right])vertices.push(...p.clone().addScaledVector(lateral,width).add(V(0,level,0)).toArray())
     const a=i*2
     if(i)indices.push(a-2,a-1,a,a,a-1,a+1)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
   const surface=new T.Mesh(g,makeMaterial(color,{side:T.DoubleSide}))
   scene.add(surface)
 }
 ribbon(-1.02,1.02,.008,'#797e82')
 for(const dir of [-1,1])ribbon(.94*dir,1.02*dir,.019,'#eeeade')

 // Street lamps along both sides of the boulevard: a pole and a warm glowing head, instanced.
 const lampCount=Math.max(8,Math.round(path.getLength()/7))
 const poles=new T.InstancedMesh(new T.CylinderGeometry(.07,.09,2.2,8),makeMaterial('#d8dcdc'),lampCount*2)
 const heads=new T.InstancedMesh(new T.SphereGeometry(.2,10,8),new T.MeshBasicMaterial({color:0xfff1c9,toneMapped:false}),lampCount*2)
 const place=new T.Object3D();let k=0
 for(let i=0;i<lampCount;i++){
   const t=(i+.5)/lampCount,p=path.getPointAt(t),dir=path.getTangentAt(t)
   const lateral=V(-dir.z,0,dir.x).normalize()
   for(const side of [-1,1]){
     const base=p.clone().addScaledVector(lateral,side*2.2)
     place.position.copy(base).add(V(0,1.1,0));place.updateMatrix();poles.setMatrixAt(k,place.matrix)
     place.position.copy(base).add(V(0,2.3,0));place.updateMatrix();heads.setMatrixAt(k,place.matrix)
     k++
   }
 }
 poles.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true
 scene.add(poles,heads)
 const deck=new T.Mesh(new T.BoxGeometry(5.3,.32,5.4),makeMaterial('#c5caca'))
 deck.position.copy(bay);deck.position.y-=.17;deck.rotation.y=outward;scene.add(deck)
 for(const p of [path.getPoint(.49),bay]){
   const pier=new T.Mesh(new T.CylinderGeometry(.28,.42,p.y,12),makeMaterial('#d5d9da'))
   pier.position.copy(p);pier.position.y*=.5;scene.add(pier)
 }
}
