"""Run from the project directory using Blender 5.3 with Tall buildings.blend open.
Regenerates the road strip used by the runtime bridge builder.
"""
from pathlib import Path
import bpy
import numpy as np
import json

project = Path.cwd()
assert (project / "src/scene/harbour.js").exists(), "Run from the project folder"

def clip(poly,y,side):
 out=[]
 for a,b in zip(poly,poly[1:]+poly[:1]):
  inside=lambda v: (v[1]-y)*side>=0
  if inside(a):out.append(a)
  if inside(a)!=inside(b):out.append(a+(b-a)*((y-a[1])/(b[1]-a[1])))
 return out
data={}
for name in ['solid_palette','clear_glass_water']:
 obj=bpy.data.objects[name]
 mesh=obj.data
 vertices=np.array([obj.matrix_world @ v.co for v in mesh.vertices])
 t=vertices[np.array([face.vertices[:] for face in mesh.loop_triangles])]
 uv=np.array([mesh.uv_layers.active.data[face.loops[0]].uv[:] for face in mesh.loop_triangles])
 # Palette faces sample a single swatch. Clip both ends in the source frame.
 pts=[]
 for i in np.where((t[:,:,1].max(1)>326)&(t[:,:,1].min(1)<352)&(abs(t[:,:,0]+34.6).max(1)<7)&(t[:,:,2].max(1)>3))[0]:
  p=clip(clip(list(t[i]),326,1),352,-1)
  for j in range(1,len(p)-1):
   for x,y,z in (p[0],p[j],p[j+1]):
    dx=x+33.942+.0257*(y-319.72)
    h=z-(8.61-.1021*(y-319.72))
    pts.extend([dx,h,-(y-326),*uv[i]])
 print(name,len(pts)//15)
 data[name]=np.round(pts,5).tolist()
json.dump(data,open('src/scene/front-road.json','w'),separators=(',',':'))
