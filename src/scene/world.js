import {materials,stations} from './blender.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'

// source centre, ground elevation and uniform world scale
const plan={
 home:['Main city',36,1.26,-140,.46],
 about:['Sky city',0,49,-30,.54],
 expert:['Tall buildings',10,0,-409,.19],
 offer:['Future city',33,-24,-278,.088],
 contact:['Underwater city',9,0,20,.51]
}
export async function loadWorld(){
 const draco=new DRACOLoader().setDecoderPath(import.meta.env.BASE_URL+'draco/').setWorkerLimit(3)
 const loader=new GLTFLoader().setDRACOLoader(draco)
 const load=(name,folder='world')=>loader.loadAsync(import.meta.env.BASE_URL+folder+'/'+name+'.glb')
 const cities={}
 const [pack,{glow,ocean}]=await Promise.all([load('Vehicles'),materials(),...Object.entries(plan).map(async ([k,[name,x,y,z,s]])=>{
   const lod=new T.LOD()
   const [full,far]=await Promise.all([load(name),load(name,'far')])
   const materials=new Map()
   for(const {scene} of [full,far]){
     scene.getObjectByName('static_water')?.removeFromParent()
     scene.scale.setScalar(s)
     scene.position.set(-x*s,-y*s,-z*s)
     scene.traverse(o=>{
       if(!o.isMesh||!o.material.name)return
       if(scene===full.scene)materials.set(o.material.name,o.material)
       else o.material=materials.get(o.material.name)||o.material
     })
     lod.addLevel(scene,scene===full.scene?0:(k==='home'?490:340),.08)
   }
   cities[k]=lod
 })])
 draco.dispose()
 const clips=[]
 function extract(id,length,angle,bottom,animation){
   const part=pack.scene.children.find(n=>n.name.includes(id))
   const root=new T.Group(),pivot=new T.Group()
   root.add(pivot);pivot.add(part)
   pivot.rotation.y=angle
   const bounds=()=>new T.Box3().setFromObject(pivot)
   pivot.scale.setScalar(length/bounds().getSize(new T.Vector3()).z)
   const b=bounds(),c=b.getCenter(new T.Vector3())
   pivot.position.set(-c.x,bottom-b.min.y,-c.z)
   if(animation){
     const mixer=new T.AnimationMixer(part)
     for(const clip of pack.animations)if(animation.test(clip.name))mixer.clipAction(clip).play()
     clips.push(mixer)
   }
   return root
 }
 const fleet={
   rover:extract('Aurelia',7,-Math.PI/2,.24),
   boat:extract('Speedboat',14,-Math.PI/2,-.72),
   sub:extract('NEREID',8.4,Math.PI/2,-1.03,/impeller/),
   drone:extract('Drone_taxi',10,-Math.PI/2,-1.3,/rotor/)
 }
 const auv=extract('Abyss',7,-Math.PI/2,-1,/propeller|sonar/)
 const bays=stations(pack.scene)
 for(const root of [...Object.values(cities),...Object.values(fleet),auv,...Object.values(bays)]){
   root.traverse(o=>{
     if(!o.isMesh)return
     const m=o.material
     o.castShadow=!m.transparent && !o.isInstancedMesh && root.isLOD
     o.receiveShadow=!m.transparent
     if(m.map)m.map.anisotropy=4
     if(glow[m.name])Object.assign(m,glow[m.name])
     if(m.transmission){m.transmission=0;m.transparent=true;m.opacity=.65;m.depthWrite=false}
   })
 }
 return {cities,fleet,auv,bays,ocean,update(dt){clips.forEach(m=>m.update(dt))}}
}
