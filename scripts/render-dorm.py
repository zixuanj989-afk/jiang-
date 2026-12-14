"""Bake the level game composition from the V17 Blender model."""
import argparse
import json
import math
from pathlib import Path
import struct
import sys
import zlib

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
parser.add_argument("--preview", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
args.output.mkdir(parents=True, exist_ok=True)

scene = bpy.context.scene
bpy.context.view_layer.update()


def bounds(objects):
    points = [obj.matrix_world @ Vector(corner) for obj in objects for corner in obj.bound_box]
    return (Vector(tuple(min(p[i] for p in points) for i in range(3))),
            Vector(tuple(max(p[i] for p in points) for i in range(3))))


def correct_model():
    bags = [o for o in scene.objects if o.name.startswith(("Detail_Bag_Rear_", "Detail_Bag_Left_"))]
    assert len(bags) == 12, [o.name for o in bags]
    for obj in bags:
        bpy.data.objects.remove(obj, do_unlink=True)

    wc = [o for o in scene.objects if o.name.startswith(("WC_Base_", "WC_Recess_"))]
    assert len(wc) == 5
    x0 = bounds([scene.objects["Wall_Bath_Long_0_0"]])[1].x
    x1 = bounds([scene.objects["Rear_Exterior_Right"]])[0].x
    y0 = bounds([scene.objects["Wall_Dorm_Balcony_04_0"]])[1].y
    y1 = bounds([scene.objects["Wall_Bathroom_Cross"]])[0].y
    center = Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0))
    old_center = sum(bounds(wc), Vector()) / 2
    delta = Vector((center.x - old_center.x, center.y - old_center.y, 0))
    for obj in wc:
        obj.location += delta
    bpy.context.view_layer.update()
    new_center = sum(bounds(wc), Vector()) / 2
    assert (new_center.xy - center.xy).length < 1e-5
    assert all(bounds(wc)[0][i] > lo and bounds(wc)[1][i] < hi
               for i, lo, hi in ((0, x0, x1), (1, y0, y1)))
    print("WC center", tuple(center), "clear bounds", (x0, y0, x1, y1), flush=True)

    # The old 65-degree display pose puts the leaf across the centered fixture.
    # At 90 degrees it rests along the stall's front wall.
    hinge = scene.objects["BathDoor_1_Hinge_INWARD"]
    hinge.rotation_euler.z = math.radians(-90)
    bpy.context.view_layer.update()
    door_parts = [obj for obj in hinge.children_recursive if obj.type in {'MESH', 'CURVE'}]
    assert door_parts and bounds(door_parts)[1].y < bounds(wc)[0].y
    if not args.preview:
        bpy.ops.wm.save_as_mainfile(filepath=str(args.output / "Dorm_V1_17_Layout.blend"), relative_remap=True)


def cut_wall(obj, top):
    low, high = bounds([obj])
    if low.z >= top:
        obj.hide_render = True
    elif high.z > top:
        new_height = top - low.z
        obj.scale.z *= new_height / (high.z - low.z)
        obj.location.z -= (high.z - top) / 2


def swap_wet_area_sides():
    # The room's floor and entrance stay in place. Reflect the grouped fixtures,
    # dividers and internal doors across the center of the wet-area aisle.
    prefixes = ("Wash_", "Rack_", "Detail_Toiletry", "V14_Toiletry",
                "Detail_Basin", "Wall_Bath", "Wall_Back_Shower",
                "Wall_Balcony_Parapet", "BathDoor", "WC_", "Window_Bathroom")
    mirror = Matrix.Translation((2.93, 0, 0)) @ Matrix.Diagonal((-1, 1, 1, 1))
    selected = {o: mirror @ o.matrix_world for o in scene.objects if o.name.startswith(prefixes)}
    roots = [o for o in selected if o.parent not in selected]
    for obj in roots:
        obj.matrix_world = selected[obj]
    bpy.context.view_layer.update()
    for obj, target in selected.items():
        assert (obj.matrix_world.translation - target.translation).length < .0001, obj.name
    assert bounds([scene.objects['WC_Recess_Bottom']])[0].x < 1.0


def make_game_view():
    swap_wet_area_sides()
    for obj in scene.objects:
        name = obj.name
        if name.startswith(("Human", "Ceiling", "Light_", "Rear_Exterior_Right",
                            "Wall_Right_Upper", "FrontDoor", "Curtain", "Drape_",
                            "NetWire_", "Window_Front")):
            obj.hide_render = True
        elif name.startswith(("Wall_Left_Upper", "Rear_Exterior_Left")):
            obj.hide_render = False
            cut_wall(obj, 1.49)
        elif name.startswith(("Wall_Front", "Wall_Dorm_Balcony")):
            obj.hide_render = False
            cut_wall(obj, .49 if name.startswith("Wall_Front") else .77)
        elif name.startswith(("Wall_Bath", "Wall_Back_Shower", "Wall_Balcony_Parapet")):
            cut_wall(obj, 1.14 if name.startswith("Wall_Back") else .84)
        elif name.startswith(("Window_Dorm_Balcony", "Window_Bathroom", "InnerDoor", "BathDoor")):
            obj.hide_render = True
    for obj in scene.objects:
        if obj.type == "LIGHT":
            obj.hide_render = True

    camera_data = bpy.data.cameras.new("Game dorm view")
    camera = bpy.data.objects.new(camera_data.name, camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    focus = Vector((1.48, 4.375, .83))
    camera.location = focus + Vector((8.0, 0, 24.0))
    camera.rotation_euler = (focus - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera_data.type = 'ORTHO'
    camera_data.ortho_scale = 9.24

    def area_light(name, position, target, watts, size, color):
        data = bpy.data.lights.new(name, 'AREA')
        data.energy, data.shape, data.size, data.color = watts, 'DISK', size, color
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        light.location = position
        light.rotation_euler = (Vector(target) - light.location).to_track_quat("-Z", "Y").to_euler()

    area_light("Window daylight", (-3.8, 7.9, 7.7), (1.4, 4.8, 0), 1120, 4, (.69, .83, 1.0))
    area_light("Morning bounce", (3.8, 2.0, 6.2), (1.2, 4.0, 0), 430, 5, (.79, .86, 1.0))
    area_light("Hall fill", (2, .2, 4.8), (1.5, 3.5, 0), 315, 4, (.77, .87, 1.0))
    scene.world = bpy.data.worlds.new("Dorm soft sky")
    nodes = scene.world.node_tree.nodes
    sky = nodes.new('ShaderNodeBackground')
    output = nodes.new('ShaderNodeOutputWorld')
    scene.world.node_tree.links.new(sky.outputs['Background'], output.inputs['Surface'])
    sky.inputs['Color'].default_value = (.36, .46, .56, 1)
    sky.inputs['Strength'].default_value = .31

    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 16 if args.preview else 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1672
    scene.render.resolution_y = 941
    scene.render.pixel_aspect_x = 1 / .78
    scene.render.resolution_percentage = 50 if args.preview else 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(args.output / ("preview.png" if args.preview else "dorm-room.png"))
    scene.view_settings.view_transform = 'AgX'
    bpy.context.view_layer.update()

    def project(point):
        p = world_to_camera_view(scene, camera, Vector(point))
        return [round((1 - p.x) * 100, 5), round((1 - p.y) * 100, 5)]

    points = {
        "origin": project((0, 0, 0)),
        "xAxis": project((1, 0, 0)),
        "yAxis": project((0, 1, 0)),
        "spawn": project((1.30, 2.6, 0)),
        "entry": project((1.46, .54, 0)),
        "bed": project((1.12, 2.85, 0)),
        "locker": project((2.12, 1.20, 0)),
        "wash": project((2.20, 7.85, 0)),
        "roommate": project((1.82, 4.25, 0)),
        "window": project((.76, 5.80, 0)),
        "exit": project((1.465, .24, 0)),
    }
    for key, point in points.items():
        assert all(0 <= value <= 100 for value in point), (key, point)
    (args.output / "projection.json").write_text(json.dumps(points, indent=2), encoding="utf-8")
    bpy.ops.render.render(write_still=True)
    if not args.preview:
        bake_occlusion(scene, camera, project, args.output / "dorm-depth.png")


def bake_occlusion(scene, camera, project, output):
    # Each pixel stores where the frontmost surface meets the floor vertically.
    # Pixels with floor itself or empty background do not cover the character.
    for obj in scene.objects:
        obj.hide_set(obj.hide_render)
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    width, height = scene.render.resolution_x // 2, scene.render.resolution_y // 2
    corners = camera.data.view_frame(scene=scene)
    left, right = min(v.x for v in corners), max(v.x for v in corners)
    low, high = min(v.y for v in corners), max(v.y for v in corners)
    direction = camera.matrix_world.to_quaternion() @ Vector((0, 0, -1))
    rows = bytearray((width + 1) * height)
    for row in range(height):
        y = high + (low - high) * (row + .5) / height
        for col in range(width):
            x = right + (left - right) * (col + .5) / width
            start = camera.matrix_world @ Vector((x, y, 0))
            hit, point, _, _, _, _ = scene.ray_cast(depsgraph, start, direction, distance=45)
            if hit and point.z > .035:
                ground_y = project((point.x, point.y, 0))[1]
                rows[row * (width + 1) + col + 1] = min(255, max(0, round(ground_y * 2.55)))

    def chunk(tag, data):
        return struct.pack('!I', len(data)) + tag + data + struct.pack('!I', zlib.crc32(tag + data))

    image_header = struct.pack('!IIBBBBB', width, height, 8, 0, 0, 0, 0)
    output.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', image_header)
                       + chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b''))


if Path(bpy.data.filepath).name == "Dorm_V1_16_Materials.blend":
    correct_model()
else:
    assert Path(bpy.data.filepath).name == "Dorm_V1_17_Layout.blend"
make_game_view()
