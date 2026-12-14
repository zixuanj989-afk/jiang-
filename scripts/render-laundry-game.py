"""Bake an orthographic game plate and its matching depth mask and walkable projection."""
import json
from pathlib import Path
import struct
import sys
import zlib

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

C=2.10
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
scene=bpy.data.scenes['00 洗衣房 · 完整可编辑工程']
bpy.context.window.scene=scene
bpy.context.view_layer.update()


def footprint(name):
    obj=scene.objects[name]
    vertices=[obj.matrix_world@vertex.co for vertex in obj.data.vertices]
    xs=[v.x/C for v in vertices]
    ds=[-v.y/C for v in vertices]
    return [round(q,5) for q in (min(xs),min(ds),max(xs),max(ds))]


_,_,room_width,room_depth=footprint('室内地面')
door_left,_,door_right,_=footprint('B门槛 · 草图门位')
for collection in scene.collection.children:
    if collection.name.startswith(('03 ','05 ','06 ','07 ','17 ')):
        for obj in list(collection.all_objects):
            obj.hide_render=True
            obj.hide_set(True)


def at(x,d,z=0):
    return Vector((x*C,-d*C,z*C))


def curb(x,d,w,depth):
    bpy.ops.mesh.primitive_cube_add(size=1,location=at(x+w/2,d+depth/2,.036))
    obj=bpy.context.object
    obj.name='游戏剖切墙边'
    obj.dimensions=(w*C,depth*C,.072*C)
    obj.data.materials.append(bpy.data.materials['墙顶 · 暖灰白哑光涂层'])


curb(-.08,0,.08,room_depth)
curb(0,room_depth,door_left,.08)
curb(door_right,room_depth,room_width-door_right,.08)

r=scene.render
r.resolution_x,r.resolution_y=1672,941
r.resolution_percentage=100
r.pixel_aspect_x,r.pixel_aspect_y=.89,1
direction=Vector((-1.55,-10,14)).normalized()
rotation=(-direction).to_track_quat('-Z','Y')
right,up=rotation@Vector((1,0,0)),rotation@Vector((0,1,0))
bpy.context.view_layer.update()
boxes=[obj.matrix_world@Vector(v) for obj in scene.objects if obj.type=='MESH' and not obj.hide_render for v in obj.bound_box]
x=[p.dot(right) for p in boxes]
y=[p.dot(up) for p in boxes]
aspect=r.resolution_x*r.pixel_aspect_x/r.resolution_y
camera=bpy.data.objects.new('洗衣房游戏漫游镜头',bpy.data.cameras.new('洗衣房游戏漫游镜头'))
scene.collection.objects.link(camera)
camera.data.type='ORTHO'
camera.data.ortho_scale=max(max(x)-min(x),(max(y)-min(y))*aspect)*1.045
camera.location=right*((min(x)+max(x))/2)+up*((min(y)+max(y))/2)+direction*27
camera.rotation_euler=rotation.to_euler()
scene.camera=camera

for name,pos,aim,power,size,color in (
    ('窗侧冷光',(-1,-1,4),(2,1.6,0),2450,5.9,(.82,.90,1)),
    ('室内散射',(4.9,3.4,3.7),(3,1.7,0),2050,6.8,(.92,.96,1)),
):
    data=bpy.data.lights.new(name,'AREA')
    data.shape,data.size,data.energy,data.color='DISK',size,power,color
    lamp=bpy.data.objects.new(name,data)
    scene.collection.objects.link(lamp)
    lamp.location=at(*pos)
    lamp.rotation_euler=(at(*aim)-lamp.location).to_track_quat('-Z','Y').to_euler()
bpy.context.view_layer.update()


def project(x,d,z=0):
    uv=world_to_camera_view(scene,camera,at(x,d,z))
    return [round(uv.x*100,6),round((1-uv.y)*100,6)]


points={
    'exitA':(1.4,.26),'entryA':(1.40,.70), 'exitB':(4.305,4.24),'entryB':(4.305,3.87),
    'counter':(2.84,3.78),'longCounter':(1.73,1.08),'shelf':(5.30,1.82),'table':(4.23,2.68),
}
obstacles=[footprint(name) for name in ('直柜台 · 长箱主体','参照柜 · 远侧纵向格柜','后横柜 · 仅有两列实拍可辨',
           '中央远排柜 · 草图待核','中央近排柜 · 5列×3层','工作台台面','后侧柜台体 · 草图',
           '衣篮 1 底','衣篮 2 底','R1 · 右墙格柜','R2 · 右墙格柜')]
l_shape=scene.objects['L 形柜台箱体 · 草图']
plan=[l_shape.matrix_world@v.co for v in l_shape.data.vertices]
x0,x1,x2=sorted({round(v.x/C,5) for v in plan})
d0,d1,d2=sorted({round(-v.y/C,5) for v in plan})
obstacles.extend(([x0,d0,x1,d2],[x1,d1,x2,d2]))
data={'origin':project(0,0),'basisX':project(1,0),'basisY':project(0,1),'size':[room_width,room_depth],
      'points':{k:project(*point) for k,point in points.items()},'obstacles':obstacles}
(out/'laundry-projection.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')

scene.render.engine='CYCLES'
scene.cycles.device='CPU'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
r.film_transparent=True
r.image_settings.file_format='PNG'
r.image_settings.color_mode='RGBA'
r.filepath=str(out/'laundry-source.png')
scene.view_settings.exposure=-.28
bpy.ops.render.render(write_still=True)

graph=bpy.context.evaluated_depsgraph_get()
width,height=r.resolution_x//2,r.resolution_y//2
frame=camera.data.view_frame(scene=scene)
left,right=min(p.x for p in frame),max(p.x for p in frame)
bottom,top=min(p.y for p in frame),max(p.y for p in frame)
down=rotation@Vector((0,0,-1))
rows=bytearray((width+1)*height)
for j in range(height):
    py=top+(bottom-top)*(j+.5)/height
    for i in range(width):
        px=left+(right-left)*(i+.5)/width
        hit,point,*_=scene.ray_cast(graph,camera.matrix_world@Vector((px,py,0)),down,distance=55)
        if hit and point.z>.11:
            foot=project(point.x/C,-point.y/C)[1]
            rows[j*(width+1)+i+1]=max(1,min(255,round(foot*2.55)))

def chunk(tag,data):
    return struct.pack('!I',len(data))+tag+data+struct.pack('!I',zlib.crc32(tag+data))

header=struct.pack('!IIBBBBB',width,height,8,0,0,0,0)
(out/'laundry-depth.png').write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',header)
    +chunk(b'IDAT',zlib.compress(rows))+chunk(b'IEND',b''))
