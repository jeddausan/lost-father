"""Everyday things. Wall pieces have their back on y = 0 and hang around z = 0 unless noted."""
import math

from lib import palette as P
from lib.builder import asset


def S(size, tris, label, base=True):
    return asset("props", size=size, tris=tris, base=base, label=label)


@S((0.24, 0.24, 0.028), (40, 200), "Plato")
def plato(a):
    a.body.lathe(0, 0, 0, [(0.07, 0), (0.12, 0.026), (0.114, 0.028), (0.068, 0.008), (0, 0.008)], P.WHITE, "gloss", 12)


@S((0.105, 0.08, 0.09), (40, 220), "Tasa")
def tasa(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.032, 0), (0.04, 0.09), (0.035, 0.09), (0.028, 0.01), (0, 0.01)], 0x9DB4C0, "gloss", 10)
    b.tube([(0.037, 0, 0.07), (0.062, 0, 0.065), (0.062, 0, 0.035), (0.035, 0, 0.025)], 0.006, 0x9DB4C0, "gloss", 5)


@S((0.35, 0.26, 0.22), (120, 400), "Kaldero")
def kaldero(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.105, 0), (0.125, 0.03), (0.125, 0.15), (0.13, 0.155)], P.ALUMINIUM, "metal", 12)
    b.lathe(0, 0, 0.155, [(0.132, 0), (0.125, 0.014), (0.05, 0.034), (0, 0.038)], P.ALUMINIUM, "metal", 12)
    b.lathe(0, 0, 0.19, [(0.01, 0), (0.02, 0.015), (0.015, 0.028), (0, 0.03)], P.BLACK, "matte", 7)
    for s in (-1, 1):
        b.tube([(s * 0.12, -0.035, 0.12), (s * 0.165, -0.03, 0.125), (s * 0.165, 0.03, 0.125), (s * 0.12, 0.035, 0.12)], 0.008, P.ALUMINIUM, "metal", 5)


@S((0.55, 0.38, 0.12), (100, 500), "Kawali")
def kawali(a):
    b = a.body
    with b.at(-0.09, 0, 0):
        b.lathe(0, 0, 0, [(0.07, 0), (0.14, 0.03), (0.185, 0.09), (0.18, 0.092), (0.135, 0.038), (0.065, 0.01), (0, 0.01)], P.IRON, "metal", 12)
        b.bar((0.18, 0, 0.085), (0.36, 0, 0.115), 0.013, P.WOOD_DARK, n=6)


@S((0.66, 0.38, 0.135), (120, 700), "Kalan na de-gas, dalawang apoy")
def kalan(a):
    b = a.body
    b.box(0, 0, 0.015, 0.66, 0.36, 0.075, P.ALUMINIUM, "metal", bevel=0.01)
    for x in (-0.28, 0.28):
        for y in (-0.14, 0.14):
            b.cyl(x, y, 0, 0.015, 0.016, P.BLACK, n=6)
    for x in (-0.16, 0.16):
        b.cyl(x, 0.02, 0.09, 0.05, 0.02, P.BRASS, "metal", 10, 0.04)
        for k in range(4):
            c, s = math.cos(k * math.pi / 2), math.sin(k * math.pi / 2)
            b.bar((x + c * 0.045, 0.02 + s * 0.045, 0.125), (x + c * 0.12, 0.02 + s * 0.12, 0.125), 0.007, P.IRON, "metal", 4)
            b.bar((x + c * 0.12, 0.02 + s * 0.12, 0.09), (x + c * 0.12, 0.02 + s * 0.12, 0.13), 0.007, P.IRON, "metal", 4)
        b.cyl(x, -0.178, 0.052, 0.022, 0.02, P.BLACK, "gloss", 8, rx=90)


@S((0.31, 0.31, 0.56), (120, 500), "Tangke ng gas")
def tangke(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.12, 0), (0.12, 0.04), (0.155, 0.08), (0.155, 0.36), (0.12, 0.42), (0.03, 0.44)], 0x5B7FA0, "gloss", 12)
    for k in range(3):
        t = k * 2.094
        b.bar((0.1 * math.cos(t), 0.1 * math.sin(t), 0.41), (0.1 * math.cos(t), 0.1 * math.sin(t), 0.54), 0.01, 0x5B7FA0, "gloss", 5)
    b.lathe(0, 0, 0.53, [(0.09, 0), (0.115, 0), (0.115, 0.022), (0.09, 0.022), (0.09, 0)], 0x5B7FA0, "gloss", 10)
    b.cyl(0, 0, 0.43, 0.018, 0.07, P.BRASS, "metal", 6)


@S((0.31, 0.31, 0.45), (80, 400), "Timba")
def timba(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.11, 0), (0.15, 0.27), (0.155, 0.27), (0.155, 0.285), (0.142, 0.285), (0.105, 0.015), (0, 0.015)], P.BLUE, "gloss", 12)
    pts = [(0.15 * math.cos(t), 0, 0.27 + 0.17 * math.sin(t)) for t in [math.pi * k / 6 for k in range(7)]]
    b.tube(pts, 0.004, P.IRON, "metal", 4)


@S((0.28, 0.13, 0.11), (40, 250), "Tabo")
def tabo(a):
    b = a.body
    with b.at(-0.075, 0, 0):
        b.lathe(0, 0, 0, [(0.05, 0), (0.064, 0.11), (0.059, 0.11), (0.046, 0.01), (0, 0.01)], P.RED, "gloss", 10)
        b.box(0.13, 0, 0.088, 0.15, 0.025, 0.014, P.RED, "gloss", bevel=0.004)


@S((0.13, 0.13, 0.34), (100, 400), "Termos")
def termos(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.058, 0), (0.06, 0.02), (0.06, 0.22), (0.045, 0.26), (0.035, 0.275)], P.RED, "gloss", 11)
    b.lathe(0, 0, 0.275, [(0.042, 0), (0.042, 0.05), (0.035, 0.062), (0, 0.062)], P.STEEL, "metal", 11)
    b.lathe(0, 0, 0.035, [(0.0615, 0), (0.0625, 0.01), (0.0615, 0.02)], P.STEEL, "metal", 11)


@S((0.105, 0.09, 0.25), (80, 400), "Gasera")
def gasera(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.035, 0), (0.045, 0.015), (0.045, 0.05), (0.022, 0.075), (0.022, 0.09)], P.BRASS, "metal", 9)
    b.lathe(0, 0, 0.09, [(0.026, 0), (0.038, 0.045), (0.024, 0.1), (0.02, 0.16)], 0xC9D6D2, "glass", 9)
    b.tube([(0.042, 0, 0.045), (0.06, 0, 0.04), (0.06, 0, 0.015), (0.042, 0, 0.012)], 0.005, P.BRASS, "metal", 4)


@S((0.36, 0.13, 0.55), (120, 600), "Radyo ni Tatay, bukas ang likod")
def radyo(a):
    b = a.body
    # A shell with an open back, so the repair job shows
    b.box(0, -0.05, 0, 0.36, 0.02, 0.22, P.RED, "gloss", bevel=0.006)
    b.box(0, 0.005, 0, 0.36, 0.1, 0.014, P.RED, "gloss")
    b.box(0, 0.005, 0.206, 0.36, 0.1, 0.014, P.RED, "gloss")
    for x in (-0.173, 0.173):
        b.box(x, 0.005, 0, 0.014, 0.1, 0.22, P.RED, "gloss")
    b.box(-0.07, -0.061, 0.035, 0.18, 0.006, 0.15, P.BLACK)
    for i in range(6):
        b.box(-0.07, -0.0655, 0.047 + i * 0.024, 0.165, 0.005, 0.008, P.STEEL, "metal")
    b.box(0.1, -0.061, 0.14, 0.12, 0.006, 0.045, P.CREAM, "gloss")
    b.box(0.115, -0.0655, 0.142, 0.004, 0.004, 0.041, P.RED)
    for x in (0.07, 0.13):
        b.cyl(x, -0.06, 0.08, 0.02, 0.018, P.CREAM, "gloss", 9, rx=90)
    # Insides
    b.box(0.06, -0.01, 0.014, 0.18, 0.06, 0.006, P.GREEN)
    for x, h, c in ((0.0, 0.05, P.STEEL), (0.05, 0.035, P.YELLOW), (0.09, 0.06, P.STEEL), (0.13, 0.03, P.CLAY)):
        b.cyl(x, -0.01, 0.02, 0.012, h, c, "metal", 6)
    b.cyl(-0.08, -0.04, 0.11, 0.06, 0.04, P.IRON, "metal", 9, 0.025, rx=-90)
    b.tube([(0.02, 0.0, 0.05), (-0.02, 0.05, 0.03), (-0.06, 0.062, 0.05)], 0.003, P.YELLOW, n=4)
    b.bar((0.15, 0.03, 0.215), (0.05, 0.03, 0.55), 0.004, P.STEEL, "metal", 5)
    b.tube([(-0.12, 0, 0.22), (-0.12, 0, 0.25), (0.02, 0, 0.25), (0.02, 0, 0.22)], 0.007, P.BLACK, n=5)


@S((0.24, 0.075, 0.075), (60, 350), "Flashlight ni Tatay")
def flashlight(a):
    b = a.body
    with b.at(0.12, 0, 0.0375, ry=-90):
        b.cyl(0, 0, 0, 0.023, 0.012, P.IRON, "metal", 10)
        b.cyl(0, 0, 0.012, 0.022, 0.155, P.STEEL, "metal", 10)
        b.cyl(0, 0, 0.05, 0.0245, 0.05, P.BLACK, "matte", 10)
        b.cyl(0, 0, 0.167, 0.024, 0.04, P.STEEL, "metal", 10, 0.037)
        b.cyl(0, 0, 0.207, 0.0375, 0.024, P.STEEL, "metal", 10)
        b.cyl(0, 0, 0.231, 0.031, 0.003, P.CREAM, "gloss", 10)
        b.box(0.023, 0, 0.12, 0.01, 0.014, 0.03, P.RED, "gloss")


@S((0.075, 0.032, 0.008), (30, 250), "Maliit na susi")
def susi(a):
    b = a.body
    b.lathe(-0.022, 0, 0, [(0.008, 0), (0.016, 0), (0.016, 0.007), (0.008, 0.007), (0.008, 0)], P.BRASS, "metal", 9)
    b.box(0.015, 0, 0.001, 0.045, 0.007, 0.006, P.BRASS, "metal")
    for x, d in ((0.026, 0.014), (0.034, 0.01)):
        b.box(x, -d / 2 - 0.002, 0.001, 0.005, d, 0.006, P.BRASS, "metal")


@S((0.16, 0.22, 0.012), (30, 250), "Sulat ni Tatay")
def sulat(a):
    b = a.body
    rows = [[(-0.075 + i * 0.05, -0.105 + j * 0.0525, 0.002 + 0.008 * (abs(j - 2) / 2) ** 2 * (i / 3)) for i in range(4)] for j in range(5)]
    b.grid(rows, P.PAPER)
    for i in range(6):
        w = 0.11 - (i % 3) * 0.02
        b.box(-0.055 + w / 2, 0.075 - i * 0.027, 0.0045, w, 0.004, 0.001, 0x55607A)


@S((0.16, 0.12, 0.03), (10, 200), "Nakatuping papel")
def papel(a):
    b = a.body
    b.grid([[(-0.08, -0.055, 0.002), (0.08, -0.055, 0.004)], [(-0.08, 0.06, 0.003), (0.08, 0.06, 0.003)]], P.PAPER)
    b.grid([[(-0.079, 0.06, 0.004), (0.079, 0.06, 0.004)], [(-0.077, 0.0, 0.024), (0.077, 0.0, 0.027)], [(-0.076, -0.045, 0.019), (0.076, -0.045, 0.025)]], P.PAPER)
    b.box(0, 0.056, 0.0, 0.158, 0.004, 0.006, P.PAPER)


def frame(b, w, h, color):
    t = 0.022
    b.box(0, -0.008, -h / 2, w, 0.012, h, P.WOOD_DARK)
    for x in (-1, 1):
        b.box(x * (w / 2 - t / 2), -0.012, -h / 2, t, 0.024, h, color, "gloss", bevel=0.004)
    for z in (-h / 2, h / 2 - t):
        b.box(0, -0.012, z, w - t, 0.0235, t, color, "gloss", bevel=0.004)


def person(b, x, z, s, shirt, hair=P.BLACK, y=-0.0155):
    """A tiny flat figure for photographs: head and shoulders."""

    def disc(cx, cz, rx, rz, c, dy, n=9):
        b.prism([(cx + rx * math.cos(2 * math.pi * i / n), cz + rz * math.sin(2 * math.pi * i / n)) for i in range(n)], y - dy, y, c)
    disc(x, z, 0.03 * s, 0.045 * s, shirt, 0.0005)
    disc(x, z + 0.06 * s, 0.018 * s, 0.022 * s, hair, 0.001)
    disc(x, z + 0.056 * s, 0.014 * s, 0.017 * s, P.SKIN, 0.0018)


@S((0.32, 0.024, 0.25), (80, 450), "Litrato nina Tatay at Isko", base=False)
def litrato(a):
    b = a.body
    frame(b, 0.32, 0.25, P.NARRA)
    b.box(0, -0.0145, -0.103, 0.276, 0.001, 0.206, 0x9FB4B4)
    b.box(0, -0.0152, -0.103, 0.276, 0.0008, 0.07, 0x7F8C5B)
    person(b, -0.035, -0.02, 1.25, P.BLUE, y=-0.016)
    person(b, 0.05, -0.05, 0.95, P.YELLOW, y=-0.017)
    b.box(-0.075, -0.0175, -0.055, 0.045, 0.001, 0.03, P.RED)


@S((0.62, 0.24, 0.62), (150, 900), "Altar, may litrato ni Nanay", base=False)
def altar(a):
    b = a.body
    b.box(0, -0.12, -0.02, 0.62, 0.24, 0.025, P.NARRA, "gloss", bevel=0.006)
    for x in (-0.24, 0.24):
        b.prism([(x - 0.012, -0.16), (x + 0.012, -0.16), (x + 0.012, -0.02), (x - 0.012, -0.02)], -0.18, -0.002, P.NARRA, "gloss")
    m = 14
    b.grid([[(-0.3 + 0.6 * i / m, -0.243 + (0.004 if i % 2 else -0.004), z + (0.02 if i % 2 and z < -0.03 else 0)) for i in range(m + 1)] for z in (-0.09, 0.0)], P.CREAM)
    # Cross
    b.box(0.0, -0.02, 0.2, 0.022, 0.016, 0.24, P.WOOD_DARK)
    b.box(0.0, -0.02, 0.35, 0.13, 0.016, 0.022, P.WOOD_DARK)
    # Nanay
    with b.at(0, -0.1, 0.105, rx=-8):
        frame(b, 0.17, 0.2, P.BRASS)
        b.box(0, -0.0145, -0.078, 0.126, 0.001, 0.156, 0xD8C8B4)
        person(b, 0, -0.035, 1.6, 0xC79A9A, y=-0.016)
    # Sampaguita over the frame, a candle each side
    for i in range(11):
        t = math.pi * i / 10
        b.lathe(-0.082 * math.cos(t), -0.128, 0.09 - 0.075 * math.sin(t), [(0, 0), (0.009, 0.007), (0, 0.014)], P.WHITE, "matte", 5)
    for x, h in ((-0.2, 0.11), (0.2, 0.075)):
        b.lathe(x, -0.12, 0.005, [(0.028, 0), (0.032, 0.014), (0.014, 0.018)], P.BRASS, "metal", 8)
        b.cyl(x, -0.12, 0.02, 0.011, h, P.CREAM, n=7)
        b.cyl(x, -0.12, 0.02 + h, 0.0015, 0.012, P.BLACK, n=4)


@S((0.38, 0.03, 0.56), (40, 600), "Kalendaryo", base=False)
def kalendaryo(a):
    b = a.body
    b.box(0, -0.008, -0.28, 0.38, 0.006, 0.55, P.PAPER)
    b.box(0, -0.0125, 0.03, 0.34, 0.003, 0.21, 0x7FA3A8)
    b.box(0, -0.0145, 0.03, 0.34, 0.002, 0.08, P.GREEN)
    b.box(0, -0.014, 0.245, 0.38, 0.016, 0.03, P.RED, "gloss")
    for r in range(5):
        for c in range(7):
            if r == 0 and c < 2 or r == 4 and c > 4:
                continue
            red = c == 0
            b.box(-0.14 + c * 0.0465, -0.0118, -0.03 - r * 0.048, 0.024, 0.002, 0.024, P.RED if red else 0x6B6B66)
    # The day he left, circled
    ring = [(-0.14 + 0.024 * math.cos(math.pi * k / 4), -0.0145, -0.162 + 0.024 * math.sin(math.pi * k / 4)) for k in range(9)]
    b.tube(ring, 0.002, P.BLUE, n=4)


@S((0.28, 0.045, 0.28), (60, 400), "Orasan", base=False)
def orasan(a):
    b = a.body
    b.cyl(0, 0, 0, 0.14, 0.03, P.PAINT_TRIM, "gloss", 16, rx=90)
    b.cyl(0, -0.03, 0, 0.122, 0.004, P.CREAM, "gloss", 16, rx=90)
    for k in range(12):
        with b.at(0, -0.036, 0, ry=k * 30):
            b.box(0, 0, 0.095, 0.006 if k % 3 else 0.011, 0.003, 0.016, P.BLACK)
    # Ten past six
    for angle, length, w in ((185, 0.06, 0.011), (60, 0.088, 0.007)):
        with b.at(0, -0.04, 0, ry=angle):
            b.box(0, 0, -0.012, w, 0.003, length, P.BLACK)
    b.cyl(0, -0.038, 0, 0.009, 0.006, P.RED, n=8, rx=90)


@S((0.42, 0.34, 1.16), (200, 1000), "Bentilador")
def bentilador(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.17, 0), (0.17, 0.02), (0.05, 0.06), (0.03, 0.08)], P.PAINT, "gloss", 12)
    b.cyl(0, 0, 0.07, 0.014, 0.82, P.STEEL, "metal", 8)
    b.box(0, 0.05, 0.84, 0.1, 0.17, 0.12, P.PAINT, "gloss", bevel=0.025)
    z = 0.94
    for k in range(3):
        with b.at(0, -0.09, z, ry=k * 120):
            b.box(0, 0, 0.03, 0.09, 0.006, 0.14, 0x8FB3BB, "gloss", rz=22, taper=1.25)
    b.cyl(0, -0.07, z, 0.035, 0.04, P.CREAM, "gloss", 9, rx=90)
    n = 14
    for y, r in ((-0.05, 0.185), (-0.1, 0.205), (-0.14, 0.17)):
        ring = [(r * math.cos(2 * math.pi * i / n), y, z + r * math.sin(2 * math.pi * i / n)) for i in range(n + 1)]
        b.tube(ring, 0.004, P.STEEL, "metal", 3)
    for i in range(n):
        t = 2 * math.pi * i / n
        c, s = math.cos(t), math.sin(t)
        b.tube([(0.185 * c, -0.05, z + 0.185 * s), (0.205 * c, -0.1, z + 0.205 * s), (0.17 * c, -0.14, z + 0.17 * s), (0.03 * c, -0.155, z + 0.03 * s)], 0.002, P.STEEL, "metal", 3)
    b.cyl(0, -0.15, z, 0.035, 0.01, P.PAINT, "gloss", 9, rx=90)
    a.col(0, 0, 0, 0.32, 0.3, 1.1)


@S((0.33, 0.26, 0.42), (100, 500), "Bag pang-eskuwela")
def bag(a):
    b = a.body
    b.box(0, 0, 0, 0.3, 0.16, 0.38, P.BLUE, bevel=0.045, taper=0.9)
    b.box(0, -0.1, 0.05, 0.23, 0.06, 0.17, 0x35607D, bevel=0.022)
    b.box(0, -0.086, 0.25, 0.25, 0.015, 0.018, P.YELLOW)
    b.box(0, -0.134, 0.15, 0.19, 0.008, 0.012, P.YELLOW)
    b.tube([(-0.03, 0.02, 0.37), (-0.03, 0.02, 0.41), (0.03, 0.02, 0.41), (0.03, 0.02, 0.37)], 0.007, 0x35607D, n=5)
    for x in (-0.08, 0.08):
        b.tube([(x, 0.075, 0.33), (x * 1.2, 0.115, 0.25), (x * 1.25, 0.11, 0.12), (x, 0.08, 0.06)], 0.012, 0x35607D, n=4)


@S((0.27, 0.13, 0.15), (120, 700), "Trak na gawa sa lata")
def trak(a):
    b = a.body
    b.box(0, 0, 0.035, 0.26, 0.08, 0.012, P.WOOD_PALE)
    b.box(0.09, 0, 0.047, 0.07, 0.09, 0.055, P.RED, "metal", bevel=0.004)
    b.box(0.078, 0, 0.1, 0.045, 0.085, 0.045, P.RED, "metal", taper=0.85)
    b.box(0.1, 0, 0.107, 0.008, 0.065, 0.026, 0xA9BCC0, "metal", ry=-9)
    # A sardine tin for the bed
    for y in (-0.047, 0.047):
        b.box(-0.05, y, 0.047, 0.17, 0.004, 0.05, P.STEEL, "metal")
    for x in (-0.133, 0.033):
        b.box(x, 0, 0.047, 0.004, 0.096, 0.05, P.STEEL, "metal")
    b.box(-0.05, 0, 0.047, 0.17, 0.092, 0.004, P.STEEL, "metal")
    b.box(-0.05, -0.05, 0.057, 0.12, 0.002, 0.028, P.YELLOW, "gloss")
    # Bottle-cap wheels
    for x in (-0.085, 0.085):
        b.bar((x, -0.055, 0.026), (x, 0.055, 0.026), 0.004, P.IRON, "metal", 5)
        for y in (-0.062, 0.05):
            b.cyl(x, y + 0.012, 0.026, 0.026, 0.012, P.YELLOW if x > 0 else P.BLUE, "metal", 10, rx=90)


@S((0.25, 0.27, 0.06), (40, 300), "Tsinelas ni Isko")
def tsinelas(a):
    b = a.body
    for s, turn in ((-1, 6), (1, -10)):
        with b.at(s * 0.07, s * 0.012, 0, rz=turn):
            pts = [(-0.03, -0.12), (0.03, -0.12), (0.045, -0.07), (0.034, 0.02), (0.036, 0.1), (0.02, 0.12), (-0.02, 0.12), (-0.036, 0.1), (-0.034, 0.02), (-0.045, -0.07)]
            v = [(x, y, z) for z in (0, 0.02) for x, y in pts]
            n = len(pts)
            b.add(v, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], P.BLUE, "matte", (0, 0, 0.01))
            for x in (-0.034, 0.034):
                b.tube([(0, -0.075, 0.018), (x * 0.6, -0.045, 0.05), (x, 0.01, 0.018)], 0.006, P.CREAM, n=4)


@S((0.42, 0.07, 1.2), (400, 2200), "Walis tambo")
def walis_tambo(a):
    b = a.body
    b.cyl(0, 0, 0.36, 0.0125, 0.84, P.BAMBOO, n=9)
    for z in (0.62, 0.88, 1.1):
        b.cyl(0, 0, z, 0.0138, 0.008, 0x8F7443, n=9)
    # Soft grass, fanned out from the binding and brushed to one side by years of use
    for layer in (-1, 0, 1):
        for i in range(17):
            t = (i - 8) / 8
            end = (0.19 * t + 0.01, layer * 0.016, 0.012 * abs(t) + 0.02 * b.rnd.random())
            mid = (0.115 * t, layer * 0.019, 0.21)
            c = (0xC2AB72, 0xAE955C, 0xB9A067)[(i + layer) % 3]
            b.bar((0.03 * t, layer * 0.01, 0.41), mid, 0.0075, c, n=4)
            b.bar(mid, end, 0.0062, c, n=4)
    for z, half in ((0.27, 0.092), (0.315, 0.072), (0.36, 0.05)):
        b.box(0, 0, z, half * 2, 0.052, 0.012, P.RED, bevel=0.004)
    b.cyl(0, 0, 0.385, 0.03, 0.05, P.RED, n=10, r2=0.018)


@S((0.27, 0.27, 1.3), (300, 2400), "Walis tingting")
def walis_tingting(a):
    """Coconut-leaf ribs tied round a stick: the broom for the yard."""
    b = a.body
    b.cyl(0, 0, 0.3, 0.014, 1.0, P.BAMBOO, n=9)
    for i in range(64):
        t = i * 2.399
        k = (i / 64) ** 0.5
        c = (0x8A6B3F, 0x75582F, 0x9B7C4B)[i % 3]
        x, y = math.cos(t) * k, math.sin(t) * k
        b.bar((x * 0.026, y * 0.026, 0.52 - 0.03 * k), (x * 0.05, y * 0.05, 0.28), 0.0028, c, n=3)
        b.bar((x * 0.05, y * 0.05, 0.28), (x * 0.125, y * 0.125, 0.004 + 0.03 * b.rnd.random()), 0.0024, c, n=3)
    for z in (0.4, 0.46):
        b.cyl(0, 0, z, 0.034, 0.02, 0x5B7F8C, n=10)


@S((0.1, 0.03, 0.33), (60, 500), "Karit")
def karit(a):
    """Rice sickle. The handle is upright; the blade hooks forward."""
    b = a.body
    b.cyl(0, 0, 0, 0.0135, 0.13, P.WOOD, n=9)
    b.cyl(0, 0, 0.125, 0.0155, 0.015, P.IRON, "metal", n=9)
    inner, outer = [], []
    for i in range(9):
        t = math.radians(-95 + i * 24)
        cx, cz, r = 0.012, 0.235, 0.09
        inner.append((cx + (r - 0.018 * (1 - i / 9)) * math.cos(math.pi + t * -0.9), cz + (r - 0.018 * (1 - i / 9)) * math.sin(math.pi + t * -0.9)))
        outer.append((cx + r * math.cos(math.pi + t * -0.9), cz + r * math.sin(math.pi + t * -0.9)))
    b.bar((0, 0, 0.12), (outer[0][0], 0, outer[0][1] + 0.012), 0.005, P.IRON, "metal", 6)
    for k in range(8):
        quad = [outer[k], outer[k + 1], inner[k + 1], inner[k]]
        area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(quad, quad[1:] + quad[:1]))
        b.prism(quad if area > 0 else quad[::-1], -0.0015, 0.0015, P.STEEL, "metal")


@S((0.2, 0.17, 0.035), (40, 400), "Pamunas ng mesa")
def pamunas(a):
    """A cloth bunched under a hand."""
    b = a.body
    rows = []
    for j in range(7):
        row = []
        for i in range(8):
            x, y = (i / 7 - 0.5) * 0.2, (j / 6 - 0.5) * 0.17
            far = min(1, math.hypot(x / 0.1, y / 0.085))
            row.append((x, y, 0.003 + 0.031 * (1 - far) ** 0.6 * (0.8 + 0.2 * math.sin(i * 2.1 + j * 1.7)) + 0.004 * b.rnd.random() * (1 - far)))
        rows.append(row)
    b.grid(rows, 0xC98F7A)


@S((0.42, 0.035, 0.8), (120, 700), "Malaking kutsara at tinidor", base=False)
def kutsara_tinidor(a):
    b = a.body
    c = P.NARRA

    def flat(points, x):
        b.prism([(x + px, pz) for px, pz in points], -0.03, -0.006, c, "gloss")

    bowl = [(0.062 * math.cos(t), 0.27 + 0.115 * math.sin(t)) for t in [2 * math.pi * i / 12 for i in range(12)]]
    flat(bowl, -0.14)
    b.prism([(-0.14 + 0.042 * math.cos(t), 0.275 + 0.085 * math.sin(t)) for t in [2 * math.pi * i / 10 for i in range(10)]], -0.032, -0.03, P.WOOD_DARK)
    for x in (-0.14, 0.14):
        flat([(-0.022, -0.4), (0.022, -0.4), (0.03, -0.34), (0.014, 0.17), (-0.014, 0.17), (-0.03, -0.34)], x)
        b.lathe(x, -0.02, -0.33, [(0, 0), (0.017, 0.017), (0, 0.034)], P.BRASS, "metal", 6)
    flat([(-0.02, 0.14), (0.02, 0.14), (0.062, 0.2), (0.062, 0.25), (-0.062, 0.25), (-0.062, 0.2)], 0.14)
    for i in range(4):
        x = 0.14 - 0.051 + i * 0.034
        b.box(x, -0.018, 0.24, 0.02, 0.024, 0.15, c, "gloss", taper=0.7)


@S((0.52, 0.17, 0.82), (80, 500), "Dyaket ni Tatay, nakasabit", base=False)
def dyaket(a):
    b = a.body
    c = 0x5C6650
    b.box(0, -0.01, 0.0, 0.12, 0.02, 0.06, P.WOOD_DARK, bevel=0.004)
    b.tube([(0, -0.01, 0.03), (0, -0.05, 0.03), (0, -0.055, 0.05)], 0.006, P.BRASS, "metal", 5)
    # Hangs from the collar, folds deepening toward the hem
    n = 14
    rows = []
    for z, half, depth, fold in ((0.02, 0.05, 0.05, 0), (-0.06, 0.17, 0.06, 0.004), (-0.3, 0.17, 0.07, 0.012), (-0.68, 0.19, 0.075, 0.02)):
        ring = []
        for i in range(n + 1):
            t = 2 * math.pi * i / n
            k = 1 + (fold / 0.05) * (0.5 if i % 2 else -0.5)
            ring.append((half * math.cos(t) * (1 + fold), -0.085 + depth * math.sin(t) * k, z))
        rows.append(ring)
    b.grid(rows, c)
    for s in (-1, 1):
        b.bar((s * 0.14, -0.085, -0.05), (s * 0.2, -0.085, -0.3), 0.045, c, n=7)
        b.bar((s * 0.2, -0.085, -0.29), (s * 0.21, -0.1, -0.56), 0.041, c, n=7)
        b.box(s * 0.09, -0.163, -0.52, 0.1, 0.012, 0.11, 0x4F5945)
    b.box(0, -0.148, -0.66, 0.012, 0.012, 0.58, P.BRASS, "metal")
    b.box(0, -0.085, -0.02, 0.17, 0.11, 0.05, 0x4F5945, bevel=0.015)


@S((0.3, 0.3, 0.52), (40, 300), "Bumbilyang nakasabit", base=False)
def bumbilya(a):
    b = a.body  # origin: where the cord meets the ceiling
    b.cyl(0, 0, -0.3, 0.005, 0.3, P.BLACK, n=5)
    b.lathe(0, 0, -0.42, [(0.15, 0), (0.05, 0.1), (0.022, 0.125), (0, 0.125), (0.02, 0.118), (0.045, 0.095), (0.145, 0)], P.PAINT_TRIM, "sheet", 10)
    b.cyl(0, 0, -0.4, 0.02, 0.09, P.BRASS, "metal", 8)
    b.lathe(0, 0, -0.515, [(0, 0), (0.03, 0.02), (0.038, 0.055), (0.022, 0.105), (0.018, 0.118)], 0xFFE2AE, "glow", 9)
    a.socket("light", 0, 0, -0.52)


@S((0.58, 0.58, 0.62), (100, 400), "Banga")
def banga(a):
    b = a.body
    b.lathe(0, 0, 0, [(0.11, 0), (0.24, 0.12), (0.29, 0.3), (0.24, 0.47), (0.13, 0.55), (0.16, 0.61), (0.14, 0.61), (0.115, 0.55), (0.0, 0.5)], P.CLAY, "matte", 13)
    b.lathe(0, 0, 0.6, [(0.17, 0), (0.17, 0.018), (0, 0.02)], P.WOOD, "matte", 11)
    a.col(0, 0, 0, 0.5, 0.5, 0.6)


@S((0.42, 0.42, 0.21), (100, 700), "Takip ng ulam")
def takip(a):
    b = a.body
    n = 12
    prof = [(0.21, 0), (0.2, 0.05), (0.16, 0.12), (0.09, 0.17), (0.02, 0.185)]
    for i, ((r0, h0), (r1, h1)) in enumerate(zip(prof, prof[1:])):
        ring = lambda r, h: [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), h) for k in range(n + 1)]
        b.grid([ring(r0, h0), ring(r1, h1)], (P.RED, P.YELLOW, P.GREEN, P.BLUE)[i])
    b.lathe(0, 0, 0.18, [(0.02, 0), (0.026, 0.015), (0.015, 0.03), (0, 0.03)], P.RED, "gloss", 8)


@S((0.7, 0.45, 0.012), (10, 100), "Pamunas ng paa")
def basahan(a):
    b = a.body
    for i, c in enumerate((P.RED, P.CREAM, P.BLUE, P.CREAM, P.GREEN, P.CREAM, P.RED)):
        b.box(-0.3 + i * 0.1, 0, 0, 0.1, 0.45, 0.01, c)
