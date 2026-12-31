"""Plants and rocks. One material each, so the game can draw hundreds in a single call."""
import math

from lib.builder import asset


def N(size, tris, label, base=False):
    return asset("nature", size=size, tris=tris, base=base, label=label)


def palm(a, height, lean, fronds):
    b = a.body
    n = 8

    def bend(t):
        return lean * t * t

    for i in range(n):
        t0, t1 = i / n, (i + 1.03) / n
        r0, r1 = 0.17 - t0 * 0.075, 0.155 - t1 * 0.075
        if i == 0:
            r0 = 0.25
        b.loft([(t0 * height - (0.4 if i == 0 else 0), r0, r0, 0, bend(t0)), (t1 * height, r1, r1, 0, bend(t1))], 0x85796A if i % 2 else 0x796D5F, "leafy", 7)
    for i in range(fronds):
        high = i % 2
        b.leaf(bend(1), 0, height, 2.7 + b.rnd.random() * 0.6, 0.36, 1.4 if high else 0.4, 1.8 if high else 2.0, 0x71864A if high else 0x5E7541, i / fronds * 360 + b.rnd.random() * 16, 5)
    for i in range(5):
        t = i * 1.31
        b.ball(bend(1) + math.cos(t) * 0.2, math.sin(t) * 0.2, height - 0.2, 0.12, 0.12, 0.15, 0x7D8046, "leafy", 6, 3)


@N((4.83, 5, 8.2), (250, 900), "Niyog")
def niyog_a(a):
    palm(a, 6.6, 0.9, 13)


@N((4.77, 5, 9.8), (250, 900), "Niyog, mataas")
def niyog_b(a):
    palm(a, 8.2, 1.7, 12)


@N((3.26, 3.25, 2.77), (150, 900), "Saging")
def saging(a):
    b = a.body
    for s in range(3):
        h = (2.3, 1.6, 1.3)[s]
        t = s * 2.1
        ox, oy = (math.cos(t) * 0.45, math.sin(t) * 0.45) if s else (0, 0)
        b.loft([(-0.3, 0.13, 0.13, oy, ox), (h, 0.07, 0.07, oy, ox)], 0x8C9159, "leafy", 7)
        for i in range(7):
            b.leaf(ox, oy, h - 0.05, (1.9 - s * 0.35) * (0.85 + 0.3 * b.rnd.random()), 0.27, 1.2, 1.5, 0x7F9A4C if i % 2 else 0x6E8C47, i / 7 * 360 + b.rnd.random() * 25)
    for i in range(12):
        t = i * 0.9
        b.bar((0.2 + 0.07 * math.cos(t), 0.07 * math.sin(t), 2.0 - i * 0.045), (0.2 + 0.13 * math.cos(t), 0.13 * math.sin(t), 2.1 - i * 0.045), 0.02, 0xA9A84C, "leafy", 4)


def crown(b, x, y, z, r, squash, color):
    """A lumpy ball of leaves."""
    rings, n = [], 9
    for i in range(6):
        t = math.pi * (0.08 + 0.84 * i / 5)
        rings.append([(x + r * (1 + 0.16 * math.sin(k * 2.3 + i * 1.7)) * math.sin(t) * math.cos(2 * math.pi * k / n), y + r * (1 + 0.16 * math.cos(k * 1.9 + i)) * math.sin(t) * math.sin(2 * math.pi * k / n), z - r * squash * math.cos(t)) for k in range(n)])
    v = [p for ring in rings for p in ring]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(5) for k in range(n)]
    b.add(v, f + [tuple(range(n))[::-1], tuple(range(len(v) - n, len(v)))], color, "leafy")


@N((5.4, 5.2, 5.4), (300, 1200), "Mangga")
def mangga(a):
    b = a.body
    b.loft([(-0.4, 0.42, 0.4), (0.3, 0.3, 0.29), (2.2, 0.2, 0.2)], 0x5F5145, "leafy", 8)
    for i in range(4):
        t = i * 1.57 + 0.4
        b.bar((0, 0, 1.8), (math.cos(t) * 1.1, math.sin(t) * 1.1, 3.1), 0.09, 0x5F5145, "leafy", 5)
    crown(b, 0, 0, 4.1, 1.6, 0.8, 0x587047)
    for i in range(5):
        t = i * 1.257
        crown(b, math.cos(t) * 1.4, math.sin(t) * 1.4, 3.4 + (i % 2) * 0.4, 1.2, 0.8, 0x4C6340 if i % 2 else 0x5B7449)


@N((4.0, 4.0, 6.6), (500, 1900), "Kawayan")
def kawayan(a):
    b = a.body
    for i in range(12):
        t = i * 2.4
        h = 4.6 + 2 * b.rnd.random()
        out = 0.25 + 0.13 * i ** 0.5
        c, s = math.cos(t), math.sin(t)
        tip = 0.4 + 0.9 * b.rnd.random()
        b.loft([(-0.3, 0.05, 0.05, s * out, c * out), (h * 0.55, 0.04, 0.04, s * (out + tip * 0.25), c * (out + tip * 0.25)), (h, 0.015, 0.015, s * (out + tip), c * (out + tip))], 0x99A05C if i % 3 else 0x86924F, "leafy", 5)
        for k in range(5):
            f = 0.5 + k * 0.11
            o = out + tip * f * f
            b.leaf(c * o, s * o, h * f, 0.95, 0.12, 0.25, 0.8, 0x8A9F58 if k % 2 else 0x748C4B, k * 140 + i * 40, 2)


@N((5.97, 5.88, 13.5), (300, 1500), "Malaking puno ng gubat")
def puno(a):
    b = a.body
    b.loft([(-0.5, 0.55, 0.52), (1.2, 0.36, 0.35), (6, 0.26, 0.26, 0.1), (9.5, 0.17, 0.17, 0.0, 0.2)], 0x6A5B4C, "leafy", 9)
    for i in range(5):  # buttress roots
        with b.at(rz=i * 72 + 10):
            b.add([(0.2, -0.05, -0.4), (1.25, 0, -0.4), (0.24, 0, 2.0), (0.2, 0.05, -0.4)], [(0, 1, 2), (1, 3, 2), (0, 2, 3), (0, 3, 1)], 0x62544A, "leafy", (0.45, 0, 0.3))
    for i in range(4):
        t = i * 1.57 + 0.8
        b.bar((0.1, 0, 7.6 + i * 0.3), (math.cos(t) * 2, math.sin(t) * 2, 9.8 + i * 0.3), 0.09, 0x6A5B4C, "leafy", 5)
        crown(b, math.cos(t) * 2.1, math.sin(t) * 2.0, 10.4 + i * 0.2, 1.5, 0.6, 0x4B6242 if i % 2 else 0x415A40)
    crown(b, 0.1, 0, 11.7, 2.1, 0.7, 0x55704A)


@N((2.87, 2.87, 3.7), (200, 900), "Pakong puno")
def pako(a):
    b = a.body
    b.loft([(-0.3, 0.17, 0.17), (1.4, 0.1, 0.1, 0.05), (2.7, 0.08, 0.08, 0.12)], 0x51443A, "leafy", 7)
    for i in range(12):
        b.leaf(0, 0.12, 2.68, 1.75, 0.27, 1.25 if i % 2 else 0.75, 1.5, 0x6C8A4E if i % 2 else 0x5B7A47, i * 30 + b.rnd.random() * 8, 4)
    for i in range(3):
        b.leaf(0, 0.12, 2.68, 0.55, 0.05, 1.1, 0.2, 0x8AA05C, i * 120 + 40, 3)


@N((1.6, 1.6, 1.75), (60, 365), "Talahib")
def talahib(a):
    b = a.body
    for i in range(18):
        t = i * 2.4
        o = 0.03 * i ** 0.5 * 2
        b.leaf(math.cos(t) * o, math.sin(t) * o, -0.05, 0.6 + 0.35 * b.rnd.random(), 0.03, 2.2 + 0.4 * b.rnd.random(), 1.4, (0x9AA35E, 0x87934F, 0xA9A568)[i % 3], i * 137.5, 3)
    for i in range(3):
        t = i * 2.1
        b.bar((0, 0, 0), (0.25 * math.cos(t), 0.25 * math.sin(t), 1.45), 0.008, 0xA59B66, "leafy", 3)
        b.loft([(1.32, 0.012, 0.012, 0.23 * math.sin(t), 0.23 * math.cos(t)), (1.46, 0.02, 0.02, 0.26 * math.sin(t), 0.26 * math.cos(t)), (1.72, 0.008, 0.008, 0.3 * math.sin(t), 0.3 * math.cos(t))], 0xBFB48C, "leafy", 5)


@N((0.4, 0.4, 0.27), (5, 60), "Damo")
def damo(a):
    b = a.body
    for i in range(8):
        t = i * 2.4
        c, s = math.cos(t), math.sin(t)
        h = 0.15 + 0.12 * b.rnd.random()
        b.add([(c * 0.05 - s * 0.017, s * 0.05 + c * 0.017, -0.02), (c * 0.05 + s * 0.017, s * 0.05 - c * 0.017, -0.02), (c * 0.19, s * 0.19, h)], [(0, 1, 2)], 0x86995A if i % 2 else 0x9AA060, "leafy")


@N((0.55, 0.55, 0.62), (10, 80), "Palay")
def palay(a):
    b = a.body
    for i in range(10):
        t = i * 2.4
        c, s = math.cos(t), math.sin(t)
        o = 0.07
        h = 0.48 + 0.12 * b.rnd.random()
        b.add([(c * o - s * 0.014, s * o + c * 0.014, -0.05), (c * o + s * 0.014, s * o - c * 0.014, -0.05), (c * 0.17, s * 0.17, h * 0.8), (c * 0.27, s * 0.27, h * 0.92)], [(0, 1, 2), (1, 3, 2)], (0xA9B455, 0x93A64C, 0xC2B45E)[i % 3], "leafy")


@N((1.5, 1.5, 0.6), (60, 400), "Halaman")
def halaman(a):
    b = a.body
    for i in range(16):
        b.leaf(0, 0, 0.02, 0.7 + 0.2 * b.rnd.random(), 0.12, 1.2 if i % 2 else 0.7, 0.9, (0x5F7F48, 0x6E8C4C, 0x4F7044)[i % 3], i * 137.5, 3)


def rock(a, rx, ry, rz, seed):
    b = a.body
    rings, n = [], 8
    for i in range(6):
        t = math.pi * (0.1 + 0.8 * i / 5)
        rings.append([(rx * (1 + 0.2 * math.sin(k * 2.7 + i * 1.9 + seed)) * math.sin(t) * math.cos(2 * math.pi * k / n), ry * (1 + 0.2 * math.cos(k * 3.1 + i * 1.3 + seed)) * math.sin(t) * math.sin(2 * math.pi * k / n), rz * (0.72 - math.cos(t) * (1 + 0.1 * math.sin(k * 2 + seed)))) for k in range(n)])
    v = [p for r in rings for p in r]
    for i in range(5):
        b.add(v, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)] + ([tuple(range(n))[::-1]] if i == 0 else [tuple(range(5 * n, 6 * n))] if i == 4 else []), 0x7D7A72 if i < 3 else 0x86847A, "leafy")


@N((2.3, 1.65, 1.55), (60, 300), "Bato")
def bato_a(a):
    rock(a, 1.0, 0.85, 0.75, 1)


@N((1.7, 1.9, 2.09), (60, 300), "Bato, matangkad")
def bato_b(a):
    rock(a, 0.75, 0.85, 1.0, 4)
