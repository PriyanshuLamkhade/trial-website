import * as T from 'three'

// Seeded random so the sea life looks the same on every visit.
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}

// Sea life outside the glass dome.
// Fish: a random subset of `swarm` fish from inside the dome swims outside on random paths.
//       The two largest fish leave the swarm and circle the dome at a wide distance.
// Rocks: rockCount copies of the two coral rocks inside the dome, placed randomly on the seabed
//        outside the dome, scaled up by rockScale so they read from outside.
// centre: dome centre (world). bed: seabed height. domeR: dome radius.
// fishSources: the Fish InstancedMeshes of the Underwater city model.
// rockSource: the Particles InstancedMesh (coral rocks) of the Underwater city model.
// Returns update(time), which moves every fish along its own path.
export function addSeaLife(scene,{centre,bed,domeR,fishSources=[],rockSource=null,rockCount=7,rockScale=4,swarm=40,seed=5}){
  const rand=rng(seed)
  const TAU=Math.PI*2
  const around=(r0,r1)=>{const a=rand()*TAU,r=r0+(r1-r0)*Math.sqrt(rand());return[centre.x+Math.cos(a)*r,centre.z+Math.sin(a)*r]}
  const dummy=new T.Object3D()
  const P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),M=new T.Matrix4()

  // world scale of instance j, read from the instance matrix and the parent transforms
  const worldScale=(im,j)=>{
    im.updateWorldMatrix(true,false)
    im.getMatrixAt(j,M)
    M.premultiply(im.matrixWorld)
    M.decompose(P,Q,S)
    return S.clone()
  }

  // rocks: copies of the two coral rocks inside the dome (instances 82 and 335 of the Particles mesh)
  if(rockSource){
    rockSource.geometry.computeBoundingBox()
    const minY=rockSource.geometry.boundingBox.min.y
    const coral=[82,335]
    const rocks=new T.InstancedMesh(rockSource.geometry,rockSource.material,rockCount)
    rocks.name='Sea rocks'
    rocks.frustumCulled=false
    for(let i=0;i<rockCount;i++){
      const s=worldScale(rockSource,coral[i%coral.length]).multiplyScalar(rockScale)
      const [x,z]=around(domeR+8,domeR+160)
      dummy.position.set(x,bed-minY*s.y,z)      // base of the rock sits on the seabed
      dummy.rotation.set(0,rand()*TAU,0)
      dummy.scale.copy(s)
      dummy.updateMatrix()
      rocks.setMatrixAt(i,dummy.matrix)
    }
    rocks.instanceMatrix.needsUpdate=true
    scene.add(rocks)
  }

  // fish: every fish inside the dome is a candidate. The two largest orbit; a random `swarm` of the rest swim.
  const all=[]
  fishSources.forEach((src,k)=>{for(let j=0;j<src.count;j++)all.push({k,j,scale:worldScale(src,j)})})
  const orbiters=[...all].sort((a,b)=>b.scale.x-a.scale.x).slice(0,2)
  const rest=all.filter(f=>!orbiters.includes(f))
  for(let i=rest.length-1;i>0;i--){const k=Math.floor(rand()*(i+1));[rest[i],rest[k]]=[rest[k],rest[i]]}
  const chosen=[...orbiters.map((f,i)=>({...f,orbit:true,i})),...rest.slice(0,swarm).map(f=>({...f,orbit:false}))]

  const meshes=fishSources.map((src,k)=>{
    const n=chosen.filter(f=>f.k===k).length
    const im=new T.InstancedMesh(src.geometry,src.material,n)
    im.name='Outside '+src.name
    im.frustumCulled=false
    scene.add(im)
    return im
  })
  const next=fishSources.map(()=>0)
  const fish=chosen.map(f=>{
    const p={mesh:meshes[f.k],idx:next[f.k]++,scale:f.scale,orbit:f.orbit,
      theta:rand()*TAU,w:(.03+rand()*.05)*(rand()<.5?1:-1),
      R0:domeR+16+rand()*75,A:6+rand()*14,fr:.05+rand()*.08,pr:rand()*TAU,
      sway:.35+rand()*.4,sf:.1+rand()*.12,sp:rand()*TAU,
      y0:bed+14+rand()*24,yA:3+rand()*5,yf:.08+rand()*.1,yp:rand()*TAU}
    if(f.orbit){p.theta0=f.i*Math.PI;p.dir=f.i?-1:1}
    return p
  })

  // swimming fish: kept outside the dome and below the surface
  const at=(p,t,out)=>{
    const th=p.theta+p.w*t+p.sway*Math.sin(p.sf*t+p.sp)
    const r=Math.max(domeR+12,p.R0+p.A*Math.sin(p.fr*t+p.pr))
    return out.set(centre.x+Math.cos(th)*r,Math.min(-6,p.y0+p.yA*Math.sin(p.yf*t+p.yp)),centre.z+Math.sin(th)*r)
  }
  // orbiting fish: a wide circle around the dome
  const ORBIT_W=.05
  const orbitAt=(p,t,out)=>{
    const th=p.theta0+p.dir*ORBIT_W*t
    const r=domeR+70+6*Math.sin(.05*t+p.pr)
    return out.set(centre.x+Math.cos(th)*r,-34+3*Math.sin(.1*t+p.yp),centre.z+Math.sin(th)*r)
  }
  const a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3(),q=new T.Quaternion(),X=new T.Vector3(1,0,0),sc=new T.Vector3(),m=new T.Matrix4()
  function update(time){
    for(const p of fish){
      const path=p.orbit?orbitAt:at
      path(p,time,a);path(p,time+.25,b)
      dir.subVectors(b,a).normalize()
      q.setFromUnitVectors(X,dir)
      sc.copy(p.scale)
      m.compose(a,q,sc)
      p.mesh.setMatrixAt(p.idx,m)
    }
    for(const im of meshes)im.instanceMatrix.needsUpdate=true
  }
  update(0)
  return update
}
