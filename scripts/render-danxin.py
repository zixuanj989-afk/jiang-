"""Bake the V1.02 pavilion into the same projected room layers as the dorm."""
import json
from pathlib import Path
import struct
import sys
import zlib

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

output = Path(sys.argv[sys.argv.index("--") + 1])
output.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
asset = bpy.data.collections['丹心亭｜可编辑建筑']
base, lower, upper = [bpy.data.collections[name] for name in ('台基与柱网', '下檐与彩画', '上檐与挂落')]
scene.view_layers['拆檐核对'].use = False
stage = bpy.data.collections['92 材质预览背景']
stage.hide_render = True
scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value = (.48, .62, .76, 1)
scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value = .46
scene.render.engine = 'CYCLES'
scene.cycles.samples = 20
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.exposure = .35

def render(name, camera, width, height):
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.filepath = str(output / f'{name}.png')
    bpy.ops.render.render(write_still=True)

def camera(name, position, target, scale):
    data = bpy.data.cameras.new(name)
    data.type = 'ORTHO'
    data.ortho_scale = scale
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = position
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj

overview = camera('外观', (7.5, -17, 7.0), (0, 0, 3.75), 12)
if '--walk-only' not in sys.argv:
    render('front', overview, 1200, 920)
    render('roof', bpy.data.objects['细化｜上檐瓦面'], 1200, 860)

interior_light = bpy.data.lights.new('仰看天井补光', 'AREA')
interior_light.energy = 210
interior_light.size = 3.4
interior = bpy.data.objects.new(interior_light.name, interior_light)
scene.collection.objects.link(interior)
interior.location.z = 1.6
interior.rotation_euler.x = 3.14159
if '--walk-only' not in sys.argv:
    render('ceiling', bpy.data.objects['细化｜亭内仰视'], 1200, 830)
interior.hide_render = True

lower.hide_render = upper.hide_render = True
bpy.context.view_layer.update()
for pillar in base.all_objects:
    if not pillar.name.startswith('朱红圆柱'):
        continue
    start = min((pillar.matrix_world @ Vector(corner)).z for corner in pillar.bound_box)
    amount = .22 if pillar.location.y > 2.6 else .25 if pillar.location.y < 0 else .29
    pillar.location.z = start + (pillar.location.z-start)*amount
    pillar.scale.z *= amount

# One small paved landing provides visible ground before the documented stair.
vertices = [(x,y,-.009) for x,y in [(-1.26,-5.10),(1.26,-5.10),(1.26,-4.02),(-1.26,-4.02)]]
mesh = bpy.data.meshes.new('石阶前铺地')
mesh.from_pydata(vertices, [], [(0,1,2,3)])
mesh.materials.append(bpy.data.materials['暖灰铺地'])
landing = bpy.data.objects.new(mesh.name, mesh)
scene.collection.objects.link(landing)

focus = Vector((0,-.72,.30))
walk = camera('游戏斜俯视',focus + Vector((0,-10.5,11.5)),focus,13.1)
render('walk', walk, 1600, 900)

def project(point):
    p = world_to_camera_view(scene, walk, Vector(point))
    return [round(p.x*100,6), round((1-p.y)*100,6)]

# A continuous foot height over the treads avoids abrupt sprite jumps.
def floor_z(y):
    return .426 * min(1, max(0, (y+4.49)/1.16))

info = {name: project(point) for name, point in {
    'origin': (0,0,0), 'xAxis': (1,0,0), 'yAxis': (0,1,0), 'zAxis': (0,0,1)
}.items()}
(output/'projection.json').write_text(json.dumps(info), encoding='utf-8')

# Like the dorm mask, store each raised pixel's depth in room percentages.
removed_roofs=set(asset.all_objects)-set(base.all_objects)
for obj in scene.objects:
    obj.hide_set(obj.hide_render or obj in removed_roofs)
bpy.context.view_layer.update()
depsgraph = bpy.context.evaluated_depsgraph_get()
width,height = 800,450
frame = walk.data.view_frame(scene=scene)
left,right = min(v.x for v in frame),max(v.x for v in frame)
low,high = min(v.y for v in frame),max(v.y for v in frame)
direction = walk.matrix_world.to_quaternion() @ Vector((0,0,-1))
matrix = walk.matrix_world.copy()
rows = bytearray((width+1)*height)
for row in range(height):
    y = high+(low-high)*(row+.5)/height
    for col in range(width):
        x = left+(right-left)*(col+.5)/width
        hit, point, _, _, obj, _ = scene.ray_cast(depsgraph, matrix@Vector((x,y,0)),direction,distance=40)
        if hit and obj.name.startswith(('石坐凳','朱红圆柱','石柱础','石阶矮侧石','侧石卷首')):
            ground_y = project((point.x,point.y,floor_z(point.y)))[1]
            rows[row*(width+1)+col+1] = min(255,max(0,round(ground_y*2.55)))

def chunk(tag,data):
    return struct.pack('!I',len(data))+tag+data+struct.pack('!I',zlib.crc32(tag+data))

header = struct.pack('!IIBBBBB',width,height,8,0,0,0,0)
(output/'depth.png').write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',header)
    +chunk(b'IDAT',zlib.compress(rows))+chunk(b'IEND',b''))
