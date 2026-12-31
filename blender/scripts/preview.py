"""Contact sheet of exported GLBs, so what is inspected is what the game loads.

blender -b --factory-startup --python blender/scripts/preview.py -- out.png columns name [name...]

Write a name as name@90 to see it straight on, turned that many degrees, for reference sheets.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
out, cols, *names = sys.argv[sys.argv.index("--") + 1:]
cols = int(cols)
manifest = json.loads((ROOT / "blender/assets.json").read_text(encoding="utf8"))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
for i, name in enumerate(names):
    name, _, turn = name.partition("@")
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(ROOT / "public/models" / manifest[name]["category"] / f"{name}.glb"))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        o.hide_render = o.name.startswith("COL_")
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" and not o.hide_render for c in o.bound_box]
    lo = Vector(min(p[k] for p in pts) for k in range(3))
    hi = Vector(max(p[k] for p in pts) for k in range(3))
    k = 1.0 / (hi - lo).length
    root = next(o for o in new if o.parent is None)
    holder = bpy.data.objects.new("holder", None)
    scene.collection.objects.link(holder)
    root.parent = holder
    holder.scale = (k,) * 3
    holder.rotation_mode = "XYZ"
    holder.rotation_euler = (0, 0, math.radians(float(turn))) if turn else (math.radians(18), 0, math.radians(28))
    bpy.context.view_layer.update()
    spot = Vector(((i % cols) * 1.02, 0, -(i // cols) * 0.95))
    holder.location = spot - holder.matrix_world.to_3x3() @ ((lo + hi) / 2)
rows = math.ceil(len(names) / cols)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
cam.data.type = "ORTHO"
cam.data.ortho_scale = max(cols * 1.02, rows * 0.95)
cam.location = ((cols - 1) * 0.51, -10, -(rows - 1) * 0.475)
cam.rotation_euler = (math.pi / 2, 0, 0)
scene.camera = cam
for rot, power in (((50, 0, -35), 3.2), ((60, 0, 120), 1.0)):
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = power
    sun.rotation_euler = [math.radians(r) for r in rot]
    scene.collection.objects.link(sun)
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (0.32, 0.36, 0.4, 1)
scene.view_settings.view_transform = "Standard"
size = 1500
scene.render.resolution_x = size if cols * 1.02 >= rows * 0.95 else int(size * cols * 1.02 / (rows * 0.95))
scene.render.resolution_y = int(size * rows * 0.95 / (cols * 1.02)) if cols * 1.02 >= rows * 0.95 else size
scene.render.filepath = str(Path(out).resolve())
bpy.ops.render.render(write_still=True)
