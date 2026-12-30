import * as T from 'three'

// Deterministic random so every visit sees the same rooftops.
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}

// Collect up-facing roof triangles from the chosen meshes, weighted by area.
function roofFaces(root,filter){
  const faces=[]
  root.traverse(o=>{
    if(!o.isMesh||!filter(o))return
    const p=o.geometry.attributes.position,idx=o.geometry.index?.array
    const n=idx?idx.length:p.count
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3(),nrm=new T.Vector3()
    for(let i=0;i<n;i+=3){
      const ia=idx?idx[i]:i,ib=idx?idx[i+1]:i+1,ic=idx?idx[i+2]:i+2
      a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib);c.fromBufferAttribute(p,ic)
      e1.subVectors(b,a);e2.subVectors(c,a);nrm.crossVectors(e1,e2)
      const area=nrm.length()*.5
      if(area<1e-4)continue
      nrm.normalize()
      if(nrm.y<.9)continue
      faces.push({x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3,z:(a.z+b.z+c.z)/3,area})
    }
  })
  return faces
}

// Rooftop units (HVAC boxes, water tanks, antennas) placed on the roofs of one city model.
// root: the LOD level's full scene (its transform applies to the units). unitsPerWorld = 1/city scale.
export function addRooftops(root,filter,{count,unitsPerWorld,seed=7,minHeight=0,skip=null}){
  const faces=roofFaces(root,filter).filter(f=>f.y>=minHeight&&(!skip||!skip(f)))
  if(!faces.length)return
  const rand=rng(seed)
  const total=faces.reduce((s,f)=>s+f.area,0)
  const pick=()=>{let r=rand()*total;for(const f of faces){r-=f.area;if(r<=0)return f}return faces[faces.length-1]}
  const u=unitsPerWorld
  const kinds=[
    {geo:new T.BoxGeometry(2.4*u*.2,1.6*u*.2,1.8*u*.2),mat:new T.MeshStandardMaterial({color:0xc9cfd3,roughness:.7}),share:.55,base:.5},
    {geo:new T.CylinderGeometry(.9*u*.2,.9*u*.2,2.8*u*.2,12),mat:new T.MeshStandardMaterial({color:0x9a7450,roughness:.85}),share:.25,base:.7},
    {geo:new T.CylinderGeometry(.08*u*.2,.08*u*.2,4.5*u*.2,6),mat:new T.MeshStandardMaterial({color:0x2b2f33,roughness:.5}),share:.2,base:1.2}
  ]
  const tint=[0xc9cfd3,0xdde3e6,0xb8c2c8,0xe8e4dc]
  for(const k of kinds){
    const n=Math.round(count*k.share)
    const im=new T.InstancedMesh(k.geo,k.mat,n)
    const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(1,1,1),c=new T.Color()
    for(let i=0;i<n;i++){
      const f=pick()
      const size=1.2+rand()*1.2
      q.setFromAxisAngle(new T.Vector3(0,1,0),rand()*Math.PI*2)
      m.compose(new T.Vector3(f.x+(rand()-.5)*2*u*.4,f.y+k.base*u*.2,f.z+(rand()-.5)*2*u*.4),q,s.set(size,size,size))
      im.setMatrixAt(i,m)
      if(k.mat.color.getHex()===0xc9cfd3)im.setColorAt(i,c.set(tint[Math.floor(rand()*tint.length)]))
    }
    im.instanceMatrix.needsUpdate=true
    if(im.instanceColor)im.instanceColor.needsUpdate=true
    im.castShadow=false
    root.add(im)
  }
}

// Subtle block-to-block colour variation on facades, from a hash of world position.
export function varyFacades(materials){
  for(const mat of materials){
    if(mat.userData.varied)continue
    mat.userData.varied=true
    const prev=mat.onBeforeCompile
    mat.onBeforeCompile=sh=>{
      if(prev)prev(sh)
      sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vVaryP=(modelMatrix*vec4(transformed,1.0)).xyz;')
        .replace('#include <common>','#include <common>\nvarying vec3 vVaryP;')
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vVaryP;')
        .replace('#include <color_fragment>',`#include <color_fragment>
        float bh=fract(sin(dot(floor(vVaryP.xz/9.0),vec2(12.9898,78.233)))*43758.5453);
        diffuseColor.rgb*=mix(.9,1.06,bh);
      `)
    }
    mat.needsUpdate=true
  }
}
