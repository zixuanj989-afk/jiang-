"""Bake the game view, floor coordinates and foreground depth from the approved Blender file."""

import json
from pathlib import Path
import struct
import sys
import zlib

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector


output = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
output.mkdir(parents=True, exist_ok=True)
scene = bpy.data.scenes['00 教室 · 完整可编辑工程']
bpy.context.window.scene = scene


def cut_shell():
    for collection in ('屋顶', '顶梁、风扇与吊灯', '右墙、门、窗和窗帘', '右墙洞口上部', '后墙'):
        for obj in list(scene.collection.children[collection].all_objects):
            obj.hide_render = True

    for obj in scene.collection.children['左墙洞口上部'].all_objects:
        if '洞口上方墙体' in obj.name:
            for v in obj.data.vertices:
                v.co.z = min(v.co.z, 2.78 - obj.location.z)
    obj = scene.objects['04l · 侧墙墙身']
    for v in obj.data.vertices:
        v.co.z = min(v.co.z, 2.78 - obj.location.z)

    def wall(x0, x1, depth0, depth1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=((x0+x1)/2, -(depth0+depth1)/2, .11))
        box = bpy.context.object
        box.name = '教室游戏视图 · 剖切墙线'
        box.dimensions = (x1-x0, depth1-depth0, .22)
        box.data.materials.append(bpy.data.materials['上墙浅灰白腻子'])

    wall(0, 9, 8.05, 8.22)
    for a,b in [(0,.12),(1.16,1.52),(3.80,4.23),(6.53,6.89),(7.93,8.05)]:
        wall(9, 9.17, a, b)

    # Show the playable rear door open, using its existing leaf and hardware.
    pivot = Vector((-.027,-6.940,0))
    rotate = Matrix.Translation(pivot) @ Matrix.Rotation(1.43,4,'Z') @ Matrix.Translation(-pivot)
    for title in ('木门','木门嵌板','门扇压线、合页、执手与锁芯'):
        obj = scene.objects['04l · '+title]
        transform = obj.matrix_world.copy()
        local = transform.inverted() @ rotate @ transform
        for vert in obj.data.vertices:
            if (transform @ vert.co).y < -6.88:
                vert.co = local @ vert.co


def make_camera():
    r = scene.render
    r.resolution_x, r.resolution_y = 1672, 941
    r.resolution_percentage = 100
    r.pixel_aspect_x, r.pixel_aspect_y = .49, 1
    direction = Vector((2.7, -15, 17)).normalized()
    rotation = (-direction).to_track_quat('-Z','Y')
    right, up = rotation @ Vector((1,0,0)), rotation @ Vector((0,1,0))
    bpy.context.view_layer.update()
    boxes = [obj.matrix_world @ Vector(v) for obj in scene.objects
             if obj.type == 'MESH' and not obj.hide_render for v in obj.bound_box]
    min_x, max_x = min(p.dot(right) for p in boxes), max(p.dot(right) for p in boxes)
    min_y, max_y = min(p.dot(up) for p in boxes), max(p.dot(up) for p in boxes)
    width = max_x-min_x
    height = max_y-min_y
    aspect = r.resolution_x*r.pixel_aspect_x/(r.resolution_y*r.pixel_aspect_y)
    camera = bpy.data.objects.new('固定教室游戏视图',bpy.data.cameras.new('固定教室游戏视图'))
    scene.collection.objects.link(camera)
    camera.location = right*((min_x+max_x)/2) + up*((min_y+max_y)/2) + direction*26
    camera.rotation_euler = rotation.to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = max(width, height*aspect)*1.055
    scene.camera = camera
    return camera


def lighting():
    for obj in list(scene.objects):
        if obj.type == 'LIGHT':
            obj.hide_render = True
    for name, pos, aim, power, size, color in (
        ('窗侧天光', (-2,-3.3,7.4), (4.2,-3.9,0), 1450, 6.7, (.75,.86,1)),
        ('高窗反射', (7.4,-2.6,6.2), (4.7,-4.1,0), 660, 5.4, (.94,.95,1)),
        ('后侧补光', (3.7,-9.2,6.4), (4.7,-4.9,0), 520, 5.3, (.76,.87,1)),
    ):
        data = bpy.data.lights.new(name,'AREA')
        data.shape,data.size,data.energy,data.color = 'DISK',size,power,color
        lamp = bpy.data.objects.new(name,data)
        scene.collection.objects.link(lamp)
        lamp.location = pos
        lamp.rotation_euler = (Vector(aim)-lamp.location).to_track_quat('-Z','Y').to_euler()


def bake_occlusion(camera, project):
    for obj in list(scene.objects):
        if obj.hide_render:
            obj.hide_set(True)
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    width, height = scene.render.resolution_x//2, scene.render.resolution_y//2
    frame = camera.data.view_frame(scene=scene)
    left, right = min(p.x for p in frame), max(p.x for p in frame)
    bottom, top = min(p.y for p in frame), max(p.y for p in frame)
    direction = camera.matrix_world.to_quaternion() @ Vector((0,0,-1))
    rows = bytearray((width+1)*height)
    for row in range(height):
        y = top + (bottom-top)*(row+.5)/height
        for col in range(width):
            x = left + (right-left)*(col+.5)/width
            origin = camera.matrix_world @ Vector((x,y,0))
            hit, point, _, _, obj, _ = scene.ray_cast(graph,origin,direction,distance=55)
            if hit and point.z > .105 and not obj.name.startswith('platform · '):
                foot = project(point.x,-point.y)[1]
                rows[row*(width+1)+col+1] = max(1,min(255,round(foot*2.55)))

    def chunk(tag, data):
        return struct.pack('!I',len(data)) + tag + data + struct.pack('!I',zlib.crc32(tag+data))

    header = struct.pack('!IIBBBBB',width,height,8,0,0,0,0)
    (output/'classroom-depth.png').write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR',header)
        + chunk(b'IDAT',zlib.compress(rows)) + chunk(b'IEND',b''))


cut_shell()
camera = make_camera()
lighting()
bpy.context.view_layer.update()


def project(x, depth, z=0):
    uv = world_to_camera_view(scene,camera,Vector((x,-depth,z)))
    return [round(uv.x*100,6),round((1-uv.y)*100,6)]


points = {
    'entry': (.62,7.38), 'exit': (.25,7.40), 'desk': (3.33,4.41),
    'water': (3.33,3.41), 'display': (4.46,1.94), 'leader': (5.66,3.41), 'neighbor': (5.66,5.41),
}
layout = {'origin':project(0,0),'xAxis':project(1,0),'yAxis':project(0,1),
          'points':{name:project(*p) for name,p in points.items()},'floorSize':[9,8.05]}
for name,p in layout['points'].items():
    assert all(0 < v < 100 for v in p), (name,p)

desk_seats = [o for o in scene.objects if o.type=='EMPTY' and '座位' in o]
assert len(desk_seats) == 40
obstacles = []
for seat in sorted(desk_seats,key=lambda o:(o['排'],o['组'],o['座位'])):
    chair = scene.objects[seat.name + ' · 椅子']
    x,d = seat.location.x,-seat.location.y
    has_bag = any('挂椅背的书包' in o.name for o in chair.children)
    obstacles.extend([[x-.36,d-.22,x+.36,d+.22],
                      [x-.186,d+.192,x+.186,d+(.64 if has_bag else .486)]])
layout['obstacles'] = [[round(v,4) for v in b] for b in obstacles] + [
    [.48,.08,.99,.445], [.50,7.62,8.50,8.05], [3.84,1.035,5.16,1.615], [0,6.90,.94,7.10],
]
(output/'classroom-projection.json').write_text(json.dumps(layout,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 28
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 7
scene.render.threads_mode, scene.render.threads = 'FIXED', 14
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = str(output/'classroom-source.png')
scene.view_settings.view_transform = 'AgX'
bpy.ops.render.render(write_still=True)
bake_occlusion(camera,project)
