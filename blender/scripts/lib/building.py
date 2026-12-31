"""Modular house pieces: walls with openings, jalousie windows, doors, GI roofing."""
import math

from . import palette as P

BLOCK_TOP = 1.0   # hollow block up to here, sawali above
THICK = 0.14


def wall(a, axis, fixed, start, end, z0, height, openings=(), solid_openings=()):
    """axis 'x' runs along x at y = fixed; 'y' runs along y at x = fixed.
    openings: (from, to, bottom, top) relative to z0. solid_openings block the player (windows)."""
    b = a.body

    def put(s0, s1, lo, hi):
        if s1 - s0 < 1e-4 or hi - lo < 1e-4:
            return
        mid, length = (s0 + s1) / 2, s1 - s0
        for bottom, top, t, color, mat in (
            (lo, min(hi, BLOCK_TOP), THICK, P.PAINT, "matte"),
            (max(lo, BLOCK_TOP), hi, 0.06, P.BAMBOO, "sawali"),
        ):
            if top - bottom < 1e-4:
                continue
            args = (mid, fixed, z0 + bottom, length, t) if axis == "x" else (fixed, mid, z0 + bottom, t, length)
            b.box(*args, top - bottom, color, mat)
        args = (mid, fixed, z0 + lo, length, THICK) if axis == "x" else (fixed, mid, z0 + lo, THICK, length)
        a.col(*args, hi - lo)

    cuts = sorted([*openings, *solid_openings])
    at = start
    for s0, s1, lo, hi in cuts:
        put(at, s0, 0, height)
        put(s0, s1, 0, lo)
        put(s0, s1, hi, height)
        at = s1
    put(at, end, 0, height)
    for s0, s1, lo, hi in solid_openings:
        mid, length = (s0 + s1) / 2, s1 - s0
        args = (mid, fixed, z0 + lo, length, THICK) if axis == "x" else (fixed, mid, z0 + lo, THICK, length)
        a.col(*args, hi - lo)
    # A rail hides the change of material, except where something is cut out.
    at = start
    for s0, s1, lo, hi in [*cuts, (end, end, 0, 0)]:
        if s0 - at > 0.02:
            mid, length = (at + s0) / 2, s0 - at
            args = (mid, fixed, z0 + BLOCK_TOP - 0.02, length, THICK + 0.03) if axis == "x" else (fixed, mid, z0 + BLOCK_TOP - 0.02, THICK + 0.03, length)
            b.box(*args, 0.05, P.PAINT_TRIM)
        at = s1


def _frame(b, w, h, sill=False):
    d = THICK + 0.05
    for x in (-w / 2, w / 2):
        b.box(x, 0, -0.03, 0.06, d, h + 0.06, P.PAINT_TRIM)
    b.box(0, 0, h - 0.03, w + 0.06, d, 0.06, P.PAINT_TRIM)
    if sill:
        b.box(0, 0, -0.03, w + 0.14, d + 0.06, 0.06, P.PAINT_TRIM)


def jalousie(a, x, y, z, w, h, rz):
    """Glass louvres inside, iron rehas outside. Local -y is outdoors."""
    b = a.body
    with b.at(x, y, z, rz=rz):
        _frame(b, w, h, sill=True)
        panes = 2 if w > 0.9 else 1
        each = w / panes
        if panes == 2:
            b.box(0, 0.02, 0, 0.05, 0.08, h, P.PAINT_TRIM)
        count = round(h / 0.115)
        for p in range(panes):
            cx = -w / 2 + each * (p + 0.5)
            for i in range(count):
                b.box(cx, 0.03, h * (i + 0.5) / count - 0.004, each - 0.07, 0.1, 0.008, 0xBFD3CF, "glass", rx=38)
        n = round(w / 0.15)
        for i in range(1, n):
            b.box(-w / 2 + w * i / n, -0.085, 0, 0.012, 0.012, h, P.IRON, "metal")
        for f in (0.22, 0.78):
            b.box(0, -0.085, h * f, w, 0.016, 0.014, P.IRON, "metal")
        for i in range(n // 2):
            b.box(-w / 2 + w * (2 * i + 1.5) / n, -0.085, h / 2 - 0.045, 0.09, 0.01, 0.09, P.IRON, "metal", ry=45)


def door(a, name, x, y, z, w, h, rz, color=P.WOOD):
    """Frame in the wall plus a hinged leaf. (x, y) is the hinge; the leaf runs along local +x."""
    b = a.body
    with b.at(x, y, z, rz=rz):
        with b.at(w / 2, 0, 0):
            _frame(b, w, h)
    leaf = a.part(f"door_{name}", x, y, z + 0.015, rz)
    lw, lh = w - 0.07, h - 0.05
    cx = 0.035 + lw / 2
    leaf.box(cx, 0, 0, lw, 0.03, lh, color)
    for sx in (0.035 + 0.05, 0.035 + lw - 0.05):
        leaf.box(sx, 0, 0, 0.1, 0.045, lh, color, bevel=0.006)
    for sz, sh in ((0, 0.16), (lh * 0.46, 0.12), (lh - 0.12, 0.12)):
        leaf.box(cx, 0, sz, lw - 0.2, 0.044, sh, color)
    for side in (-1, 1):
        leaf.cyl(0.035 + lw - 0.06, side * 0.022, lh * 0.5, 0.012, 0.03, P.BRASS, "metal", 6, rx=90 * side)
        leaf.cyl(0.035 + lw - 0.06, side * 0.05, lh * 0.5, 0.026, 0.026, P.BRASS, "metal", 8, 0.018, rx=90 * side)


def gi_roof(b, x0, x1, eave, ridge, sheet=0.8):
    """Corrugated iron between an eave line (y, z) and a ridge line (y, z), sheet by sheet."""
    count = math.ceil((x1 - x0) / sheet)
    width = (x1 - x0) / count
    waves = 4
    for lap, (t0, t1) in enumerate(((0, 0.54), (0.5, 1))):
        for s in range(count):
            left = x0 + s * width
            lift = 0.012 * (lap + (s % 2) * 0.5)
            rows = []
            for t in (t0, t1):
                y = eave[0] + (ridge[0] - eave[0]) * t
                z = eave[1] + (ridge[1] - eave[1]) * t + lift
                rows.append([(left + (width + 0.03) * i / (waves * 2), y, z + (0.028 if i % 2 else 0)) for i in range(waves * 2 + 1)])
            roll = b.rnd.random()
            b.grid(rows, P.RUST if roll < 0.16 else 0xA58E79 if roll < 0.34 else P.GI, "gi")


def nipa_roof(b, hx, hy, eave, height, ridge, layers=5, colors=(0x8D7650, 0x7F6A48, 0x978058)):
    """Overlapping skirts of palm thatch. hx, hy: half size at the eaves. ridge: half length on top."""
    cuts = 9
    corners = ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))
    ring = [(ax + (bx - ax) * i / cuts, ay + (by - ay) * i / cuts) for ax, ay, bx, by in corners for i in range(cuts)]
    ring.append(ring[0])
    for k in range(layers):
        t0, t1 = k / layers, min(1, (k + 1.12) / layers)

        def size(t):
            return hx + (ridge - hx) * t, hy + (0.08 - hy) * t

        (x0, y0), (x1, y1) = size(t0), size(t1)
        ragged = [(b.rnd.uniform(0, 0.02), b.rnd.uniform(0, 0.1)) for _ in ring]
        ragged[-1] = ragged[0]
        low = [(x * (x0 + 0.08) * (1 + r), y * (y0 + 0.08) * (1 + r), eave + height * t0 - d) for (x, y), (r, d) in zip(ring, ragged)]
        high = [(x * x1, y * y1, eave + height * t1) for x, y in ring]
        b.grid([low, high], colors[k % len(colors)])
    b.bar((-ridge - 0.1, 0, eave + height), (ridge + 0.1, 0, eave + height), 0.09, 0x6F5C40, n=6)


def shell(a, w, d, z0, h, body, trim, lower=None, mat="matte", windows=(), door_at=None):
    """A closed house nobody enters: walls, trim, dark windows, a shut door.
    windows: (side, along, width, height, sill); side is front, back, left or right."""
    b = a.body
    b.box(0, 0, z0, w, d, h, body, mat)
    if lower:
        b.box(0, 0, z0, w + 0.06, d + 0.06, 0.9, lower)
        b.box(0, 0, z0 + 0.9, w + 0.09, d + 0.09, 0.05, trim)
    for x in (-w / 2, w / 2):
        for y in (-d / 2, d / 2):
            b.box(x, y, z0, 0.14, 0.14, h, trim)
    a.col(0, 0, 0, w + 0.08, d + 0.08, z0 + h)
    turn = {"front": 0, "right": 90, "back": 180, "left": -90}
    for side, along, ww, wh, sill in windows:
        with b.at(rz=turn[side]):
            out = -(d if side in ("front", "back") else w) / 2 - (0.03 if lower else 0)
            b.box(along, out, z0 + sill, ww + 0.12, 0.07, wh + 0.12, trim)
            b.box(along, out - 0.03, z0 + sill + 0.06, ww, 0.03, wh, 0x3B474A, "gloss")
            for i in range(1, 6):
                b.box(along, out - 0.05, z0 + sill + 0.06 + wh * i / 6, ww, 0.02, 0.012, trim)
            for i in range(1, 4):
                b.box(along - ww / 2 + ww * i / 4, out - 0.055, z0 + sill + 0.06, 0.014, 0.014, wh, P.IRON, "metal")
    if door_at is not None:
        out = -d / 2 - (0.03 if lower else 0)
        b.box(door_at, out, z0, 1.0, 0.09, 2.08, trim)
        b.box(door_at, out - 0.03, z0, 0.86, 0.05, 2.0, P.WOOD)
        for z in (0.15, 1.1):
            b.box(door_at, out - 0.055, z0 + z, 0.62, 0.02, 0.75, P.WOOD_PALE)
        b.cyl(door_at + 0.35, out - 0.05, z0 + 1.0, 0.025, 0.04, P.BRASS, "metal", 7, rx=90)


def sign(b, text, x, y, z, height, color, rz=0):
    """Painted lettering, built from Blender's own font."""
    import bpy
    from mathutils import Matrix

    curve = bpy.data.curves.new("sign", "FONT")
    curve.body, curve.size, curve.align_x, curve.align_y = text, height, "CENTER", "CENTER"
    curve.resolution_u = 1
    obj = bpy.data.objects.new("sign", curve)
    bpy.context.collection.objects.link(obj)
    mesh = obj.to_mesh()
    with b.at(x, y, z, rx=90, rz=0) if not rz else b.at(x, y, z, rx=90, rz=rz):
        verts = [tuple(v.co) for v in mesh.vertices]
        b.add(verts, [tuple(p.vertices) for p in mesh.polygons], color)
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj)
    bpy.data.curves.remove(curve)
