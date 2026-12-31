"""Shared colours (sRGB hex) and material templates. Every asset uses only these."""
import bpy

WOOD = 0x8A6442
WOOD_DARK = 0x5A3F2C
WOOD_PALE = 0xAE8A5C
NARRA = 0x7A4327
BAMBOO = 0xB79C62
BLOCK = 0x9B9890
CONCRETE = 0x8B8880
PAINT = 0x9DB8A6       # faded green, lower walls
PAINT_TRIM = 0x5F8078
FLOOR_RED = 0x8E4334   # waxed red cement floor
IRON = 0x3F4244
STEEL = 0x9CA3A6
ALUMINIUM = 0xB9BDBD
BRASS = 0xC09A4C
GI = 0x9BA3A3
RUST = 0x8D5A3B
CREAM = 0xE8DFC8
PAPER = 0xE9E1CB
WHITE = 0xE4E3DC
BLACK = 0x2B2A2A
RED = 0xA63D32
BLUE = 0x3F6F8F
GREEN = 0x5F7F55
YELLOW = 0xD9AE4B
CLAY = 0x9C5B3E
SKIN = 0xA9744F


def linear(hexcode):
    out = []
    for shift in (16, 8, 0):
        c = ((hexcode >> shift) & 255) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return out


# name: roughness, metallic, alpha, double-sided
SOLID = {
    "matte": (0.92, 0.0, 1.0, False),
    "gloss": (0.38, 0.0, 1.0, False),
    "metal": (0.42, 0.65, 1.0, False),
    "sheet": (0.85, 0.0, 1.0, True),
    "leafy": (1.0, 0.0, 1.0, True),
    "gi": (0.55, 0.35, 1.0, True),
    "glass": (0.12, 0.0, 0.38, True),
}
# name: strip colours, line colour, repeats per metre
WOVEN = {
    "sawali": (0xC9AB78, 0xB08F5F, 0x997A50, 4.6),
    "banig": (0xC9AE72, 0xA84F3F, 0x8F7A45, 3.0),
    "solihiya": (0xCDB079, 0xB7965E, 0x7E633C, 11.0),
}
NAMES = [*SOLID, "glow", *WOVEN]


def uv_scale(name):
    return WOVEN[name][3] if name in WOVEN else 1.0


def _weave(name):
    a, b, line, _ = WOVEN[name]
    size, strip = 64, 16
    rows = []
    for y in range(size):
        for x in range(size):
            over = (x // strip + y // strip) % 4 < 2
            edge = (y % strip < 2) if over else (x % strip < 2)
            c = line if edge else (a if over else b)
            rows += [((c >> s) & 255) / 255 for s in (16, 8, 0)] + [1.0]
    img = bpy.data.images.new(name, size, size)
    img.pixels = rows
    img.pack()
    return img


def material(name):
    found = bpy.data.materials.get(name)
    if found:
        return found
    mat = bpy.data.materials.new(name)
    if not mat.node_tree:
        mat.use_nodes = True
    tree = mat.node_tree
    bsdf = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    rough, metal, alpha, double = SOLID.get(name, (0.95, 0.0, 1.0, False))
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Alpha"].default_value = alpha
    mat.use_backface_culling = not double
    if name in WOVEN:
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = _weave(name)
    else:
        node = tree.nodes.new("ShaderNodeVertexColor")
        node.layer_name = "Col"
    tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    if name == "glow":
        bsdf.inputs["Emission Color"].default_value = (1.0, 0.72, 0.42, 1)
        bsdf.inputs["Emission Strength"].default_value = 1.0
    return mat
