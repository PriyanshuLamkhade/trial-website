import assert from 'node:assert/strict'
import * as T from 'three'
import {island,axis,coast,ramp,frontRoad} from '../src/scene/harbour.js'

const nose=island(-78.35,146.6,10)
assert.ok(nose.distanceTo(ramp(210))<.005)
const approach=island(-74.9,178.35,9.15).sub(nose).setY(0).normalize()
assert.ok(approach.dot(axis)>.99999)
const normal=new T.Vector3(Math.sin(coast),0,Math.cos(coast))
for(const [x,y,length] of [[-362,616,14.16*.62],[-361,530,10.44*1.25*.62]]){
 const contact=island(x,y,2).addScaledVector(normal,-length)
 const overlap=island(-320,y,2).sub(contact).dot(normal)
 assert.ok(overlap>0&&overlap<3)
}
const root=new T.Group()
for(const name of ['solid_palette','clear_glass_water']){
 const o=new T.Mesh()
 o.material.name=name
 root.add(o)
}
const bridge=frontRoad({cities:{expert:{levels:[{object:root}]}}})
assert.equal(bridge.children.length,2)
const ray=new T.Raycaster()
for(const part of bridge.children)part.material.side=T.DoubleSide
for(let i=0;i<1419;i++){
 const p=ramp(68.05+i*.1)
 ray.set(p.clone().add(new T.Vector3(0,1,0)),new T.Vector3(0,-1,0))
 const hits=ray.intersectObjects(bridge.children)
 assert.ok(hits.some(h=>Math.abs(h.point.y-p.y)<.025),'Missing deck at '+i)
}
console.log('Junction, alignment, shore overlap, and 1419 road centre samples passed.')
