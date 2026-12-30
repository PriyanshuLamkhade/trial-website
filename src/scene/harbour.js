import * as T from 'three'
import section from './front-road.json' with {type:'json'}

// Blender metres, Y north. Positive Z in the viewer points south.
// The centreline rises from (-77.21,157.16) to (-74.9,178.35).
const scale=.19, grade=Math.atan2(2.31,21.19)
export const bearing=Math.atan2(133,224)
export const outward=-Math.PI/2-bearing+grade
const up=new T.Vector3(0,1,0)
export const axis=new T.Vector3(Math.cos(bearing),0,Math.sin(bearing))
const local=(x,y,z)=>new T.Vector3(x-10,z,409-y).multiplyScalar(scale).applyAxisAngle(up,outward)
export const centre=axis.clone().multiplyScalar(210).sub(local(-78.35,146.6,0))
export const island=(x,y,z)=>local(x,y,z).add(centre).setY(.065+z*scale)
export const coast=outward-Math.PI/2
export const ramp=t=>axis.clone().multiplyScalar(t).setY(.624+(1.968-.624)*easeSlope((t-68)/142))
function easeSlope(x){x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x)}

// The clipped road section from Tall buildings.blend spans Blender Y 326..352.
// Restore the slope along the span and reuse the GLB's actual palette and glazing.
export function frontRoad(world){
 const group=new T.Group()
 group.name='Fountain viaduct'
 const mats={}
 world.cities.expert.levels[0].object.traverse(o=>{if(o.isMesh)mats[o.material.name]=o.material})
 const start=68,end=210.55,count=Math.round((end-start)/(26*scale))
 const lateral=new T.Vector3(-axis.z,0,axis.x)
 for(const [key,raw] of Object.entries(section)){
   const positions=[],uv=[]
   for(let j=0;j<count;j++)for(let i=0;i<raw.length;i+=5){
     const t=start+(j-raw[i+2]/26)*(end-start)/count
     const inside=t-79
     // Open the inner parapet alongside the two off-lane parking aprons.
     const cut=raw[i]>4.6&&inside>-2.9&&inside<13.6
     const p=ramp(t).addScaledVector(lateral,raw[i]*scale)
     p.y+=(cut||t>208.35||t<69.8?Math.min(raw[i+1],0):raw[i+1])*scale
     if(raw[i+1]<-3)p.y=-.45
     positions.push(...p.toArray());uv.push(raw[i+3],1-raw[i+4])
   }
   // Flush surface over the skewed expansion joint. The same palette
   // swatch as the road covers the old crossing's transverse paint.
   if(key==='solid_palette'){
     for(const [t,w] of [[209,-1.025],[209,1.025],[212.02,-1.025],[212.02,-1.025],[209,1.025],[212.02,1.025]]){
       const p=ramp(t).addScaledVector(lateral,w)
       p.y=t===209?1.977:1.982
       positions.push(...p.toArray());uv.push(.28125,1-.03125)
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.computeVertexNormals()
   const road=new T.Mesh(geo,mats[key])
   road.name=key;road.receiveShadow=true;group.add(road)
 }
 return group
}

export const sideAxis=new T.Vector3(-axis.z,0,axis.x)
export function carLine(t){
 const edge=t-79
 const lateral=3.45*(1-easeSlope((edge-1.9)/10))
 return ramp(t).addScaledVector(sideAxis,lateral)
}

// Trim only the raised edge of the transverse road, preserving the road surface
// and the barrier outside the width of the new intersection on both LODs.
export function openJunction(city){
 city.updateWorldMatrix(true,true)
 city.traverse(mesh=>{
   if(!mesh.isMesh||mesh.isInstancedMesh||!['solid_palette','clear_glass_water'].includes(mesh.material.name))return
   const g=mesh.geometry,attrs=g.attributes,index=g.index
   if(!index)return
   const p=new T.Vector3(),xs=[],ys=[],zs=[]
   for(let i=0;i<attrs.position.count;i++){
     p.fromBufferAttribute(attrs.position,i).applyMatrix4(mesh.matrixWorld)
     xs.push(p.dot(sideAxis));ys.push(p.y);zs.push(p.dot(axis))
   }
   const kept=[],extra=[]
   const read=i=>[xs[i],...['position','normal','uv'].flatMap(k=>{
      const a=attrs[k]
      return Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j))
   })]
   for(let i=0;i<index.count;i+=3){
     const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
     // Open the glass and steel parapet where the new parking lane diverges.
     const position=attrs.position
     const local=Math.abs(position.getX(a)+39.5)<1.45&&Math.abs(position.getX(b)+39.5)<1.45&&Math.abs(position.getX(c)+39.5)<1.45
     const swatch=Math.floor(attrs.uv.getX(a)*16)
     const exit=local && (mesh.material.name==='clear_glass_water'||swatch===5||swatch===11) &&
       Math.max(position.getZ(a),position.getZ(b),position.getZ(c))>-336 &&
       Math.min(position.getZ(a),position.getZ(b),position.getZ(c))<-311
     // Keep the actual asphalt even where its sloping triangles extend above the seam.
     if(!exit&&((mesh.material.name==='solid_palette' && Math.abs(attrs.uv.getX(a)-.28125)<.002)||
        Math.max(ys[a],ys[b],ys[c])<1.974||Math.min(ys[a],ys[b],ys[c])>2.35||
        Math.min(zs[a],zs[b],zs[c])>212.45||Math.max(zs[a],zs[b],zs[c])<206||
        Math.min(xs[a],xs[b],xs[c])>1.06||Math.max(xs[a],xs[b],xs[c])< -1.06)){
        kept.push(a,b,c);continue
     }
     const tri=[a,b,c].map(read)
     const width=exit?12.5:1.06
     if(exit)tri.forEach((v,j)=>{v[0]=position.getZ([a,b,c][j])+323.5})
     for(const sign of [-1,1]){
       const poly=[]
       for(let n=0;n<3;n++){
         const v=tri[n],w=tri[(n+1)%3],d=v[0]*sign-width,e=w[0]*sign-width
         if(d>=0)poly.push(v)
         if((d>=0)!==(e>=0))poly.push(v.map((value,j)=>value+(w[j]-value)*d/(d-e)))
       }
       for(let n=1;n+1<poly.length;n++)extra.push(poly[0],poly[n],poly[n+1])
     }
   }
   if(kept.length===index.count)return
   g.setIndex(kept)
   if(extra.length){
     const patch=new T.BufferGeometry()
     for(const [name,start,len] of [['position',1,3],['normal',4,3],['uv',7,2]])
       patch.setAttribute(name,new T.Float32BufferAttribute(extra.flatMap(v=>v.slice(start,start+len)),len))
     const edge=new T.Mesh(patch,mesh.material)
     edge.userData.k='expert';mesh.add(edge)
   }
 })
}
