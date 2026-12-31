"""Build assets: model, save the .blend source, export the GLB, write a report.

blender -b --factory-startup --python blender/scripts/build.py -- --category furniture [--only mesa,silya]
Normally run through: npm run assets
"""
import argparse
import importlib
import json
import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True

from lib.builder import REGISTRY, Asset  # noqa: E402


def forget_folders():
    """Blender's window layout remembers the user's own folder. Keep it out of the saved file."""
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == "FILE_BROWSER" and space.params:
                    # Fill the whole field first: a short value alone leaves the old text behind it.
                    space.params.directory = b"/" * 1000
                    space.params.directory = b"//"


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--category", required=True)
    args.add_argument("--only", default="")
    args.add_argument("--report", required=True)
    opt = args.parse_args(sys.argv[sys.argv.index("--") + 1:])
    importlib.import_module(f"assets.{opt.category}")
    only = set(filter(None, opt.only.split(",")))
    report = {}
    for name, spec in REGISTRY.items():
        if only and name not in only:
            continue
        bpy.ops.wm.read_factory_settings(use_empty=True)
        a = Asset(name)
        spec["build"](a)
        a.realise()
        source = ROOT / "blender" / opt.category / f"{name}.blend"
        target = ROOT / "public" / "models" / opt.category / f"{name}.glb"
        for p in (source, target):
            p.parent.mkdir(parents=True, exist_ok=True)
        bpy.context.preferences.filepaths.save_version = 0
        forget_folders()
        bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True)
        bpy.ops.export_scene.gltf(
            filepath=str(target), export_format="GLB", export_yup=True, export_apply=False,
            export_animations=False, export_image_format="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_cameras=False, export_lights=False,
        )
        report[name] = {k: v for k, v in spec.items() if k != "build"} | {
            "parts": [p[0] for p in a.parts], "sockets": [s[0] for s in a.sockets], "colliders": len(a.cols),
        }
    Path(opt.report).write_text(json.dumps(report), encoding="utf8")
    print(f"BUILT {opt.category}: {len(report)}")


main()
