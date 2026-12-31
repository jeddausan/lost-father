"""Low-poly mesh building. Blender axes: metres, z up, assets face -y."""
import math
import random
from contextlib import contextmanager

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

from . import palette


class Builder:
    def __init__(self, seed=1):
        self.verts, self.faces, self.colors, self.mats = [], [], [], []
        self.m = Matrix()
        self.rnd = random.Random(seed)
        self.soft = 0  # degrees; edges gentler than this are shaded round

    @contextmanager
    def at(self, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
        """Work in a moved/turned space. Angles in degrees."""
        old = self.m
        rot = Euler([math.radians(a) for a in (rx, ry, rz)]).to_matrix().to_4x4()
        self.m = old @ Matrix.Translation((x, y, z)) @ rot @ Matrix.Scale(s, 4)
        try:
            yield self
        finally:
            self.m = old

    def tone(self, color, amount=0.05):
        """A slightly different shade each time, so repeated parts do not look cloned."""
        k = 1 + self.rnd.uniform(-amount, amount)
        return [min(1, c * k) for c in palette.linear(color)]

    def add(self, verts, faces, color, mat="matte", center=None):
        """center: a point inside a convex shape, used to turn its faces outward."""
        base = len(self.verts)
        pts = [Vector(v) for v in verts]
        rgb = self.tone(color)
        self.verts += [self.m @ p for p in pts]
        for f in faces:
            f = list(f)
            if center is not None:
                n = (pts[f[1]] - pts[f[0]]).cross(pts[f[2]] - pts[f[0]])
                mid = sum((pts[i] for i in f), Vector()) / len(f)
                if n.dot(mid - Vector(center)) < 0:
                    f.reverse()
            self.faces.append([base + i for i in f])
            self.colors.append(rgb)
            self.mats.append(mat)

    def box(self, x, y, z, w, d, h, color, mat="matte", bevel=0.0, taper=1.0, rx=0, ry=0, rz=0):
        """x, y: centre. z: underside. taper scales the top."""
        with self.at(x, y, z + h / 2, rx, ry, rz):
            half = (w / 2, d / 2, h / 2)
            signs = [(sx, sy, sz) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]

            def shaped(p):
                k = taper if p[2] > 0 else 1
                return (p[0] * k, p[1] * k, p[2])

            if not bevel:
                v = [shaped([s[i] * half[i] for i in range(3)]) for s in signs]
                self.add(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], color, mat, (0, 0, 0))
                return
            b = min(bevel, *(q * 0.8 for q in half))
            index, v = {}, []
            for s in signs:
                for a in range(3):
                    index[s, a] = len(v)
                    v.append(shaped([s[i] * (half[i] if i == a else half[i] - b) for i in range(3)]))
            faces = [[index[s, a] for a in range(3)] for s in signs]
            for a in range(3):
                o, q = [i for i in range(3) if i != a]
                for sa in (-1, 1):
                    ring = []
                    for so, sq in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                        s = [0, 0, 0]
                        s[a], s[o], s[q] = sa, so, sq
                        ring.append(index[tuple(s), a])
                    faces.append(ring)
                # Edges running along axis a join the two neighbouring sides.
                for so in (-1, 1):
                    for sq in (-1, 1):
                        lo, hi = [0, 0, 0], [0, 0, 0]
                        lo[a], hi[a] = -1, 1
                        lo[o] = hi[o] = so
                        lo[q] = hi[q] = sq
                        lo, hi = tuple(lo), tuple(hi)
                        faces.append([index[lo, o], index[hi, o], index[hi, q], index[lo, q]])
            self.add(v, faces, color, mat, (0, 0, 0))

    def cyl(self, x, y, z, r, h, color, mat="matte", n=8, r2=None, rx=0, ry=0, rz=0):
        """From its base at (x, y, z), along local z after turning."""
        r2 = r if r2 is None else r2
        with self.at(x, y, z, rx, ry, rz):
            ring = [(math.cos(2 * math.pi * (i + 0.5) / n), math.sin(2 * math.pi * (i + 0.5) / n)) for i in range(n)]
            v = [(c * r, s * r, 0) for c, s in ring] + [(c * r2, s * r2, h) for c, s in ring]
            f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))]
            self.add(v, f, color, mat, (0, 0, h / 2))

    def bar(self, a, b, r, color, mat="matte", n=6):
        """A round bar between two points."""
        a, b = Vector(a), Vector(b)
        rot = (b - a).to_track_quat("Z", "Y").to_euler()
        self.cyl(*a, r, (b - a).length, color, mat, n, None, *[math.degrees(q) for q in rot])

    def tube(self, points, r, color, mat="matte", n=5):
        for a, b in zip(points, points[1:]):
            self.bar(a, b, r, color, mat, n)

    def lathe(self, x, y, z, profile, color, mat="matte", n=10):
        """profile: (radius, height) going up the outside; continue down the inside for bowls."""
        with self.at(x, y, z):
            v, rows = [], []
            for r, h in profile:
                if r < 1e-5:
                    rows.append([len(v)] * n)
                    v.append((0, 0, h))
                else:
                    rows.append(list(range(len(v), len(v) + n)))
                    v += [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), h) for i in range(n)]
            f = []
            for lo, hi in zip(rows, rows[1:]):
                for i in range(n):
                    j = (i + 1) % n
                    q = [lo[i], lo[j], hi[j], hi[i]]
                    q = [k for t, k in enumerate(q) if k not in q[:t]]
                    if len(q) > 2:
                        f.append(q)
            for row, flip in ((rows[0], True), (rows[-1], False)):
                if len(set(row)) > 2:
                    f.append(row[::-1] if flip else row)
            self.add(v, f, color, mat)

    def prism(self, outline, y0, y1, color, mat="matte"):
        """An (x, z) outline, counter-clockwise seen from the front (-y), pushed from y0 to y1."""
        n = len(outline)
        v = [(x, y0, z) for x, z in outline] + [(x, y1, z) for x, z in outline]
        f = [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
        f += [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]
        self.add(v, f, color, mat)

    def loft(self, rings, color, mat="matte", n=10):
        """A closed body through oval sections: (z, half width, half depth[, y offset[, x offset]])."""
        v = []
        for ring in rings:
            z, rx, ry, *off = ring
            oy, ox = (off + [0, 0])[:2]
            v += [(ox + rx * math.cos(2 * math.pi * (i + 0.5) / n), oy + ry * math.sin(2 * math.pi * (i + 0.5) / n), z) for i in range(n)]
        f = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(len(rings) - 1) for i in range(n)]
        f += [tuple(range(n))[::-1], tuple(range(len(v) - n, len(v)))]
        self.add(v, f, color, mat)

    def ball(self, x, y, z, rx, ry, rz, color, mat="matte", n=8, rows=4):
        """An ellipsoid centred at (x, y, z)."""
        rings = []
        for i in range(rows + 1):
            t = math.pi * (0.08 + 0.84 * i / rows)
            rings.append((z - rz * math.cos(t), rx * math.sin(t), ry * math.sin(t), y, x))
        self.loft(rings, color, mat, n)

    def leaf(self, x, y, z, length, width, rise, droop, color, turn=0, segments=4):
        """A drooping leaf folded along its middle, heading along +x before `turn`."""
        with self.at(x, y, z, rz=turn):
            rows = []
            for i in range(segments + 1):
                t = i / segments
                w = width * math.sin(math.pi * min(1, 0.12 + t * 0.88)) * (1 - t * 0.35)
                px, pz = length * t * (1 - 0.18 * t), rise * t - droop * t * t
                rows.append([(px, -w, pz - w * 0.45), (px, 0, pz), (px, w, pz - w * 0.45)])
            rows[-1] = [(p[0] + 0.002 * k, p[1] + 0.004 * (k - 1), p[2]) for k, p in enumerate(rows[-1])]
            self.grid(rows, color)

    def grid(self, rows, color, mat="sheet"):
        """An open surface through rows of points (cloth, roofing)."""
        w = len(rows[0])
        v = [p for row in rows for p in row]
        f = [(r * w + c, r * w + c + 1, (r + 1) * w + c + 1, (r + 1) * w + c) for r in range(len(rows) - 1) for c in range(w - 1)]
        self.add(v, f, color, mat)

    def to_object(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        used = sorted(set(self.mats), key=palette.NAMES.index)
        for m in used:
            mesh.materials.append(palette.material(m))
        colors = mesh.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
        uv = mesh.uv_layers.new(name="UV")
        for p, rgb, m in zip(mesh.polygons, self.colors, self.mats):
            p.material_index = used.index(m)
            p.use_smooth = bool(self.soft)
            axis = max(range(3), key=lambda i: abs(p.normal[i]))
            a, b = [(1, 2), (0, 2), (0, 1)][axis]
            k = palette.uv_scale(m)
            for li in p.loop_indices:
                co = mesh.vertices[mesh.loops[li].vertex_index].co
                colors.data[li].color = (*rgb, 1)
                uv.data[li].uv = (co[a] * k, co[b] * k)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        if self.soft:
            mesh.set_sharp_from_angle(angle=math.radians(self.soft))
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


class Asset:
    """One exported model. Node names tell the game what each piece is for:
    PART_x moves on its own (its origin is the hinge), COL_n is an invisible
    collision box, SOCKET_x marks a position."""

    def __init__(self, name):
        self.name = name
        self.soft = 0
        self.body = Builder(seed=sum(map(ord, name)))
        self.parts, self.cols, self.sockets = [], [], []

    def part(self, name, x, y, z, rz=0, parent=None):
        """With a parent part, (x, y, z) is measured from that part's origin."""
        b = Builder(seed=sum(map(ord, name)))
        b.soft = self.soft
        self.parts.append((name, (x, y, z), rz, b, parent))
        return b

    def shade_round(self, degrees=50):
        """For bodies: everything added from now on is shaded round, except across real corners."""
        self.soft = self.body.soft = degrees

    def col(self, x, y, z, w, d, h, rz=0):
        """Same placement rule as Builder.box."""
        self.cols.append(((x, y, z + h / 2), (w, d, h), rz))

    def socket(self, name, x, y, z, rz=0):
        self.sockets.append((name, (x, y, z), rz))

    def realise(self):
        root = bpy.data.objects.new(self.name, None)
        bpy.context.collection.objects.link(root)
        made = [self.body.to_object("body")]
        by_name = {}
        for name, loc, rz, b, parent in self.parts:
            o = by_name[name] = b.to_object(f"PART_{name}")
            o.location, o.rotation_euler.z = loc, math.radians(rz)
            if parent:
                o.parent = by_name[parent]
            else:
                made.append(o)
        if self.cols:
            unit = Builder()
            unit.box(0, 0, -0.5, 1, 1, 1, 0xFF00FF)
            first = unit.to_object("COL_0")
            first.data.materials.clear()
            for i, (loc, size, rz) in enumerate(self.cols):
                o = first if i == 0 else bpy.data.objects.new(f"COL_{i}", first.data)
                if i:
                    bpy.context.collection.objects.link(o)
                o.location, o.scale, o.rotation_euler.z = loc, size, math.radians(rz)
                o.display_type = "WIRE"
                made.append(o)
        for name, loc, rz in self.sockets:
            o = bpy.data.objects.new(f"SOCKET_{name}", None)
            bpy.context.collection.objects.link(o)
            o.location, o.rotation_euler.z = loc, math.radians(rz)
            made.append(o)
        for o in made:
            o.parent = root


REGISTRY = {}


def asset(category, size, tris, base=True, label=""):
    """size: expected (width, depth, height). tris: allowed (min, max). base: stands on z = 0."""

    def wrap(fn):
        REGISTRY[fn.__name__] = dict(category=category, size=size, tris=tris, base=base, label=label, build=fn)
        return fn

    return wrap
