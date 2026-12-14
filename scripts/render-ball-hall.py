"""Bake the walkable room and matching foreground map from the editable hall model."""
from pathlib import Path
import json
import struct
import sys
import zlib

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

output = Path(sys.argv[sys.argv.index('--') + 1])
output.mkdir(parents=True, exist_ok=True)
main = bpy.data.scenes['00 小球馆 · 完整材质场景']
room = bpy.data.scenes['01 拆顶轴测']
bpy.context.window.scene = room
render = room.render


def setup(scene, size, name):
    render = scene.render
    render.engine = 'BLENDER_WORKBENCH'
    render.resolution_x, render.resolution_y = size
    render.resolution_percentage = 100
    render.film_transparent = True
    render.image_settings.file_format = 'PNG'
    render.image_settings.color_mode = 'RGBA'
    shading = scene.display.shading
    shading.studio_light = 'paint.sl'
    shading.show_shadows = False
    shading.show_cavity = True
    shading.cavity_type = 'BOTH'
    shading.color_type = 'MATERIAL'
    scene.view_settings.view_transform = 'Standard'
    render.filepath = str(output / (name + '.png'))


def set_shot(camera, eye, target, lens=None):
    camera.location = eye
    camera.rotation_euler = (Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    if lens:
        camera.data.type = 'PERSP'
        camera.data.lens = lens
    bpy.context.view_layer.update()


def chunk(tag, data):
    return struct.pack('!I', len(data)) + tag + data + struct.pack('!I', zlib.crc32(tag+data))


def depth(camera, basis):
    width, height = render.resolution_x//2, render.resolution_y//2
    corners = camera.data.view_frame(scene=room)
    left, right = min(v.x for v in corners), max(v.x for v in corners)
    low, high = min(v.y for v in corners), max(v.y for v in corners)
    matrix = camera.matrix_world
    direction = matrix.to_quaternion() @ Vector((0,0,-1))
    graph = bpy.context.evaluated_depsgraph_get()
    y0, dx, dy = basis[0][1], basis[1][1]-basis[0][1], basis[2][1]-basis[0][1]
    rows = bytearray((width+1)*height)
    for row in range(height):
        y = high + (low-high)*(row+.5)/height
        for col in range(width):
            x = left + (right-left)*(col+.5)/width
            start = matrix @ Vector((x,y,0))
            hit,p,*_ = room.ray_cast(graph,start,direction,distance=250)
            if hit and p.z>.072:
                foot = y0+dx*p.x+dy*p.y
                rows[row*(width+1)+col+1] = max(1,min(255,round(foot*2.55)))
    header = struct.pack('!IIBBBBB',width,height,8,0,0,0,0)
    (output/'ball-hall-depth.png').write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',header)
                                               +chunk(b'IDAT',zlib.compress(rows))+chunk(b'IEND',b''))


camera = room.camera
render.image_settings.color_mode = 'RGBA'
setup(room,(2048,1152),'ball-hall-walk')
direction = Vector((18,-4.5,22)).normalized()
rotation = (-direction).to_track_quat('-Z','Y')
right,up = rotation @ Vector((1,0,0)),rotation @ Vector((0,1,0))
for obj in room.objects:
    if obj.type=='LIGHT':
        obj.hide_render=True
bpy.context.view_layer.update()
bounds = [obj.matrix_world @ Vector(v) for obj in room.objects if obj.type=='MESH'
          and not obj.hide_render for v in obj.bound_box]
u0,u1 = min(v.dot(right) for v in bounds),max(v.dot(right) for v in bounds)
v0,v1 = min(v.dot(up) for v in bounds),max(v.dot(up) for v in bounds)
camera.data.type = 'ORTHO'
camera.data.ortho_scale = max(u1-u0,(v1-v0)*2048/1152)*1.10
camera.location = right*((u0+u1)*.5) + up*((v0+v1)*.5) + direction*82
camera.rotation_euler = rotation.to_euler()
bpy.context.view_layer.update()


def project(x,y):
    p = world_to_camera_view(room,camera,Vector((x,y,0)))
    return [round(p.x*100,7),round((1-p.y)*100,7)]


basis = [project(0,0),project(1,0),project(0,1)]
net_bases = [obj for obj in room.objects if '配重座' in obj.name]
obstacles = []
for obj in net_bases:
    corners = [obj.matrix_world @ Vector(v) for v in obj.bound_box]
    obstacles.append([round(min(v.x for v in corners)-.19,3),round(max(v.x for v in corners)+.19,3),
                      round(min(v.y for v in corners)-.19,3),round(max(v.y for v in corners)+.19,3)])
layout = {'origin':basis[0],'basisX':basis[1],'basisY':basis[2],'bases':obstacles}
(output/'ball-hall-projection.json').write_text(json.dumps(layout,separators=(',',':')),encoding='utf8')
if '--keep-depth' not in sys.argv or not (output/'ball-hall-depth.png').exists():
    depth(camera,basis)
bpy.ops.render.render(write_still=True)

# A material pass keeps painted court lines visible after the illustration ink pass.
# All geometry still occludes the lines, including equipment on the back court.
colors = [(material,tuple(material.diffuse_color)) for material in bpy.data.materials]
for material,_ in colors:
    material.diffuse_color = (1,1,1,1) if material.name.startswith('球场 · 暖白场线') else (0,0,0,1)
room.display.shading.light = 'FLAT'
room.display.shading.show_cavity = False
render.filepath = str(output/'ball-hall-court-mask.png')
bpy.ops.render.render(write_still=True)
for material,color in colors:
    material.diffuse_color = color

for scene_name,filename,eye,target,lens in [
    ('05 远端功能区','ball-hall-climb',(12.6,36.8,2.32),(9.8,50.5,3.74),19),
    ('06 器材与场线','ball-hall-equipment',(9.6,37.0,5.65),(7.4,46.8,.48),18.5),
    ('09 窗墙钢网架','ball-hall-courts',(14.8,8.6,1.77),(7.9,34.0,2.45),19),
]:
    scene = bpy.data.scenes[scene_name]
    bpy.context.window.scene = scene
    setup(scene,(1400,900),filename)
    set_shot(scene.camera,eye,target,lens)
    bpy.ops.render.render(write_still=True)
