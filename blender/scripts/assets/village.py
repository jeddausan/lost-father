"""San Roque: houses, shop, chapel, hall, and the things around them."""
import math

from lib import palette as P
from lib.builder import asset
from lib.building import gi_roof, nipa_roof, shell, sign


def V(size, tris, label, base=False):
    return asset("village", size=size, tris=tris, base=base, label=label)


def gable_ends(b, w, d, top, ridge, color, mat="matte"):
    for x in (-w / 2 + 0.03, w / 2 - 0.03):
        with b.at(x, 0, 0, rz=90):
            b.prism([(-d / 2, top), (d / 2, top), (0, ridge)], -0.03, 0.03, color, mat)


def gi_gable(a, w, d, top, rise, over=0.45, wall=P.CREAM, mat="matte"):
    b = a.body
    ridge = top + rise
    slope = rise / (d / 2)
    gable_ends(b, w, d, top, ridge - 0.04, wall, mat)
    for s in (-1, 1):
        gi_roof(b, -w / 2 - over, w / 2 + over, (s * (d / 2 + over), top - slope * over), (0, ridge))
    n = round(w + 1)
    for i in range(n):
        b.box(-(w + over * 2) / 2 + (w + over * 2) * (i + 0.5) / n, 0, ridge, (w + over * 2) / n + 0.03, 0.26, 0.04, P.GI, "gi", taper=0.4)


@V((4.5, 4.3, 3.3), (700, 3000), "Sari-sari store ni Aling Nena")
def tindahan(a):
    b = a.body
    b.box(0, 0, -0.3, 3.9, 3.0, 0.45, P.CONCRETE)
    z = 0.15
    for x in (-1.85, 1.85):
        b.box(x, 0, z, 0.1, 2.9, 2.4, 0x7FA3A8)
    b.box(0, 1.4, z, 3.7, 0.1, 2.4, 0x7FA3A8)
    b.box(0, -1.4, z, 3.8, 0.12, 0.95, 0x7FA3A8)
    b.box(0, -1.4, z + 2.1, 3.8, 0.1, 0.3, 0x7FA3A8)
    b.box(0, -1.45, z + 0.95, 3.6, 0.45, 0.05, P.WOOD, bevel=0.01)
    for i in range(13):  # shop wire
        x = -1.75 + i * 0.29
        if abs(x) > 0.35:
            b.box(x, -1.38, z + 1.0, 0.014, 0.014, 1.12, P.IRON, "metal")
    for k in (0.35, 0.75):
        for s in (-1, 1):
            b.box(s * 1.08, -1.38, z + 1.0 + k, 1.4, 0.012, 0.012, P.IRON, "metal")
    # Shelves and stock
    colors = (P.RED, P.YELLOW, P.BLUE, P.GREEN, P.CREAM, P.CLAY, 0x6D5A7A)
    for r in range(4):
        b.box(0, 1.2, z + 0.6 + r * 0.42, 3.5, 0.3, 0.025, P.WOOD_PALE)
        for i in range(17):
            c = colors[(i // 3 + r * 2) % 7]
            if (i + r) % 2:
                b.cyl(-1.6 + i * 0.2, 1.17, z + 0.625 + r * 0.42, 0.06, 0.2, c, "gloss", 7)
            else:
                b.box(-1.6 + i * 0.2, 1.17, z + 0.625 + r * 0.42, 0.15, 0.12, 0.24, c)
    # Sachets on strings, jars of sweets, bananas
    for i in range(9):
        x = -1.6 + i * 0.4
        for k in range(4 if abs(x) > 0.4 else 1):
            b.box(x, -1.3, z + 1.98 - k * 0.11, 0.09, 0.01, 0.1, colors[(i + k // 3) % 7], "gloss")
    for i, c in enumerate((P.RED, P.YELLOW, P.GREEN, P.CREAM)):
        x = -1.45 + i * 0.27 if i < 3 else 1.3
        b.cyl(x, -1.42, z + 1.0, 0.09, 0.15, c, "gloss", 9)
        b.cyl(x, -1.42, z + 1.0, 0.1, 0.22, 0xC9D6D2, "glass", 9)
        b.cyl(x, -1.42, z + 1.22, 0.095, 0.03, P.RED, "gloss", 9)
    gi_roof(b, -2.2, 2.2, (-2.5, 2.42), (1.75, 3.2))
    b.box(0, -2.35, 2.3, 4.2, 0.06, 0.08, P.WOOD_DARK)
    for x in (-1.95, 1.95):
        b.box(x, -2.35, -0.3, 0.09, 0.09, 2.65, P.WOOD_DARK)
        a.col(x, -2.35, 0, 0.12, 0.12, 2.4)
        with b.at(x * 0.95, 0, 0, rz=90):
            b.prism([(-1.45, 2.5), (1.45, 2.5), (1.45, 3.08), (-1.45, 2.6)], -0.03, 0.03, 0x7FA3A8)
    b.box(0, -2.4, 2.44, 3.2, 0.05, 0.42, P.CREAM)
    sign(b, "ALING NENA STORE", 0, -2.43, 2.66, 0.27, P.RED)
    b.box(-1.2, -1.95, 0.12, 1.4, 0.34, 0.05, P.WOOD, bevel=0.01)
    for x in (-1.75, -0.65):
        b.box(x, -1.95, -0.3, 0.06, 0.3, 0.42, P.WOOD_DARK)
    a.col(0, -1.42, 0, 3.8, 0.5, 1.12)
    a.col(0, 0.1, 0, 3.8, 2.7, 0.15)
    a.col(-1.2, -1.95, 0, 1.4, 0.34, 0.17)
    for x in (-1.85, 1.85):
        a.col(x, 0, 0, 0.12, 3.0, 2.5)
    a.col(0, 1.35, 0, 3.8, 0.4, 2.5)
    a.socket("tindera", 0, -0.95, 0.15)


@V((5.9, 9.2, 7.3), (600, 3500), "Kapilya ng San Roque")
def kapilya(a):
    chapel(a, "SAN ROQUE")


@V((5.9, 9.2, 7.3), (600, 3500), "Kapilya ng Hiraya")
def kapilya_hiraya(a):
    chapel(a, "HIRAYA")


def chapel(a, name):
    b = a.body
    w, d, h = 5.2, 8.0, 3.2
    b.box(0, 0, -0.5, w + 0.3, d + 0.3, 0.7, P.CONCRETE)
    z = 0.2
    c = 0xE3DCC8
    for x in (-w / 2, w / 2):
        for y0, y1 in ((-4, -2.6), (-1.6, -0.5), (0.5, 1.6), (2.6, 4)):
            b.box(x, (y0 + y1) / 2, z, 0.16, y1 - y0, h, c)
        for y in (-2.1, 0, 2.1):
            b.box(x, y, z, 0.16, 1.0, 1.0, c)
            b.box(x, y, z + 2.4, 0.16, 1.0, 0.8, c)
            for i in range(1, 5):
                b.box(x, y - 0.5 + i * 0.2, z + 1, 0.03, 0.03, 1.4, P.IRON, "metal")
        a.col(x, 0, 0, 0.2, d, z + h)
    b.box(0, d / 2, z, w, 0.16, h + 1.2, c)
    a.col(0, d / 2, 0, w, 0.2, h)
    for s in (-1, 1):
        b.box(s * 1.75, -d / 2, z, 1.7, 0.2, h, c)
        a.col(s * 1.75, -d / 2, 0, 1.7, 0.22, h)
        b.box(s * 0.95, -d / 2 - 0.02, z, 0.14, 0.26, 2.6, P.PAINT_TRIM)
    b.box(0, -d / 2, z + 2.6, 1.8, 0.2, 0.6, c)
    # Stepped front with a small belfry
    b.prism([(-2.7, 3.35), (2.7, 3.35), (1.5, 4.6), (0.75, 4.9), (0.75, 6.1), (0, 6.6), (-0.75, 6.1), (-0.75, 4.9), (-1.5, 4.6)], -d / 2 - 0.12, -d / 2 + 0.12, c)
    b.prism([(-0.36, 5.0), (0.36, 5.0), (0.36, 5.75), (0, 6.05), (-0.36, 5.75)], -d / 2 - 0.13, -d / 2 - 0.115, 0x4A5250)
    b.lathe(0, -d / 2 - 0.16, 5.2, [(0.19, 0), (0.13, 0.12), (0.1, 0.26), (0, 0.32)], P.BRASS, "metal", 9)
    b.box(0, -d / 2, 6.55, 0.07, 0.07, 0.65, P.WOOD_DARK)
    b.box(0, -d / 2, 6.9, 0.38, 0.07, 0.07, P.WOOD_DARK)
    sign(b, name, 0, -d / 2 - 0.13, 4.0, 0.42, P.PAINT_TRIM)
    slope = 1.5 / (w / 2)
    with b.at(rz=90):
        for s in (-1, 1):
            gi_roof(b, -3.95, 4.25, (s * (w / 2 + 0.25), 3.4 - slope * 0.25), (0, 4.9))
    # Inside: pews, altar, the saint
    for r in range(4):
        for s in (-1, 1):
            y = -2.4 + r * 1.15
            b.box(s * 1.3, y, z + 0.4, 1.7, 0.32, 0.04, P.WOOD)
            b.box(s * 1.3, y - 0.17, z + 0.45, 1.7, 0.04, 0.42, P.WOOD, rx=6)
            for x in (0.55, 2.05):
                b.box(s * x, y, z, 0.05, 0.36, 0.42, P.WOOD_DARK)
            a.col(s * 1.3, y, z, 1.7, 0.4, 0.8)
    b.box(0, 2.9, z, 1.8, 0.7, 0.9, P.NARRA, "gloss", bevel=0.02)
    b.box(0, 2.9, z + 0.9, 1.9, 0.76, 0.02, P.WHITE)
    a.col(0, 2.9, z, 1.9, 0.76, 0.9)
    b.box(0, 3.85, z + 1.5, 0.1, 0.06, 1.6, P.WOOD_DARK)
    b.box(0, 3.85, z + 2.5, 0.8, 0.06, 0.1, P.WOOD_DARK)
    for x in (-0.7, 0.7):
        b.cyl(x, 2.9, z + 0.92, 0.03, 0.3, P.CREAM, n=7)
    a.col(0, 0, 0, w + 0.3, d + 0.3, z)
    a.socket("bangko", 1.3, -0.1, z + 0.45)
    a.socket("altar", 0, 2.75, z + 0.93)


@V((7.0, 5.6, 4.2), (700, 3500), "Barangay hall")
def barangay_hall(a):
    b = a.body
    w, d, h = 6, 4, 2.8
    b.box(0, -0.4, -0.4, w + 0.4, d + 1.2, 0.6, P.CONCRETE)
    a.col(0, -0.4, 0, w + 0.4, d + 1.2, 0.2)
    z = 0.2
    c, t = 0xD9D3BE, 0x4F6F8A
    b.box(0, d / 2, z, w, 0.14, h, c)
    a.col(0, d / 2, z, w, 0.2, h)
    for x in (-w / 2, w / 2):
        b.box(x, 0, z, 0.14, d, h, c)
        a.col(x, 0, z, 0.2, d, h)
    for x, ww in ((-2.45, 1.1), (2.45, 1.1)):
        b.box(x, -d / 2, z, ww, 0.14, h, c)
        a.col(x, -d / 2, z, ww, 0.2, h)
    b.box(0, -d / 2, z + 2.35, 3.9, 0.14, 0.45, c)
    b.box(0, 0, z, w - 0.1, d - 0.1, 0.02, 0x9A8F7E, "gloss")
    for x in (-w / 2, w / 2):
        b.box(x, 0, z, 0.17, d + 0.02, 0.8, t)
    for x in (-2.8, 0, 2.8):
        b.box(x, -d / 2 - 0.85, z, 0.16, 0.16, 2.35, c, bevel=0.02)
        a.col(x, -d / 2 - 0.85, z, 0.16, 0.16, 2.4)
    gi_gable(a, w, d, z + h, 0.95, 0.4, c)
    gi_roof(b, -3.3, 3.3, (-3.05, 2.5), (-1.95, 2.85))
    b.box(0, -d / 2 - 0.1, z + 2.42, 4.6, 0.05, 0.36, P.WHITE)
    sign(b, "BARANGAY SAN ROQUE", 0, -d / 2 - 0.13, z + 2.6, 0.3, t)
    # Desk, chair, noticeboard, filing cabinet, flag
    b.box(1.4, 0.6, z + 0.7, 1.5, 0.75, 0.05, P.WOOD, bevel=0.01)
    b.box(1.4, 0.32, z, 1.4, 0.04, 0.7, P.WOOD_DARK)
    for x in (0.72, 2.08):
        b.box(x, 0.6, z, 0.05, 0.7, 0.7, P.WOOD_DARK)
    a.col(1.4, 0.6, z, 1.5, 0.75, 0.75)
    for i in range(3):
        b.box(1.0 + i * 0.02, 0.55, z + 0.75 + i * 0.02, 0.24, 0.32, 0.02, P.PAPER if i % 2 else 0xC9B98A)
    b.box(-2.6, 1.5, z, 0.5, 0.6, 1.3, 0x76827C, "metal", bevel=0.01)
    a.col(-2.6, 1.5, z, 0.5, 0.6, 1.3)
    b.box(-0.9, d / 2 - 0.09, z + 1.0, 1.8, 0.04, 1.1, P.WOOD)
    for i, (x, y, cc) in enumerate(((-1.45, 1.25, P.PAPER), (-1.05, 1.3, 0xD9C98F), (-0.62, 1.2, P.PAPER), (-1.3, 1.7, 0xBFD0CF), (-0.7, 1.68, P.PAPER))):
        b.box(x, d / 2 - 0.115, z + y - 0.1, 0.28, 0.008, 0.34, cc, ry=(-1) ** i * 3)
    b.cyl(-3.7, -2.6, -0.4, 0.04, 4.6, P.STEEL, "metal", 7)
    a.socket("mesa", 1.4, 1.25, z)
    a.socket("abiso", -0.9, d / 2 - 0.12, z + 1.5)


@V((4.4, 2.6, 2.9), (150, 900), "Waiting shed")
def waiting_shed(a):
    b = a.body
    b.box(0, 0, -0.3, 3.6, 1.8, 0.42, P.CONCRETE)
    a.col(0, 0, 0, 3.6, 1.8, 0.12)
    for x in (-1.6, 1.6):
        for y in (-0.7, 0.75):
            b.box(x, y, 0.1, 0.14, 0.14, 2.3, 0xD9D3BE)
            a.col(x, y, 0.1, 0.14, 0.14, 2.3)
    b.box(0, 0.8, 0.1, 3.3, 0.1, 1.0, 0x4F6F8A)
    a.col(0, 0.8, 0.1, 3.3, 0.12, 1.0)
    b.box(0, 0.5, 0.42, 3.1, 0.42, 0.08, P.CONCRETE, bevel=0.015)
    for x in (-1.3, 0, 1.3):
        b.box(x, 0.5, 0.1, 0.12, 0.36, 0.34, P.CONCRETE)
    a.col(0, 0.5, 0.1, 3.1, 0.42, 0.4)
    gi_roof(b, -2.1, 2.1, (-1.25, 2.38), (1.25, 2.75))
    b.box(0, -0.78, 2.18, 2.8, 0.05, 0.34, P.WHITE)
    sign(b, "TULOY PO KAYO", 0, -0.81, 2.35, 0.25, 0x4F6F8A)
    a.socket("upuan", 0.8, 0.45, 0.5)


@V((6.6, 5.6, 4.7), (500, 3000), "Bahay kubo")
def kubo(a):
    b = a.body
    z = 0.75
    b.box(0, 0, z - 0.12, 4.5, 3.6, 0.14, P.WOOD_DARK)
    for x in (-2.1, 0, 2.1):
        for y in (-1.65, 1.65):
            b.box(x, y, -0.4, 0.17, 0.17, z + 0.35, 0x6D5641)
    shell(a, 4.4, 3.5, z, 2.1, P.BAMBOO, 0xA58A58, None, "sawali", [("left", 0, 1.1, 0.85, 0.85), ("right", 0.2, 1.1, 0.85, 0.85), ("front", -1.3, 1.0, 0.85, 0.85)], 0.5)
    for k in range(3):
        b.box(0.5, -2.05 - k * 0.28, z - 0.2 * (k + 1), 1.1, 0.3, 0.05, 0x9A7C52)
    a.col(0.5, -2.3, 0, 1.1, 0.9, 0.3)
    nipa_roof(b, 3.0, 2.55, z + 1.85, 2.0, 0.9)


@V((6.2, 5.6, 4.4), (500, 3500), "Bahay na bato at yero")
def bahay_bato(a):
    b = a.body
    b.box(0, 0, -0.4, 5.4, 4.6, 0.6, P.CONCRETE)
    shell(a, 5.2, 4.4, 0.2, 2.6, 0xD2B48A, 0x7A5A44, 0xB98E77, "matte", [("front", 1.4, 1.3, 1.0, 1.0), ("left", 0.3, 1.2, 1.0, 1.0), ("right", -0.6, 1.2, 1.0, 1.0), ("back", 0.8, 1.2, 1.0, 1.0)], -1.0)
    gi_gable(a, 5.2, 4.4, 2.8, 1.35, 0.45, 0xD2B48A)
    b.box(-1.0, -2.55, -0.4, 1.3, 0.55, 0.5, P.CONCRETE)
    a.col(-1.0, -2.55, 0, 1.3, 0.55, 0.1)
    for i in range(4):  # plants in milk tins
        x = 0.3 + i * 0.5
        b.cyl(x, -2.45, 0.0, 0.09, 0.2, (P.STEEL, P.RED, P.BLUE, P.STEEL)[i], "metal", 8)
        for k in range(6):
            b.leaf(x, -2.45, 0.18, 0.28, 0.05, 0.35, 0.3, 0x5F7F48 if k % 2 else 0x7C9A50, k * 60 + i * 20, 2)


@V((6.3, 5.4, 6.2), (500, 3500), "Bahay na may ikalawang palapag")
def bahay_kahoy(a):
    b = a.body
    b.box(0, 0, -0.4, 5.0, 4.2, 0.55, P.CONCRETE)
    shell(a, 4.8, 4.0, 0.15, 2.3, 0xA9A79C, 0x5E6B5A, None, "matte", [("left", 0, 1.1, 0.8, 1.0), ("front", 1.3, 1.1, 0.8, 1.0)], -0.9)
    b.box(0, 0, 2.42, 5.5, 4.7, 0.12, P.WOOD_DARK)
    b.box(0, 0, 2.54, 5.3, 4.5, 2.1, 0x8FA08A)
    for i in range(12):  # clapboards
        for y in (-2.27, 2.27):
            b.box(0, y, 2.6 + i * 0.17, 5.32, 0.02, 0.025, 0x788A75)
    for x in (-1.6, 0, 1.6):
        b.box(x, -2.28, 3.1, 1.15, 0.06, 1.05, 0x5E6B5A)
        for i in range(4):
            for k in range(3):
                b.box(x - 0.39 + i * 0.26, -2.32, 3.17 + k * 0.31, 0.22, 0.015, 0.27, 0xE4DDC4, "gloss")
    gi_gable(a, 5.3, 4.5, 4.64, 1.35, 0.45, 0x8FA08A)


@V((6, 4.9, 4.5), (300, 4425), "Bahay na hindi pa tapos")
def bahay_tapos(a):
    b = a.body
    b.box(0, 0, -0.4, 5.4, 4.4, 0.55, P.CONCRETE)
    a.col(0, 0, 0, 5.2, 4.2, 2.6)
    for row in range(12):  # bare block courses
        for side in (-1, 1):
            n = 13
            for i in range(n):
                x = -2.6 + 5.2 * (i + 0.5) / n
                if side < 0 and row < 10 and 7 <= i <= 8:
                    continue
                if row > 9 and (i * 7 + row) % 3 == 0:
                    continue
                b.box(x, side * 2.1, 0.15 + row * 0.2, 5.2 / n - 0.012, 0.14, 0.188, P.BLOCK)
    for x in (-2.6, 2.6):
        b.box(x, 0, 0.15, 0.14, 4.2, 2.2, P.BLOCK)
    for x in (-2.6, 0, 2.6):
        for y in (-2.1, 2.1):
            b.box(x, y, -0.4, 0.24, 0.24, 3.1, P.CONCRETE)
            for k in range(4):
                b.bar((x - 0.07 + 0.14 * (k % 2), y - 0.07 + 0.14 * (k // 2), 2.6), (x - 0.08 + 0.17 * (k % 2), y - 0.07 + 0.15 * (k // 2), 3.5 + (k % 3) * 0.18), 0.009, P.RUST, "metal", 4)
    gi_roof(b, -2.9, 0.2, (-2.35, 2.55), (2.35, 2.9))
    b.box(1.4, -2.6, -0.1, 1.4, 0.7, 0.45, 0xB5A78C, taper=0.35)


@V((2.29, 1.65, 1.75), (500, 3500), "Tricycle ni Mang Berto")
def tricycle(a):
    b = a.body
    R, ch = 0.29, P.BLUE

    for x, y in ((0.95, 0.42), (-0.6, 0.42), (-0.25, -0.62)):
        b.cyl(x, y + 0.05, R, R, 0.1, P.BLACK, "matte", 13, rx=90)
        b.cyl(x, y + 0.056, R, R * 0.68, 0.112, P.STEEL, "metal", 13, rx=90)
        b.cyl(x, y + 0.065, R, 0.05, 0.13, P.IRON, "metal", 7, rx=90)
    # Motorcycle
    b.bar((0.95, 0.42, R), (0.68, 0.42, 0.95), 0.035, P.STEEL, "metal")
    b.bar((-0.6, 0.42, R), (0.0, 0.42, 0.45), 0.03, P.IRON, "metal")
    b.box(0.1, 0.42, 0.28, 0.42, 0.22, 0.3, P.STEEL, "metal", bevel=0.03)
    b.box(0.35, 0.42, 0.62, 0.5, 0.24, 0.2, P.RED, "gloss", bevel=0.06)
    b.box(-0.25, 0.42, 0.68, 0.78, 0.24, 0.1, P.BLACK, bevel=0.035)
    b.bar((0.7, 0.16, 0.98), (0.7, 0.68, 0.98), 0.016, P.IRON, "metal")
    b.cyl(0.8, 0.42, 0.84, 0.085, 0.09, P.CREAM, "gloss", 9, ry=90)
    b.box(0.95, 0.42, 0.58, 0.4, 0.13, 0.025, P.RED, "gloss", ry=8)
    # Sidecar
    b.box(-0.05, -0.32, 0.28, 1.5, 0.95, 0.06, P.IRON, "metal")
    b.box(-0.05, -0.78, 0.34, 1.5, 0.04, 0.45, ch, "gloss", bevel=0.01)
    b.prism([(0.7, 0.34), (0.98, 0.42), (0.86, 0.86), (0.7, 0.9)], -0.8, 0.12, ch, "gloss")
    b.box(-0.78, -0.32, 0.34, 0.04, 0.95, 0.7, ch, "gloss")
    b.box(-0.48, -0.32, 0.5, 0.5, 0.86, 0.1, 0x7A3A34, bevel=0.03)
    b.box(-0.72, -0.32, 0.6, 0.08, 0.86, 0.42, 0x7A3A34, bevel=0.03)
    for x, y in ((-0.76, -0.78), (0.68, -0.78), (-0.76, 0.14), (0.68, 0.14)):
        b.bar((x, y, 0.8), (x, y, 1.66), 0.018, P.STEEL, "metal")
    b.box(-0.08, -0.1, 1.66, 1.95, 1.45, 0.05, P.YELLOW, "gloss", bevel=0.02)
    b.box(0.9, -0.1, 1.5, 0.04, 1.3, 0.2, P.WHITE, "gloss")
    sign(b, "BERTO", 0.925, -0.1, 1.6, 0.2, P.RED, rz=90)
    b.box(-0.05, -0.805, 0.52, 1.3, 0.012, 0.07, P.YELLOW, "gloss")
    a.col(0.05, -0.1, 0, 2.2, 1.35, 1.7)


@V((1.9, 1.19, 3.9), (80, 800), "Basketball ring")
def ring(a):
    b = a.body
    for x in (-0.35, 0.35):
        b.bar((x, 0.6, -0.4), (x * 0.5, 0.1, 2.6), 0.06, P.WOOD_DARK, n=6)
    b.box(0, 0, 2.3, 1.7, 0.06, 1.15, 0xCFC7AE)
    b.box(0, -0.035, 2.5, 0.6, 0.012, 0.42, P.RED)
    b.box(0, -0.04, 2.54, 0.5, 0.014, 0.34, 0xCFC7AE)
    hoop = [(0.23 * math.cos(t), -0.3 + 0.23 * math.sin(t), 2.5) for t in [2 * math.pi * i / 12 for i in range(13)]]
    b.tube(hoop, 0.012, P.RED, "metal", 4)
    for i in range(12):
        x, y, z = hoop[i]
        b.bar((x, y, z), (x * 0.6, -0.3 + (y + 0.3) * 0.6, 2.12), 0.005, P.CREAM, n=3)
    a.col(0, 0.35, 0, 0.8, 0.6, 2.2)


@V((2.0, 0.4, 7.4), (80, 700), "Poste ng kuryente")
def poste(a):
    b = a.body
    b.cyl(0, 0, -0.6, 0.13, 7.4, 0x6D5B4A, n=8, r2=0.09)
    b.box(0, 0, 6.1, 1.9, 0.1, 0.1, 0x6D5B4A)
    for x in (-0.8, -0.35, 0.35, 0.8):
        b.lathe(x, 0, 6.2, [(0.03, 0), (0.05, 0.05), (0.03, 0.12), (0, 0.13)], 0x8FA9A6, "gloss", 7)
    b.bar((0, 0, 5.2), (0, -0.05, 5.2), 0.03, P.IRON, "metal")
    b.cyl(0.0, 0.17, 4.9, 0.14, 0.45, P.STEEL, "metal", 9)
    a.col(0, 0, 0, 0.28, 0.28, 6)


@V((2, 0.11, 1.6), (80, 700), "Bakod na kawayan")
def bakod(a):
    b = a.body
    for i in range(13):
        b.cyl(-0.95 + i * 0.158, b.rnd.uniform(-0.01, 0.01), -0.3, 0.024, 1.3 + b.rnd.random() * 0.16, P.BAMBOO, n=5, ry=b.rnd.uniform(-1.5, 1.5))
    for z in (0.3, 0.8):
        b.bar((-1.0, -0.045, z), (1.0, -0.045, z), 0.022, P.BAMBOO, n=5)
    for x in (-1, 1):
        b.cyl(x, 0, -0.4, 0.045, 1.6, 0x8A7347, n=6)
    a.col(0, 0, 0, 2.0, 0.14, 1.6)


@V((1.4, 0.12, 1.65), (60, 600), "Tarangkahan")
def gate(a):
    b = a.body
    for x in (-0.65, 0.65):
        b.cyl(x, 0, -0.4, 0.06, 1.65, 0x8A7347, n=7)
    leaf = a.part("door_gate", -0.59, 0, 0.08)
    for i in range(8):
        leaf.box(0.06 + i * 0.152, 0, 0, 0.09, 0.022, 1.0 + 0.06 * (i % 2), P.WOOD_PALE)
    for z in (0.18, 0.78):
        leaf.box(0.59, 0.025, z, 1.16, 0.03, 0.08, P.WOOD)
    leaf.box(0.59, 0.025, 0.42, 1.16, 0.026, 0.07, P.WOOD, ry=-27)
    for x in (-0.65, 0.65):
        a.col(x, 0, 0, 0.12, 0.12, 1.25)


@V((3.4, 0.17, 1.9), (80, 700), "Sampayan")
def sampayan(a):
    b = a.body
    for x in (-1.6, 1.6):
        b.cyl(x, 0, -0.3, 0.035, 2.1, P.BAMBOO, n=6)
    b.bar((-1.6, 0, 1.72), (0, 0, 1.62), 0.006, P.CREAM, n=3)
    b.bar((0, 0, 1.62), (1.6, 0, 1.72), 0.006, P.CREAM, n=3)
    for x, w, l, c in ((-1.15, 0.55, 0.7, P.CREAM), (-0.45, 0.5, 0.55, 0x6D95AE), (0.25, 0.6, 0.95, 0xB4574B), (0.98, 0.5, 0.6, P.YELLOW)):
        rows = [[(x - w / 2 + w * i / 4, 0.035 * math.sin(i * 2 + r) * r, 1.65 - l * r / 3) for i in range(5)] for r in range(4)]
        b.grid(rows, c)
    for x in (-1.6, 1.6):
        a.col(x, 0, 0, 0.1, 0.1, 1.8)


@V((0.7, 1.35, 1.44), (100, 700), "Poso")
def poso(a):
    b = a.body
    b.box(0, -0.15, -0.3, 1.1 * 0.6, 1.2, 0.38, P.CONCRETE)
    b.cyl(0, 0.1, 0.08, 0.075, 0.75, P.GREEN, "metal", 9)
    b.cyl(0, 0.1, 0.8, 0.1, 0.1, P.GREEN, "metal", 9)
    b.bar((0, 0.1, 0.66), (0, -0.22, 0.6), 0.035, P.GREEN, "metal", 7)
    b.bar((0, 0.1, 0.9), (0, 0.1, 1.08), 0.02, P.STEEL, "metal")
    b.bar((0, -0.05, 1.12), (0, 0.6, 0.85), 0.024, P.IRON, "metal")
    a.col(0, -0.15, 0, 0.66, 1.2, 0.08)
    a.col(0, 0.12, 0, 0.3, 0.4, 1.1)


@V((0.2, 0.5, 0.5), (80, 500), "Manok")
def manok(a):
    b = a.body
    b.ball(0, 0.02, 0.24, 0.09, 0.14, 0.1, 0xB06A3A, n=8)
    for i in range(5):
        b.leaf(0, 0.1, 0.27, 0.24, 0.035, 0.3 + i * 0.03, 0.18, 0x3E4A40 if i % 2 else 0x7A3A2A, 70 + i * 10, 3)
    for s in (-1, 1):
        b.ball(s * 0.085, 0.03, 0.25, 0.02, 0.1, 0.065, 0x8F4F2E, n=6)
        b.bar((s * 0.035, 0, 0.16), (s * 0.035, 0, 0.012), 0.007, P.YELLOW, n=4)
        b.box(s * 0.035, -0.02, 0, 0.04, 0.07, 0.01, P.YELLOW)
    hd = a.part("head", 0, -0.09, 0.3)
    hd.ball(0, -0.02, 0.03, 0.035, 0.04, 0.08, 0xC58A4A, n=7)
    hd.ball(0, -0.035, 0.1, 0.032, 0.036, 0.035, 0xC58A4A, n=7)
    hd.box(0, -0.075, 0.09, 0.014, 0.04, 0.012, P.YELLOW)
    hd.box(0, -0.03, 0.125, 0.01, 0.05, 0.035, P.RED)


@V((0.19, 0.95, 0.62), (150, 900), "Aso (Bantay)")
def aso(a):
    b = a.body
    c = 0xB98E5C
    b.ball(0, 0.05, 0.36, 0.1, 0.29, 0.11, c, n=8, rows=5)
    b.ball(0, -0.13, 0.36, 0.105, 0.13, 0.13, c, n=8)
    hd = a.part("head", 0, -0.27, 0.46)
    hd.ball(0, -0.02, 0.04, 0.075, 0.09, 0.075, c, n=8)
    hd.box(0, -0.13, -0.01, 0.06, 0.11, 0.06, 0xD8BC90, bevel=0.015)
    hd.box(0, -0.185, 0.035, 0.03, 0.02, 0.02, P.BLACK)
    for s in (-1, 1):
        hd.box(s * 0.05, 0.02, 0.085, 0.045, 0.02, 0.08, 0x8D6A42, taper=0.3, ry=s * 14)
        hd.box(s * 0.035, -0.1, 0.055, 0.016, 0.01, 0.018, P.BLACK)
    for x, y, n in ((-0.06, -0.17, "leg_fl"), (0.06, -0.17, "leg_fr"), (-0.06, 0.25, "leg_bl"), (0.06, 0.25, "leg_br")):
        leg = a.part(n, x, y, 0.32)
        leg.loft([(-0.32, 0.026, 0.03), (0, 0.036, 0.05)], c, n=6)
    tail = a.part("tail", 0, 0.32, 0.42)
    tail.bar((0, 0, 0), (0, 0.12, 0.13), 0.02, c, n=5)
    tail.bar((0, 0.12, 0.13), (0, 0.1, 0.22), 0.016, 0xD8BC90, n=5)


@V((1.3, 2.46, 1.75), (200, 1300), "Kalabaw", base=False)
def kalabaw(a):
    b = a.body
    c = 0x55524F
    b.ball(0, 0.15, 1.0, 0.42, 0.95, 0.45, c, n=10, rows=6)
    b.ball(0, -0.5, 1.05, 0.36, 0.42, 0.42, c, n=9)
    for x, y in ((-0.24, -0.5), (0.24, -0.5), (-0.24, 0.8), (0.24, 0.8)):
        b.loft([(0, 0.08, 0.09, y, x), (0.4, 0.075, 0.085, y, x), (0.8, 0.13, 0.17, y, x)], c, n=7)
    b.bar((0, 1.08, 1.15), (0.03, 1.16, 0.5), 0.022, c, n=5)
    hd = a.part("head", 0, -0.88, 1.18)
    hd.loft([(-0.4, 0.1, 0.09, -0.3), (-0.12, 0.13, 0.13, -0.16), (0.12, 0.17, 0.18, 0)], c, n=8)
    hd.ball(0, -0.31, -0.36, 0.1, 0.09, 0.07, 0x3C3A38, n=7)
    for s in (-1, 1):
        hd.tube([(s * 0.1, 0, 0.1), (s * 0.4, 0.08, 0.16), (s * 0.62, 0.2, 0.34), (s * 0.58, 0.28, 0.5)], 0.035, 0x8A857A, n=5)
        hd.ball(s * 0.24, 0.02, 0.03, 0.12, 0.03, 0.055, c, n=6)
        hd.ball(s * 0.13, -0.13, 0.0, 0.02, 0.025, 0.022, P.BLACK, n=5)
    a.col(0, 0.1, 0, 0.9, 2.0, 1.45)


@V((0.25, 0.25, 0.25), (60, 300), "Bola", base=False)
def bola(a):
    b = a.body
    b.ball(0, 0, 0.12, 0.12, 0.12, 0.12, 0xB5622F, n=10, rows=6)
    b.lathe(0, 0, 0.115, [(0.119, 0), (0.121, 0.005), (0.119, 0.01)], P.BLACK, n=10)


@V((1, 0.12, 2.1), (60, 1500), "Karatula ng daan")
def karatula(a):
    b = a.body
    b.box(0, 0, -0.4, 0.09, 0.09, 2.1, P.WOOD_DARK)
    b.box(0.02, -0.06, 1.25, 1.0, 0.03, 0.28, P.WOOD_PALE, ry=2)
    sign(b, "BUKID", 0.02, -0.08, 1.39, 0.2, P.WOOD_DARK)
    a.col(0, 0, 0, 0.12, 0.12, 1.7)
