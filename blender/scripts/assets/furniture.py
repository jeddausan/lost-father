"""Household furniture. Each stands on z = 0, back toward +y, front toward -y."""
from lib import palette as P
from lib.builder import asset

B = 0.008  # usual edge softening


def legs(b, w, d, h, t, color, inset=0.0, taper=1.0):
    for x in (-1, 1):
        for y in (-1, 1):
            b.box(x * (w / 2 - t / 2 - inset), y * (d / 2 - t / 2 - inset), 0, t, t, h, color, taper=taper)


@asset("furniture", size=(1.3, 0.8, 0.74), tris=(150, 800), label="Mesang kainan")
def mesa(a):
    b = a.body
    for i in range(5):
        b.box(0, -0.32 + i * 0.16, 0.705, 1.3, 0.156, 0.035, P.WOOD, bevel=B)
    legs(b, 1.18, 0.68, 0.705, 0.07, P.WOOD_DARK)
    for y in (-0.3, 0.3):
        b.box(0, y, 0.6, 1.05, 0.025, 0.1, P.WOOD_DARK)
    for x in (-0.55, 0.55):
        b.box(x, 0, 0.6, 0.025, 0.55, 0.1, P.WOOD_DARK)
    a.col(0, 0, 0, 1.3, 0.8, 0.74)


@asset("furniture", size=(0.42, 0.47, 0.88), tris=(150, 800), label="Silyang kahoy")
def silya(a):
    b = a.body
    b.box(0, 0, 0.42, 0.42, 0.42, 0.03, P.WOOD, bevel=B)
    for x in (-0.18, 0.18):
        b.box(x, -0.17, 0, 0.04, 0.04, 0.42, P.WOOD_DARK)
        b.box(x, 0.195, 0, 0.04, 0.04, 0.88, P.WOOD_DARK, rx=-3)
        b.box(x, 0, 0.18, 0.025, 0.34, 0.03, P.WOOD_DARK)
    b.box(0, 0.218, 0.76, 0.4, 0.025, 0.1, P.WOOD, bevel=B, rx=-3)
    for x in (-0.09, 0, 0.09):
        b.box(x, 0.205, 0.44, 0.045, 0.014, 0.34, P.WOOD, rx=-3)
    b.box(0, -0.17, 0.25, 0.34, 0.022, 0.03, P.WOOD_DARK)
    a.col(0, 0, 0, 0.42, 0.44, 0.45)
    a.col(0, 0.2, 0.45, 0.4, 0.05, 0.42)


@asset("furniture", size=(1.5, 0.7, 0.86), tris=(200, 900), label="Sala set na may solihiya")
def sala_bench(a):
    b = a.body
    b.box(0, -0.02, 0.36, 1.36, 0.56, 0.05, P.NARRA, "gloss", bevel=B)
    b.box(0, -0.03, 0.405, 1.22, 0.44, 0.012, P.BAMBOO, "solihiya")
    for x in (-0.71, 0.71):
        b.box(x, -0.3, 0, 0.065, 0.065, 0.6, P.NARRA, "gloss", bevel=B)
        b.box(x, 0.28, 0, 0.065, 0.065, 0.84, P.NARRA, "gloss", bevel=B, rx=-4)
        b.box(x, -0.03, 0.6, 0.085, 0.66, 0.035, P.NARRA, "gloss", bevel=B)
        b.box(x, 0, 0.3, 0.035, 0.52, 0.07, P.NARRA, "gloss")
    b.box(0, 0.3, 0.77, 1.42, 0.05, 0.09, P.NARRA, "gloss", bevel=0.015, rx=-4)
    b.box(0, 0.272, 0.46, 1.36, 0.035, 0.05, P.NARRA, "gloss", rx=-4)
    for x in (-0.45, 0, 0.45):
        b.box(x, 0.285, 0.5, 0.38, 0.012, 0.28, P.BAMBOO, "solihiya", rx=-4)
    for x in (-0.225, 0.225, -0.665, 0.665):
        b.box(x, 0.285, 0.5, 0.05, 0.03, 0.28, P.NARRA, "gloss", rx=-4)
    a.col(0, 0, 0, 1.5, 0.66, 0.42)
    a.col(0, 0.29, 0.42, 1.46, 0.08, 0.44)


@asset("furniture", size=(0.9, 0.5, 0.4), tris=(100, 700), label="Mababang mesa sa sala")
def mesita(a):
    b = a.body
    b.box(0, 0, 0.365, 0.9, 0.5, 0.035, P.NARRA, "gloss", bevel=0.012)
    legs(b, 0.8, 0.42, 0.365, 0.05, P.NARRA)
    b.box(0, 0, 0.13, 0.74, 0.36, 0.02, P.NARRA, "gloss")
    # Crocheted cover
    b.box(0, 0, 0.4, 0.5, 0.3, 0.004, P.CREAM)
    a.col(0, 0, 0, 0.9, 0.5, 0.4)


@asset("furniture", size=(1.0, 1.9, 0.62), tris=(250, 1100), label="Papag ni Isko, may banig, unan at kumot")
def papag(a):
    b = a.body
    for x in (-0.46, 0.46):
        for y in (-0.9, 0.9):
            b.cyl(x, y, 0, 0.038, 0.62 if y > 0 else 0.46, P.BAMBOO, n=7)
        b.bar((x, -0.92, 0.36), (x, 0.92, 0.36), 0.034, P.BAMBOO, n=6)
    for y in (-0.88, 0, 0.88):
        b.bar((-0.48, y, 0.33), (0.48, y, 0.33), 0.028, P.BAMBOO, n=6)
    b.bar((-0.48, 0.9, 0.56), (0.48, 0.9, 0.56), 0.028, P.BAMBOO, n=6)
    for i in range(13):
        b.box(-0.42 + i * 0.07, 0, 0.385, 0.062, 1.84, 0.014, P.BAMBOO)
    b.box(0, 0, 0.4, 0.9, 1.8, 0.008, P.BAMBOO, "banig")
    b.box(0, 0.68, 0.405, 0.52, 0.32, 0.1, P.CREAM, bevel=0.045)
    # Kumot, kicked to the foot of the bed
    rows = []
    for j in range(6):
        t = j / 5
        rows.append([(-0.4 + i * 0.13 + 0.03 * b.rnd.random(), -0.82 + t * 0.52, 0.425 + 0.05 * b.rnd.random() * (1 if 0 < j < 5 else 0.1)) for i in range(7)])
    b.grid(rows, P.BLUE)
    a.col(0, 0, 0, 1.0, 1.9, 0.42)


@asset("furniture", size=(1.4, 2.0, 0.95), tris=(200, 1000), label="Kama ni Tatay")
def kama(a):
    b = a.body
    for x in (-0.66, 0.66):
        b.box(x, 0.95, 0, 0.08, 0.08, 0.9, P.NARRA, "gloss", bevel=B)
        b.box(x, -0.95, 0, 0.08, 0.08, 0.52, P.NARRA, "gloss", bevel=B)
        b.lathe(x, 0.95, 0.9, [(0.02, 0), (0.035, 0.025), (0, 0.05)], P.NARRA, "gloss", 6)
        b.box(x, 0, 0.26, 0.035, 1.84, 0.12, P.NARRA, "gloss")
    b.box(0, 0.95, 0.72, 1.26, 0.04, 0.12, P.NARRA, "gloss", bevel=B)
    b.box(0, 0.95, 0.44, 1.26, 0.03, 0.06, P.NARRA, "gloss")
    for i in range(7):
        b.box(-0.48 + i * 0.16, 0.95, 0.5, 0.035, 0.025, 0.22, P.NARRA, "gloss")
    b.box(0, -0.95, 0.3, 1.26, 0.035, 0.16, P.NARRA, "gloss", bevel=B)
    b.box(0, 0, 0.34, 1.26, 1.84, 0.1, 0xA9A08A, bevel=0.03)
    b.box(0, -0.12, 0.435, 1.24, 1.58, 0.022, 0x8FA0A8, bevel=0.01)
    b.box(0, 0.36, 0.45, 1.25, 0.2, 0.02, P.CREAM, bevel=0.008)
    b.box(-0.3, 0.72, 0.44, 0.52, 0.32, 0.11, P.CREAM, bevel=0.045)
    # The other pillow is still there, still in its good cover.
    b.box(0.32, 0.72, 0.44, 0.52, 0.32, 0.12, 0xC79A9A, bevel=0.05)
    a.col(0, 0, 0, 1.4, 2.0, 0.46)
    a.col(0, 0.95, 0.46, 1.4, 0.08, 0.44)


@asset("furniture", size=(1.06, 0.56, 1.82), tris=(200, 1000), label="Aparador")
def aparador(a):
    b = a.body
    c, W, D, H = P.NARRA, 1.0, 0.5, 1.7
    b.box(0, 0, 0, W + 0.04, D + 0.02, 0.09, P.WOOD_DARK, bevel=B)
    b.box(0, D / 2 - 0.01, 0.09, W, 0.02, H - 0.09, c)
    for x in (-W / 2 + 0.0125, 0, W / 2 - 0.0125):
        b.box(x, 0.01 if x else 0.02, 0.09, 0.025, D - (0.02 if x else 0.06), H - 0.09, c)
    b.box(0, 0, 0.09, W - 0.03, D - 0.03, 0.02, c)
    b.box(0, 0, H, W + 0.06, D + 0.05, 0.05, P.WOOD_DARK, bevel=0.014)
    b.prism([(-0.5, H + 0.05), (0.5, H + 0.05), (0.24, H + 0.1), (0, H + 0.12), (-0.24, H + 0.1)], -0.24, -0.2, c, "gloss")
    # Right half: shelves. Left half: Tatay's shirts on a rail.
    for z in (0.6, 1.1):
        b.box(0.25, 0.01, z, 0.47, 0.42, 0.02, P.WOOD)
    for z, h, col in ((0.62, 0.09, P.BLUE), (0.71, 0.06, P.CREAM), (1.12, 0.07, 0x7F8C6B)):
        b.box(0.24, 0.02, z, 0.34, 0.28, h, col, bevel=0.015)
    b.bar((-0.48, 0.02, 1.52), (-0.02, 0.02, 1.52), 0.011, P.STEEL, "metal")
    for i, col in enumerate((0x7E8C94, 0xB9A98A, 0x8A5F50, 0x5F7460)):
        x = -0.41 + i * 0.1
        b.box(x, 0.02, 0.86, 0.035, 0.36, 0.6, col, taper=0.82, bevel=0.012)
        b.bar((x, 0.02, 1.45), (x, 0.02, 1.53), 0.004, P.IRON, "metal", 4)
    for side, name in ((-1, "left"), (1, "right")):
        leaf = a.part(f"door_{name}", side * W / 2, -D / 2 - 0.012, 0.1, 0 if side < 0 else 180)
        s = 1 if side < 0 else -1  # which way is outward in the leaf's own space
        w, h = W / 2 - 0.004, H - 0.11
        leaf.box(w / 2, 0, 0, w, 0.022, h, c, "gloss", bevel=0.004)
        for z, ph in ((0.1, 0.55), (0.75, 0.74)):
            leaf.box(w / 2, -s * 0.013, z, w - 0.14, 0.012, ph, P.WOOD, "gloss", bevel=0.005)
        leaf.cyl(w - 0.045, -s * 0.011, 0.7, 0.013, 0.025, P.BRASS, "metal", 6, rx=90 * s)
    a.col(0, D / 2 - 0.02, 0, W, 0.05, H)
    for x in (-W / 2 + 0.02, W / 2 - 0.02):
        a.col(x, 0, 0, 0.04, D, H)
    a.col(0, 0, 0, W, D, 0.11)
    a.col(0.25, 0, 0.11, 0.5, D - 0.06, 1.01)
    a.socket("shelf", 0.25, -0.08, 1.123)


@asset("furniture", size=(1.2, 0.6, 0.78), tris=(200, 1000), label="Mesang-gawaan ni Tatay, may drawer")
def workbench(a):
    b = a.body
    top = 0.74
    for i in range(4):
        b.box(0, -0.2175 + i * 0.145, top - 0.04, 1.2, 0.142, 0.04, P.WOOD_PALE, bevel=0.006)
    legs(b, 1.12, 0.52, top - 0.04, 0.07, P.WOOD_DARK)
    b.box(0, 0, 0.16, 1.04, 0.44, 0.025, P.WOOD)
    b.box(0, 0.25, top - 0.2, 1.0, 0.02, 0.16, P.WOOD_DARK)
    b.box(0, 0.285, top, 1.2, 0.025, 0.04, P.WOOD)
    for x in (-0.52, 0.02):
        b.box(x, 0, top - 0.19, 0.02, 0.48, 0.15, P.WOOD_DARK)
    b.box(0.29, -0.23, top - 0.19, 0.5, 0.02, 0.15, P.WOOD_DARK)
    # Toolbox and coiled wire below
    b.box(-0.25, 0, 0.185, 0.42, 0.22, 0.17, P.RED, "gloss", bevel=0.01)
    b.tube([(-0.38, 0, 0.35), (-0.36, 0, 0.42), (-0.14, 0, 0.42), (-0.12, 0, 0.35)], 0.01, P.IRON, "metal")
    for i in range(2):
        b.lathe(0.27, 0, 0.187 + i * 0.03, [(0.07, 0), (0.12, 0), (0.13, 0.014), (0.12, 0.028), (0.07, 0.028)], P.BLACK, "matte", 9)
    dr = a.part("drawer", -0.25, 0, top - 0.18)
    dr.box(0, -0.262, 0, 0.5, 0.022, 0.135, P.WOOD, bevel=0.004)
    dr.box(0, -0.02, 0.012, 0.47, 0.46, 0.01, P.WOOD_PALE)
    for x in (-0.23, 0.23):
        dr.box(x, -0.02, 0.012, 0.012, 0.46, 0.09, P.WOOD_PALE)
    dr.box(0, 0.205, 0.012, 0.47, 0.012, 0.09, P.WOOD_PALE)
    dr.box(0, -0.285, 0.055, 0.1, 0.025, 0.018, P.BRASS, "metal", bevel=0.004)
    for x, y, c, h in ((-0.15, 0.1, P.YELLOW, 0.03), (-0.1, -0.05, P.IRON, 0.02), (0.15, 0.1, P.CREAM, 0.035)):
        dr.box(x, y, 0.022, 0.07, 0.05, h, c)
    a.col(0, 0, 0.5, 1.2, 0.6, top - 0.5)
    a.col(0, 0.05, 0, 1.12, 0.45, 0.5)
    a.socket("drawer_item", -0.2, -0.13, top - 0.152)
    a.socket("top", 0, 0, top)


@asset("furniture", size=(0.9, 0.46, 1.62), tris=(250, 1400), label="Paminggalan (lagayan ng pinggan)")
def paminggalan(a):
    b = a.body
    c, W, D = P.PAINT_TRIM, 0.86, 0.42
    for x in (-W / 2 + 0.025, W / 2 - 0.025):
        for y in (-D / 2 + 0.025, D / 2 - 0.025):
            b.box(x, y, 0, 0.05, 0.05, 1.56, c)
        b.box(x, 0, 0.14, 0.02, D - 0.1, 0.56, c)
        for i in range(5):
            b.box(x, -0.13 + i * 0.065, 0.78, 0.012, 0.018, 0.76, P.WOOD_PALE)
    for z in (0.14, 0.72, 1.12):
        b.box(0, 0, z, W - 0.02, D - 0.03, 0.022, P.WOOD_PALE)
    b.box(0, 0, 1.56, W + 0.04, D + 0.04, 0.04, c, bevel=0.01)
    b.box(0, D / 2 - 0.02, 0.14, W - 0.08, 0.015, 1.42, P.WOOD)
    b.box(0, -D / 2 + 0.03, 0.72, W - 0.08, 0.03, 0.05, c)
    # Plates standing in a row, glasses upside down
    for i in range(6):
        b.cyl(-0.3 + i * 0.05, 0.06, 0.85, 0.1, 0.008, P.WHITE if i % 3 else 0x9DB4C0, "gloss", 10, ry=82)
    for i in range(6):
        b.cyl(0.08 + (i % 3) * 0.1, 0.05 - (i // 3) * 0.12, 1.143, 0.034, 0.1, 0xB9CCC8, "glass", 8, 0.028)
    b.lathe(-0.22, 0, 1.143, [(0.06, 0), (0.11, 0.07), (0.1, 0.07), (0.05, 0.012), (0, 0.012)], 0x9DB4C0, "gloss", 10)
    for side, name in ((-1, "left"), (1, "right")):
        leaf = a.part(f"door_{name}", side * (W / 2 - 0.045), -D / 2 + 0.005, 0.16, 0 if side < 0 else 180)
        s = 1 if side < 0 else -1
        w, h = W / 2 - 0.05, 0.545
        leaf.box(w / 2, 0, 0, w, 0.02, h, c, bevel=0.004)
        leaf.box(w / 2, -s * 0.012, 0.07, w - 0.12, 0.01, h - 0.14, P.PAINT)
        leaf.box(w - 0.03, -s * 0.02, h / 2, 0.02, 0.02, 0.06, P.WOOD_DARK)
    a.col(0, 0, 0, W, D, 0.14)
    a.col(0, D / 2 - 0.03, 0, W, 0.06, 1.6)
    a.col(0, 0, 0.7, W, D, 0.9)
    for x in (-W / 2 + 0.02, W / 2 - 0.02):
        a.col(x, 0, 0.14, 0.04, D, 0.56)
    a.socket("inside", 0, 0, 0.164)


@asset("furniture", size=(1.9, 0.62, 1.0), tris=(250, 1300), label="Lababo at lutuan, semento at tisa")
def lababo(a):
    b = a.body
    W, D, H = 1.9, 0.6, 0.78
    for x in (-0.89, -0.1, 0.89):
        b.box(x, 0.01, 0, 0.12, D - 0.04, H - 0.08, P.PAINT)
    b.box(0, D / 2 - 0.03, 0, W - 0.1, 0.05, H - 0.08, P.PAINT)
    # Counter with a hole left for the basin
    sx, sw, sd = -0.5, 0.52, 0.38
    b.box((sx + sw / 2 + W / 2) / 2, 0, H - 0.08, W / 2 - sx - sw / 2, D, 0.08, P.WHITE, "gloss")
    b.box((-W / 2 + sx - sw / 2) / 2, 0, H - 0.08, W / 2 + sx - sw / 2, D, 0.08, P.WHITE, "gloss")
    for y in (-1, 1):
        b.box(sx, y * (D / 2 - (D - sd) / 4), H - 0.08, sw, (D - sd) / 2, 0.08, P.WHITE, "gloss")
    b.box(sx, 0, H - 0.22, sw, sd, 0.02, P.STEEL, "metal")
    for x in (-1, 1):
        b.box(sx + x * (sw / 2 - 0.006), 0, H - 0.21, 0.012, sd, 0.2, P.STEEL, "metal")
    for y in (-1, 1):
        b.box(sx, y * (sd / 2 - 0.006), H - 0.21, sw, 0.012, 0.2, P.STEEL, "metal")
    # Tiled splashback
    n = 12
    for i in range(n):
        b.box(-W / 2 + W * (i + 0.5) / n, D / 2 - 0.012, H, W / n - 0.006, 0.02, 0.155, P.WHITE if i % 3 else 0xA9C4C4, "gloss")
    b.tube([(sx, 0.27, H + 0.08), (sx, 0.2, H + 0.2), (sx, 0.08, H + 0.2), (sx, 0.06, H + 0.14)], 0.012, P.STEEL, "metal", 6)
    b.box(sx, 0.2, H + 0.205, 0.05, 0.016, 0.01, P.STEEL, "metal")
    # Curtain under the counter
    for x0, x1, col in ((-0.83, -0.16, 0xB08A78), (-0.04, 0.83, 0xB08A78)):
        m = 12
        rows = [[(x0 + (x1 - x0) * i / m, -0.25 + (0.022 if i % 2 else -0.012), z) for i in range(m + 1)] for z in (0.06, H - 0.12)]
        b.grid(rows, col)
        b.bar((x0, -0.25, H - 0.12), (x1, -0.25, H - 0.12), 0.008, P.IRON, "metal", 5)
    a.col(0, 0, 0, W, D, H)
    a.socket("stove", 0.42, 0, H)
    a.socket("sink", sx, 0, H - 0.2)


@asset("furniture", size=(0.8, 0.3, 1.3), tris=(200, 1200), label="Istante ni Isko")
def istante(a):
    b = a.body
    for x in (-0.385, 0.385):
        b.box(x, 0, 0, 0.03, 0.28, 1.3, P.WOOD_PALE, bevel=0.005)
    b.box(0, 0.14, 0.05, 0.76, 0.012, 1.22, P.WOOD)
    shelves = (0.06, 0.47, 0.87, 1.24)
    for z in shelves:
        b.box(0, 0, z, 0.75, 0.27, 0.022, P.WOOD_PALE)
    colors = (P.RED, P.BLUE, P.GREEN, P.YELLOW, P.CREAM, 0x6D5A7A, P.CLAY)
    for z, x, count in ((0.492, -0.33, 9), (0.892, -0.05, 6)):
        for i in range(count):
            h, t = b.rnd.uniform(0.18, 0.27), b.rnd.uniform(0.022, 0.042)
            b.box(x + t / 2, 0.01, z, t, 0.17, h, colors[(i * 3 + count) % 7], ry=-9 if i == count - 1 else 0)
            x += t + 0.004
    # Small treasures: marbles in a jar, a spinning top
    b.cyl(-0.25, 0, 0.892, 0.05, 0.11, 0xB9CCC8, "glass", 8)
    for i, col in enumerate((P.RED, P.BLUE, P.YELLOW, P.GREEN)):
        b.lathe(-0.265 + (i % 2) * 0.03, -0.015 + (i // 2) * 0.03, 0.895 + i * 0.008, [(0, 0), (0.013, 0.013), (0, 0.026)], col, "gloss", 5)
    b.lathe(0.27, -0.03, 0.082, [(0, 0), (0.05, 0.06), (0.045, 0.09), (0.012, 0.1), (0.01, 0.13), (0, 0.13)], P.YELLOW, "gloss", 8)
    b.box(-0.12, 0, 0.082, 0.34, 0.2, 0.15, 0xA88F6A, bevel=0.006)
    a.col(0, 0, 0, 0.8, 0.3, 1.3)


@asset("furniture", size=(1.0, 0.52, 0.86), tris=(100, 700), label="Mesang pang-aral ni Isko")
def mesa_aral(a):
    b = a.body
    b.box(0, 0, 0.67, 1.0, 0.52, 0.03, P.WOOD_PALE, bevel=B)
    legs(b, 0.94, 0.46, 0.67, 0.05, P.WOOD)
    b.box(0, 0.2, 0.52, 0.86, 0.02, 0.15, P.WOOD)
    b.box(0, 0, 0.5, 0.86, 0.36, 0.015, P.WOOD)
    for x, c in ((-0.25, P.BLUE), (-0.22, P.GREEN), (0.2, P.CREAM)):
        b.box(x, 0, 0.515 + (0.015 if c == P.GREEN else 0), 0.2, 0.26, 0.015, c, rz=x * 20)
    # Open notebook, pencil
    for s in (-1, 1):
        b.box(0.05 + s * 0.078, -0.05, 0.7, 0.155, 0.22, 0.008, P.PAPER, rz=4)
    b.cyl(0.02, -0.13, 0.713, 0.005, 0.15, P.YELLOW, n=6, ry=90, rz=20)
    b.lathe(0.38, 0.14, 0.7, [(0.035, 0), (0.035, 0.1), (0.028, 0.1), (0.028, 0.01), (0, 0.01)], P.STEEL, "metal", 8)
    for i, c in enumerate((P.RED, P.YELLOW, P.BLUE)):
        b.bar((0.38, 0.14, 0.712), (0.36 + i * 0.022, 0.13 + (i % 2) * 0.02, 0.86), 0.0045, c, n=5)
    a.col(0, 0, 0.48, 1.0, 0.52, 0.22)
    a.col(0, 0.2, 0, 0.94, 0.08, 0.48)


@asset("furniture", size=(0.86, 0.44, 1.42), tris=(200, 1100), label="Tokador ni Nanay")
def tokador(a):
    b = a.body
    c = P.NARRA
    W, D, H = 0.84, 0.4, 0.72
    for x in (-W / 2 + 0.015, W / 2 - 0.015):
        b.box(x, 0, 0.07, 0.03, D, H - 0.07, c, "gloss")
    b.box(0, D / 2 - 0.01, 0.07, W - 0.04, 0.02, H - 0.07, c)
    b.box(0, 0, 0.07, W - 0.04, D - 0.02, 0.02, c)
    legs(b, W, D, 0.07, 0.06, P.WOOD_DARK)
    b.box(0, 0, H, W + 0.02, D + 0.04, 0.03, c, "gloss", bevel=0.01)
    for i in range(3):
        z = 0.1 + i * 0.205
        d = a.part(f"drawer_{i + 1}", 0, 0, z)
        d.box(0, -D / 2 - 0.004, 0, W - 0.07, 0.022, 0.195, c, "gloss", bevel=0.006)
        d.box(0, 0, 0.01, W - 0.1, D - 0.06, 0.01, P.WOOD_PALE)
        for x in (-1, 1):
            d.box(x * (W / 2 - 0.055), 0, 0.01, 0.012, D - 0.06, 0.13, P.WOOD_PALE)
        d.box(0, D / 2 - 0.035, 0.01, W - 0.1, 0.012, 0.13, P.WOOD_PALE)
        for x in (-0.2, 0.2):
            d.cyl(x, -D / 2 - 0.012, 0.1, 0.012, 0.022, P.BRASS, "metal", 6, rx=90)
        if i < 2:
            b.box(0, 0.01, z + 0.197, W - 0.06, D - 0.03, 0.006, P.WOOD)
    # Mirror on two turned posts
    for x in (-0.31, 0.31):
        b.box(x, 0.16, H + 0.03, 0.035, 0.03, 0.5, c, "gloss", bevel=B)
    b.prism([(-0.27, 0.8), (0.27, 0.8), (0.27, 1.25), (0.16, 1.38), (0, 1.42), (-0.16, 1.38), (-0.27, 1.25)], 0.15, 0.175, c, "gloss")
    b.prism([(-0.235, 0.835), (0.235, 0.835), (0.235, 1.24), (0.14, 1.35), (0, 1.385), (-0.14, 1.35), (-0.235, 1.24)], 0.144, 0.15, 0xA9BCC0, "metal")
    # Her comb and powder, kept where she left them
    b.lathe(0.27, -0.02, H + 0.03, [(0.045, 0), (0.05, 0.03), (0.042, 0.045), (0, 0.05)], 0xD9B0A8, "gloss", 9)
    b.box(-0.24, -0.04, H + 0.03, 0.15, 0.03, 0.008, P.CLAY, "gloss", rz=18)
    a.col(0, 0, 0, W, D, H + 0.03)
    a.col(0, 0.16, H + 0.03, 0.66, 0.05, 0.65)
    a.socket("top", 0, -0.05, H + 0.03)
