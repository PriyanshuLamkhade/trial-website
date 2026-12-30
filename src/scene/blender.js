import * as T from 'three'

export async function materials(){
 const base=import.meta.env.BASE_URL+'blender/'
 const loader=new T.TextureLoader()
 async function image(name,color){
   const t=await loader.loadAsync(base+name+'.png')
   t.flipY=false
   t.wrapS=t.wrapT=T.RepeatWrapping
   if(color)t.colorSpace=T.SRGBColorSpace
   t.anisotropy=4
   return t
 }
 const tables=await Promise.all(['Underwater','Main'].map(n=>fetch(base+n+'.json').then(r=>r.json())))
 const glow={}
 await Promise.all(Object.entries(Object.assign({},...tables)).map(async ([key,[name,strength]])=>{
   glow[key]={emissiveMap:await image(name,true),emissiveIntensity:strength,emissive:new T.Color(1,1,1)}
 }))
 const [map,roughnessMap,normalMap]=await Promise.all(['color','roughness','normal'].map(s=>image('water_'+s,s==='color')))
 // Blender UVs span 650 repeats across 9100 metres. Home scale is 0.46.
 for(const t of [map,roughnessMap,normalMap])t.repeat.setScalar(9600/(14*.46))
 const ocean=new T.MeshStandardMaterial({map,roughnessMap,normalMap,normalScale:new T.Vector2(.25,.25),metalness:0,roughness:1,side:T.DoubleSide,envMapIntensity:.48})
 // Break up distant repetitions using two rotated samples of the same packed image.
 ocean.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     vec2 uvSea=vMapUv;
     vec4 fine=texture2D(map,uvSea);
     vec4 swell=texture2D(map,mat2(.257,.18,-.18,.257)*uvSea);
     vec4 tide=texture2D(map,mat2(.038,-.047,.047,.038)*uvSea);
     diffuseColor*=fine*.36+swell*.35+tide*.29;
   `)
 }
 return {glow,ocean}
}

// The export batches four stations by material. Split triangles in Blender world
// coordinates, retaining vertex normals, UVs, glass and the original LED materials.
export function stations(scene){
 const centres={drone:[13.64,32.16],rover:[-13.36,32.06],boat:[-13.36,61.5],sub:[13.64,61.56]}
 const groups=Object.fromEntries(Object.keys(centres).map(k=>[k,new T.Group()]))
 scene.updateMatrixWorld(true)
 scene.children.find(n=>n.name.includes('Transport')).traverse(o=>{
   if(!o.isMesh)return
   const geo=o.geometry.clone().applyMatrix4(o.matrixWorld),pos=geo.attributes.position
   const idx=geo.index?.array||Array.from({length:pos.count},(_,i)=>i)
   const parts={drone:[],rover:[],boat:[],sub:[]}
   for(let i=0;i<idx.length;i+=3){
     const a=idx[i],b=idx[i+1],c=idx[i+2]
     const key=pos.getZ(a)<-45?(pos.getX(a)<0?'boat':'sub'):(pos.getX(a)<0?'rover':'drone')
     parts[key].push(a,b,c)
   }
   for(const [key,indices] of Object.entries(parts)){
     if(!indices.length)continue
     const [x,y]=centres[key],g=new T.BufferGeometry()
     for(const [name,attr] of Object.entries(geo.attributes))g.setAttribute(name,attr)
     g.setIndex(indices)
     const m=new T.Mesh(g,o.material)
     m.position.set(-x,0,y)
     groups[key].add(m)
   }
 })
 for(const [name,g] of Object.entries(groups)){
   if(!g.children.length)throw Error('Missing station '+name)
   g.name=name+' station'
 }
 return groups
}
