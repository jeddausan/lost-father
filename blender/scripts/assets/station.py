"""The trail, Sitio Hiraya, Radyo Hiraya and the caretaker's hut."""
import math

from lib import palette as P
from lib.builder import asset
from lib.building import door, gi_roof, nipa_roof, sign, wall


def T(size, tris, label, base=False):
    return asset("station", size=size, tris=tris, base=base, label=label)


@T((3.9, 3.3, 3.79), (200, 1500), "Kubol sa bukid")
def kubol(a):
    b = a.body
    for x in (-1.3, 1.3):
        for y in (-1, 1):
            b.cyl(x, y, -0.5, 0.06, 2.75, P.BAMBOO, n=7)
            a.col(x, y, 0, 0.12, 0.12, 2.1)
    b.box(0, 0.3, 0.5, 2.6, 1.4, 0.05, 0x9A7C52)
    for i in range(10):
        b.box(-1.18 + i * 0.262, 0.3, 0.55, 0.24, 1.4, 0.02, P.BAMBOO)
    a.col(0, 0.3, 0, 2.6, 1.4, 0.57)
    b.bar((-1.3, 1, 1.0), (1.3, 1, 1.0), 0.03, P.BAMBOO)
    nipa_roof(b, 1.75, 1.5, 2.05, 1.15, 0.5, 4)
    a.socket("papag", 0, 0.2, 0.57)


@T((1.9, 11.8, 3.51), (300, 2500), "Sirang hanging bridge")
def tulay_sira(a):
    """Spans 11 m along y. The far half has torn loose; the near half still hangs."""
    b = a.body
    for y in (-5.7, 5.7):
        for x in (-0.75, 0.75):
            b.box(x, y, -1.0, 0.2, 0.2, 2.6, P.WOOD_DARK)
            a.col(x, y, 0, 0.22, 0.22, 1.6)
        b.box(0, y, 1.4, 1.9, 0.14, 0.14, P.WOOD_DARK)

    def sag(y):
        return -0.15 - 0.55 * (1 - (y / 5.7) ** 2)

    ys = [-5.7 + i * 0.95 for i in range(6)]
    for x in (-0.6, 0.6):
        pts = [(x, y, sag(y)) for y in ys] + [(x * 1.2, -0.75, -1.2), (x * 1.3, -0.5, -1.9)]
        b.tube(pts, 0.025, 0xA08B62, n=5)
        b.tube([(x * 1.15, -5.7, 1.3), (x * 1.15, -3.2, 0.75), (x * 1.2, -1.0, 0.35), (x * 1.4, -0.4, -0.9)], 0.02, 0xA08B62, n=5)
        b.tube([(x * 1.1, 5.7, 1.3), (x * 1.0, 5.3, 0.1), (x * 0.9, 5.15, -1.7)], 0.022, 0xA08B62, n=5)
    for i in range(15):
        y = -5.55 + i * 0.31
        if i in (6, 11):
            continue
        b.box(b.rnd.uniform(-0.04, 0.04), y, sag(y) + 0.02, 1.25, 0.2, 0.035, P.WOOD if i % 3 else P.WOOD_PALE, rz=b.rnd.uniform(-4, 4), ry=b.rnd.uniform(-5, 5) * (i / 7))
    a.col(0, 0, -1, 1.7, 0.2, 3.5)
    a.col(0, 5.2, -1, 1.7, 0.2, 3.5)
    a.col(0, -5.35, -1, 1.5, 0.7, 0.85)


@T((0.75, 4.2, 0.2), (60, 500), "Tulay na kawayan")
def tulay_kawayan(a):
    b = a.body
    for i in range(6):
        b.bar((-0.29 + i * 0.116, -2.1 + 0.03 * (i % 2), 0.12), (-0.29 + i * 0.116, 2.07, 0.12), 0.055, P.BAMBOO, n=7)
    for y in (-1.5, 0, 1.5):
        b.box(0, y, 0.0, 0.74, 0.07, 0.07, 0x8A7347)
        b.box(0, y, 0.175, 0.72, 0.04, 0.02, P.CREAM)
    a.col(0, 0, 0, 0.75, 4.2, 0.17)


@T((0.9, 0.4, 0.8), (30, 500), "Mga kawayang nakasalansan")
def kawayan_putol(a):
    b = a.body
    for i, (x, z) in enumerate(((-0.12, 0.06), (0, 0.06), (0.12, 0.06), (-0.06, 0.165), (0.06, 0.165), (0, 0.27))):
        with b.at(x, 0, z):
            b.bar((0, -0.2, 0), (0.0, 0.2, 0), 0.055, P.BAMBOO, n=7)
    b.box(0, 0, 0, 0.9, 0.06, 0.03, 0x8A7347)
    b.box(0.3, 0.1, 0, 0.06, 0.06, 0.8, 0x8A7347)


@T((0.3, 0.3, 0.45), (10, 120), "Pirasong tuwalya ni Tatay")
def tanda(a):
    b = a.body  # tied around a trunk; origin at the knot
    b.lathe(0, 0, -0.03, [(0.13, 0), (0.14, 0.03), (0.13, 0.06)], P.RED, "sheet", 9)
    for s, l in ((-1, 0.38), (1, 0.28)):
        b.grid([[(s * 0.01, -0.14, 0), (s * 0.05, -0.14, 0)], [(s * 0.05, -0.15, -l * 0.5), (s * 0.12, -0.145, -l * 0.5)], [(s * 0.04, -0.142, -l), (s * 0.12, -0.15, -l * 0.95)]], P.RED if s < 0 else P.CREAM)


@T((1.05, 1, 0.25), (60, 602), "Pinagsigaan")
def siga(a):
    b = a.body
    for i in range(9):
        t = i * 0.7
        b.ball(0.42 * math.cos(t), 0.42 * math.sin(t), 0.06, 0.1, 0.09, 0.08, 0x77736B, n=6, rows=3)
    b.cyl(0, 0, 0.0, 0.33, 0.02, 0x35322F, n=9)
    for i in range(4):
        t = i * 0.8
        b.bar((0.3 * math.cos(t), 0.3 * math.sin(t), 0.04), (-0.25 * math.cos(t), -0.25 * math.sin(t), 0.16), 0.03, 0x3B302A, n=5)
    b.cyl(0.12, -0.1, 0.12, 0.045, 0.11, P.STEEL, "metal", 9)


@T((1.4, 0.45, 1.87), (60, 1800), "Muhon ng Sitio Hiraya")
def muhon(a):
    b = a.body
    b.box(0, 0, -0.4, 1.4, 0.42, 0.6, P.CONCRETE, bevel=0.03)
    b.box(0, 0, 0.2, 1.2, 0.26, 1.25, 0xA9A69B, bevel=0.05, ry=2)
    sign(b, "SITIO", 0, -0.14, 1.16, 0.2, 0x4B5A4A)
    sign(b, "HIRAYA", 0, -0.14, 0.86, 0.29, 0x4B5A4A)
    a.col(0, 0, 0, 1.3, 0.4, 1.4)


@T((4.4, 0.6, 0.75), (40, 400), "Natumbang puno")
def troso(a):
    b = a.body
    with b.at(-2.1, 0, 0.27, ry=90):
        b.loft([(0, 0.28, 0.28), (2, 0.25, 0.25), (4.2, 0.18, 0.18)], 0x5F5145, n=9)
    for x, l in ((-0.6, 0.45), (0.7, 0.36), (1.4, 0.3)):
        b.bar((x, 0, 0.4), (x + 0.15, 0.1, 0.4 + l * 0.75), 0.05, 0x5F5145, n=5)
    a.col(0, 0, 0, 4.2, 0.5, 0.5)


@T((6.9, 6.0, 4.3), (400, 3000), "Lumang paaralan ng Hiraya")
def paaralan(a):
    b = a.body
    w, d = 3.0, 2.5
    b.box(0, 0, -0.6, 6.3, 5.3, 0.75, P.CONCRETE)
    a.col(0, 0, -0.6, 6.3, 5.3, 0.75)
    z = 0.15
    wood = 0x8B8671
    for x in (-w, w):
        b.box(x, 0, z, 0.1, 5, 0.95, wood)
        b.box(x, 0, z + 2.0, 0.1, 5, 0.5, wood)
        for y in (-2.45, -0.8, 0.8, 2.45):
            b.box(x, y, z, 0.13, 0.13, 2.5, 0x6A6455)
        a.col(x, 0, z, 0.14, 5, 2.5)
    b.box(0, d, z, 6, 0.1, 2.5, wood)
    a.col(0, d, z, 6, 0.14, 2.5)
    for x, ww in ((-1.9, 2.2), (1.9, 2.2)):
        b.box(x, -d, z, ww, 0.1, 2.5, wood)
        a.col(x, -d, z, ww, 0.14, 2.5)
    b.box(0, -d, z + 2.15, 1.7, 0.1, 0.35, wood)
    # Roof half gone
    gi_roof(b, -3.3, 1.2, (-2.95, 2.62), (0, 3.7))
    gi_roof(b, -3.3, 3.3, (2.95, 2.62), (0, 3.7))
    for x in (-3, -1, 1, 3):
        for s in (-1, 1):
            b.bar((x, s * 2.7, 2.68), (x, 0, 3.64), 0.045, 0x6A6455, n=4)
    # Blackboard with the last lesson, desks, teacher's table
    b.box(0, d - 0.08, z + 0.95, 3.2, 0.05, 1.15, 0x33443C)
    b.box(0, d - 0.12, z + 0.9, 3.3, 0.08, 0.05, P.WOOD)
    sign(b, "Ang ating sitio", -0.4, d - 0.11, z + 1.85, 0.2, P.CREAM)
    sign(b, "ay ang ating tahanan.", -0.05, d - 0.11, z + 1.58, 0.2, P.CREAM)
    for r in range(2):
        for c in range(3):
            x, y = -1.7 + c * 1.6, -0.9 + r * 1.2
            if (r, c) == (0, 2):
                continue
            b.box(x, y, z + 0.55, 0.8, 0.4, 0.03, P.WOOD, rz=c * 5 - 4)
            for s in (-1, 1):
                b.box(x + s * 0.34, y, z, 0.05, 0.34, 0.55, P.WOOD_DARK)
            a.col(x, y, z, 0.8, 0.42, 0.58)
    b.box(1.9, 1.7, z + 0.68, 1.2, 0.6, 0.04, P.WOOD)
    for s in (-1, 1):
        b.box(1.9 + s * 0.52, 1.7, z, 0.06, 0.5, 0.68, P.WOOD_DARK)
    a.col(1.9, 1.7, z, 1.2, 0.6, 0.72)
    a.socket("mesa", 1.8, 1.65, z + 0.72)
    a.socket("sulok", -2.5, 1.95, z)
    a.socket("pisara", 0, d - 0.12, z + 1.5)


@T((4.33, 3.99, 3.3), (150, 1500), "Guho ng kubo")
def guho(a):
    b = a.body
    for x in (-2, 0, 2):
        for y in (-1.6, 1.6):
            h = 1.2 + b.rnd.random() * 1.6
            b.cyl(x, y, -0.5, 0.07, h + 0.5, 0x7D7056, n=6, ry=b.rnd.uniform(-9, 9), rx=b.rnd.uniform(-8, 8))
            a.col(x, y, 0, 0.16, 0.16, 1.5)
    b.box(-0.4, 0, 0.35, 3.4, 2.8, 0.06, 0x6B5B45, ry=7, rx=-4)
    b.box(-1.1, 1.55, 0.6, 1.7, 0.04, 1.1, 0x9C8B66, "sawali", ry=5, rx=-9)
    with b.at(0.7, -0.3, 0.45, rx=16, ry=-9):
        for i in range(4):
            b.bar((-1.6, -1.2 + i * 0.75, 0.6), (1.6, -1.2 + i * 0.75, 0.75), 0.04, 0x7D7056, n=5)
        b.grid([[(-1.4, -1.4, 0.62), (0, -1.5, 0.7), (1.2, -1.35, 0.76)], [(-1.5, 0, 0.7), (0, 0.1, 0.9), (0.8, 0, 0.8)]], 0x7F6F4E)
    a.col(-0.2, 0, 0, 3.0, 2.4, 1.0)


@T((6.9, 5.8, 3.95), (900, 5000), "Radyo Hiraya, istasyon")
def istasyon(a):
    b = a.body
    w, d, F, H = 3.0, 2.3, 0.2, 2.6
    b.box(0, 0, -0.6, 6.4, 5.0, 0.6 + F, P.CONCRETE)
    a.col(0, 0, -0.6, 6.4, 5.0, 0.6 + F)
    wall(a, "x", -d, -w, w, F, H, [(-0.5, 0.45, 0, 2.05)], [(1.2, 2.4, 0.95, 1.9)])
    wall(a, "x", d, -w, w, F, H)
    wall(a, "y", -w, -d, d, F, H)
    wall(a, "y", w, -d, d, F, H)
    wall(a, "y", -0.9, -d, d, F, H, [(-1.6, -0.6, 0, 2.05)], [(0.2, 1.5, 0.95, 1.85)])
    b.box(-0.9, 0.85, F + 0.95, 0.03, 1.3, 0.9, 0xBFD3CF, "glass")
    b.box(1.8, -d, F + 0.95, 1.2, 0.03, 0.95, 0xBFD3CF, "glass")
    for i in range(4):
        b.box(1.32 + i * 0.32, -d - 0.08, F + 0.95, 0.014, 0.014, 0.95, P.IRON, "metal")
    door(a, "front", -0.5, -d, F, 0.95, 2.05, 0, 0x6A7A6A)
    for x in (-w, w):
        for y in (-d, d):
            b.box(x, y, F, 0.17, 0.17, H, P.WOOD_DARK)
    for s in (-1, 1):
        gi_roof(b, -3.4, 3.4, (s * 2.8, 2.72), (0, 3.6))
    for x in (-w, w):
        with b.at(x, 0, 0, rz=90):
            b.prism([(-d, F + H), (d, F + H), (0, 3.56)], -0.03, 0.03, 0x9A9684)
    b.box(0.9, -d - 0.12, 2.36, 3.3, 0.04, 0.42, P.CREAM)
    sign(b, "RADYO HIRAYA", 0.9, -d - 0.15, 2.57, 0.32, P.RED)
    # Booth (left room): desk, microphone, the tape deck and transmitter in the main room
    b.box(-2.2, 1.5, F + 0.7, 1.5, 0.7, 0.05, P.WOOD, bevel=0.01)
    for x in (-2.85, -1.55):
        b.box(x, 1.5, F, 0.06, 0.6, 0.7, P.WOOD_DARK)
    a.col(-2.2, 1.5, F, 1.5, 0.7, 0.75)
    b.cyl(-2.1, 1.45, F + 0.75, 0.08, 0.025, P.IRON, "metal", 9)
    b.bar((-2.1, 1.45, F + 0.77), (-2.1, 1.38, F + 1.05), 0.01, P.STEEL, "metal")
    b.ball(-2.1, 1.35, F + 1.12, 0.05, 0.05, 0.08, P.STEEL, "metal", 9)
    b.box(1.1, 1.85, F + 0.72, 2.6, 0.7, 0.05, P.WOOD, bevel=0.01)
    for x in (-0.1, 1.1, 2.3):
        b.box(x, 1.85, F, 0.06, 0.6, 0.72, P.WOOD_DARK)
    a.col(1.1, 1.85, F, 2.6, 0.7, 0.77)
    # Tape deck
    b.box(0.35, 1.9, F + 0.77, 0.75, 0.4, 0.3, 0x6B6F6B, "metal", bevel=0.01)
    for x in (0.18, 0.52):
        b.cyl(x, 1.695, F + 0.95, 0.085, 0.015, P.BLACK, "gloss", 12, rx=90)
        b.cyl(x, 1.68, F + 0.95, 0.03, 0.012, P.CREAM, "gloss", 6, rx=90)
    for i in range(5):
        b.box(0.12 + i * 0.11, 1.695, F + 0.79, 0.07, 0.02, 0.03, P.CREAM if i != 1 else P.RED, "gloss")
    # Transmitter: tall rack with dial and meters
    b.box(1.75, 1.88, F + 0.77, 1.0, 0.5, 0.95, 0x56645C, "metal", bevel=0.012)
    b.box(1.75, 1.625, F + 1.4, 0.7, 0.012, 0.2, 0xE8D9A4, "gloss")
    b.box(1.6, 1.615, F + 1.41, 0.008, 0.01, 0.18, P.RED)
    for i in range(3):
        b.cyl(1.48 + i * 0.27, 1.63, F + 1.2, 0.055, 0.03, P.BLACK, "gloss", 10, rx=90)
        b.box(1.48 + i * 0.27, 1.63, F + 0.88, 0.05, 0.03, 0.1, P.RED if i == 0 else P.STEEL, "gloss")
    # Tape shelf, stool, poster, breaker panel
    b.box(2.82, 0.3, F + 0.9, 0.2, 1.5, 0.03, P.WOOD)
    b.box(2.82, 0.3, F + 1.3, 0.2, 1.5, 0.03, P.WOOD)
    for i in range(12):
        if i % 5 != 3:
            b.box(2.8, -0.35 + i * 0.115, F + 0.93, 0.16, 0.022, 0.12, (P.CREAM, P.RED, P.BLUE)[i % 3], rx=(i % 4) * 2)
    b.lathe(0.9, 1.0, F, [(0.17, 0), (0.15, 0.42), (0.17, 0.44), (0.17, 0.48)], P.WOOD, "matte", 9)
    a.col(0.9, 1.0, F, 0.3, 0.3, 0.48)
    b.box(-0.82, 1.9, F + 1.15, 0.05, 0.42, 0.55, 0x76827C, "metal", bevel=0.01)
    for i in range(3):
        b.box(-0.79, 1.77 + i * 0.13, F + 1.35, 0.02, 0.05, 0.12, P.BLACK, "gloss")
    b.box(-2.94, 0.2, F + 1.2, 0.012, 0.7, 0.9, 0xC9A27A)
    b.box(-2.93, 0.2, F + 1.3, 0.012, 0.5, 0.35, P.RED)
    a.socket("deck", 0.35, 1.6, F + 0.95)
    a.socket("transmitter", 1.75, 1.55, F + 1.3)
    a.socket("panel", -0.76, 1.9, F + 1.42)
    a.socket("mic", -2.1, 1.35, F + 1.05)
    a.socket("istante", 2.75, 0.3, F + 1.05)
    a.socket("logbook", 1.05, 1.68, F + 0.77)
    a.socket("ilaw", 0.9, 0, F + 2.45)
    a.socket("ilaw_booth", -2.0, 0.3, F + 2.45)


@T((1.47, 1.29, 17.6), (300, 3000), "Tore ng antena")
def antena(a):
    b = a.body
    legs = [(math.cos(t), math.sin(t)) for t in (0.52, 2.62, 4.71)]
    h, n = 16.0, 10
    for c, s in legs:
        b.bar((c * 0.8, s * 0.8, -0.6), (c * 0.14, s * 0.14, h), 0.045, P.RUST, "metal", 5)
    for i in range(n):
        z0, z1 = h * i / n, h * (i + 1) / n
        r0, r1 = 0.8 - 0.66 * i / n, 0.8 - 0.66 * (i + 1) / n
        for k in range(3):
            (c0, s0), (c1, s1) = legs[k], legs[(k + 1) % 3]
            col = P.RED if i % 2 else P.WHITE
            b.bar((c0 * r0, s0 * r0, z0), (c1 * r0, s1 * r0, z0), 0.02, col, "metal", 4)
            b.bar((c0 * r0, s0 * r0, z0), (c1 * r1, s1 * r1, z1), 0.016, col, "metal", 4)
    b.cyl(0, 0, h - 0.2, 0.03, 1.8, P.STEEL, "metal", 6)
    b.lathe(0, 0, h + 0.05, [(0.08, 0), (0.1, 0.1), (0, 0.2)], P.RED, "glow", 7)
    a.col(0, 0, 0, 1.7, 1.7, 3)


@T((2.9, 2.5, 2.8), (200, 1500), "Kulungan ng generator")
def generator(a):
    b = a.body
    b.box(0, 0, -0.5, 2.4, 1.9, 0.6, P.CONCRETE)
    a.col(0, 0, -0.5, 2.4, 1.9, 0.6)
    for x in (-1.1, 1.1):
        for y in (-0.85, 0.85):
            b.box(x, y, 0.1, 0.09, 0.09, 1.9, P.WOOD_DARK)
            a.col(x, y, 0, 0.1, 0.1, 2)
    b.box(0, 0.88, 0.1, 2.2, 0.03, 1.6, P.GI, "gi")
    a.col(0, 0.88, 0, 2.2, 0.08, 1.7)
    gi_roof(b, -1.4, 1.4, (-1.2, 1.95), (1.2, 2.25))
    b.box(0, 0.2, 0.1, 1.3, 0.6, 0.12, P.IRON, "metal")
    b.box(-0.28, 0.2, 0.22, 0.6, 0.5, 0.55, 0x4F6B55, "metal", bevel=0.03)
    b.cyl(0.05, 0.2, 0.48, 0.23, 0.5, 0x6B6F6B, "metal", 11, ry=90)
    b.box(-0.25, 0.2, 0.77, 0.5, 0.4, 0.2, P.RED, "gloss", bevel=0.05)
    b.cyl(-0.25, 0.2, 0.96, 0.05, 0.04, P.BLACK, n=9)
    b.bar((-0.5, 0.42, 0.7), (-0.5, 0.42, 1.3), 0.03, P.RUST, "metal")
    b.box(0.35, -0.12, 0.6, 0.24, 0.1, 0.24, P.STEEL, "metal", bevel=0.01)
    b.box(0.35, -0.18, 0.7, 0.05, 0.03, 0.08, P.RED, "gloss")
    a.col(0, 0.2, 0, 1.35, 0.65, 1.0)
    a.socket("tangke", -0.25, 0.1, 0.95)
    a.socket("piyus", 0.35, -0.2, 0.72)


@T((0.32, 0.2, 0.42), (40, 400), "Galon ng gasolina")
def galon(a):
    b = a.body
    b.box(0, 0, 0, 0.32, 0.18, 0.34, P.RED, "gloss", bevel=0.025)
    b.tube([(-0.09, 0, 0.33), (-0.07, 0, 0.4), (0.07, 0, 0.4), (0.09, 0, 0.33)], 0.013, P.RED, "gloss")
    b.cyl(0.12, 0, 0.32, 0.024, 0.06, P.BLACK, n=8)
    b.box(0, -0.092, 0.1, 0.2, 0.008, 0.14, P.CREAM)


@T((0.11, 0.07, 0.022), (20, 300), "Cassette tape")
def tape(a):
    b = a.body
    b.box(0, 0, 0, 0.11, 0.07, 0.016, P.BLACK, "gloss", bevel=0.003)
    b.box(0, 0.008, 0.016, 0.09, 0.04, 0.002, P.CREAM)
    b.box(0, 0.02, 0.018, 0.07, 0.006, 0.001, P.RED)
    for x in (-0.022, 0.022):
        b.cyl(x, 0.002, 0.017, 0.009, 0.004, P.BLACK, n=8)


@T((0.09, 0.035, 0.035), (20, 200), "Piyus")
def piyus(a):
    b = a.body
    with b.at(-0.042, 0, 0.017, ry=90):
        b.cyl(0, 0, 0, 0.016, 0.022, P.BRASS, "metal", 8)
        b.cyl(0, 0, 0.022, 0.0135, 0.04, 0xE6E2D2, "gloss", 8)
        b.cyl(0, 0, 0.062, 0.016, 0.022, P.BRASS, "metal", 8)


@T((0.15, 0.07, 0.05), (20, 300), "Salamin ni Lola Sela")
def salamin(a):
    b = a.body
    for s in (-1, 1):
        ring = [(s * 0.036 + 0.028 * math.cos(t), -0.03, 0.024 + 0.022 * math.sin(t)) for t in [math.pi * k / 4 for k in range(9)]]
        b.tube(ring, 0.003, P.NARRA, "gloss", 4)
        b.bar((s * 0.064, -0.03, 0.03), (s * 0.05, 0.035, 0.006), 0.003, P.NARRA, "gloss", 4)
    b.bar((-0.01, -0.03, 0.03), (0.01, -0.03, 0.03), 0.003, P.NARRA, "gloss", 4)


@T((0.24, 0.24, 0.42), (60, 500), "Parol na gas")
def parol(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.1, 0), (0.11, 0.03), (0.1, 0.1), (0.05, 0.12)], P.PAINT_TRIM, "metal", 9)
    b.cyl(0, 0, 0.12, 0.07, 0.15, 0xFFDFA6, "glow", 9, 0.06)
    b.lathe(0, 0, 0.27, [(0.09, 0), (0.05, 0.05), (0, 0.06)], P.PAINT_TRIM, "metal", 9)
    b.tube([(-0.09, 0, 0.27), (-0.08, 0, 0.38), (0, 0, 0.42), (0.08, 0, 0.38), (0.09, 0, 0.27)], 0.005, P.IRON, "metal", 4)


@T((6.2, 5.6, 5.24), (500, 3500), "Kubo ng katiwala")
def kubo_katiwala(a):
    """Open to the front, so the lamp inside can be seen from the slope."""
    b = a.body
    F, w, d, H = 0.55, 2.1, 1.7, 2.1
    b.box(0, 0, F - 0.12, 4.5, 3.7, 0.12, P.WOOD_DARK)
    for i in range(24):
        b.box(0, -1.72 + i * 0.15, F, 4.3, 0.138, 0.012, P.BAMBOO)
    a.col(0, 0, -0.4, 4.5, 3.7, 0.4 + F)
    for x in (-2, 0, 2):
        for y in (-1.6, 1.6):
            b.box(x, y, -0.7, 0.16, 0.16, 0.7 + F, 0x6D5641)
    for x in (-w, w):
        b.box(x, 0, F, 0.05, 2 * d, H, P.BAMBOO, "sawali")
        a.col(x, 0, F, 0.12, 2 * d, H)
    b.box(0, d, F, 2 * w, 0.05, H, P.BAMBOO, "sawali")
    a.col(0, d, F, 2 * w, 0.12, H)
    for x, ww in ((-1.5, 1.2), (1.5, 1.2)):
        b.box(x, -d, F, ww, 0.05, H, P.BAMBOO, "sawali")
        a.col(x, -d, F, ww, 0.12, H)
    for x in (-w, -0.88, 0.88, w):
        b.cyl(x, -d, F, 0.055, H, P.BAMBOO, n=7)
    for x in (-w, w):
        b.cyl(x, d, F, 0.055, H, P.BAMBOO, n=7)
    b.bar((-w, -d, F + H), (w, -d, F + H), 0.05, P.BAMBOO)
    b.box(0, -2.05, F - 0.25, 1.2, 0.35, 0.05, 0x9A7C52)
    b.box(0, -2.35, F - 0.5, 1.2, 0.35, 0.05, 0x9A7C52)
    a.col(0, -2.05, 0, 1.2, 0.35, F - 0.2)
    a.col(0, -2.35, -0.3, 1.2, 0.35, F - 0.15)
    nipa_roof(b, 2.85, 2.55, F + H - 0.3, 2.1, 0.9)
    # The set he put together from station parts
    b.box(1.55, 1.25, F, 0.8, 0.55, 0.5, P.WOOD, bevel=0.01)
    a.col(1.55, 1.25, F, 0.8, 0.55, 0.9)
    b.box(1.5, 1.3, F + 0.5, 0.5, 0.3, 0.25, 0x56645C, "metal", bevel=0.01)
    for i in range(3):
        b.cyl(1.36 + i * 0.13, 1.145, F + 0.6, 0.025, 0.02, P.CREAM, "gloss", 8, rx=90)
    b.tube([(1.3, 1.2, F + 0.72), (1.2, 1.0, F + 0.6), (1.35, 0.98, F + 0.5)], 0.006, P.YELLOW, n=4)
    b.bar((1.7, 1.4, F + 0.75), (1.9, 1.5, F + 1.9), 0.007, P.STEEL, "metal", 4)
    a.socket("tatay", -0.9, 0.95, F + 0.02)
    a.socket("ilaw", 0.9, 1.1, F + 0.012)
    a.socket("radyo", 1.5, 1.1, F + 0.62)
