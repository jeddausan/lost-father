"""People. Separate limbs, hinged at the joints, posed and animated by the game.
Nested parts: arm > fore, leg > shin."""
import math

from lib import palette as P
from lib.builder import asset

SKIN = 0xA9744F
SKIN_DARK = 0x8E5D3F


def lighter(color, k):
    return sum(min(255, int(((color >> n) & 255) * k)) << n for n in (16, 8, 0))


def face(hd, hs, r, skin, hair, brow):
    """Everything sits just proud of the head, whose front is at -r."""
    dark = lighter(skin, 0.8)
    for s in (-1, 1):
        x = s * r * 0.4
        hd.ball(x, -r * 0.93, hs * 1.06, hs * 0.115, hs * 0.05, hs * 0.078, 0xE9E3D8, n=10, rows=5)
        hd.ball(x * 0.98, -r * 0.965, hs * 1.055, hs * 0.062, hs * 0.03, hs * 0.07, 0x2A1C14, n=9, rows=4)
        hd.ball(x * 0.98 + hs * 0.02, -r * 0.965 - hs * 0.028, hs * 1.085, hs * 0.014, hs * 0.01, hs * 0.014, 0xFFFFFF, "gloss", n=5, rows=2)
        # Lids take the stare out of the eyes
        hd.ball(x, -r * 0.925, hs * 1.135, hs * 0.135, hs * 0.065, hs * 0.045, dark, n=9, rows=4)
        hd.ball(x, -r * 0.92, hs * 0.975, hs * 0.115, hs * 0.05, hs * 0.028, skin, n=8, rows=3)
        hd.box(x * 1.02, -r * 0.935, hs * 1.25, hs * 0.27, hs * 0.05, hs * 0.045, brow, bevel=hs * 0.02, ry=s * -4)
        hd.ball(s * r * 0.99, r * 0.06, hs * 0.98, hs * 0.06, hs * 0.13, hs * 0.18, skin, n=8, rows=4)
        hd.ball(s * hs * 0.075, -r * 1.0, hs * 0.79, hs * 0.05, hs * 0.05, hs * 0.04, skin, n=7, rows=3)
    hd.loft([(hs * 0.76, hs * 0.075, hs * 0.09, -r * 1.02), (hs * 0.84, hs * 0.07, hs * 0.11, -r * 1.0), (hs * 1.08, hs * 0.035, hs * 0.05, -r * 0.97)], skin, n=8)
    hd.ball(0, -r * 0.875, hs * 0.545, hs * 0.17, hs * 0.045, hs * 0.024, 0x8A4E40, n=9, rows=3)
    hd.ball(0, -r * 0.875, hs * 0.51, hs * 0.14, hs * 0.05, hs * 0.028, 0x9B5B4B, n=9, rows=3)


def hand(a, side, s, h, skin, wrist, reach):
    """Hangs from the wrist, palm toward the body. Fingers fold at the knuckles and again halfway, so the
    game can close them round things. Proportions are repeated in src/npc/Person.ts."""
    size, broad, thick = h * 0.105, h * 0.046, h * 0.017
    palm = size * 0.5
    inward = -s
    b = a.part(f"hand_{side}", 0, 0, -reach * 0.9, parent=f"fore_{side}")
    b.loft([(-palm, thick * 0.46, broad * 0.5), (-palm * 0.6, thick * 0.58, broad * 0.52), (-palm * 0.2, thick * 0.62, broad * 0.42), (wrist * 0.4, wrist * 0.92, wrist * 0.95)], skin, n=12)
    fingers = a.part(f"fingers_{side}", 0, 0, -palm, parent=f"hand_{side}")
    tips = a.part(f"tips_{side}", 0, 0, -size * 0.27, parent=f"fingers_{side}")
    w = broad / 4
    for i, k in enumerate((0.94, 1.0, 0.95, 0.8)):
        y = (i - 1.5) * w
        fingers.loft([(-size * 0.275, thick * 0.35, w * 0.45, y), (thick * 0.3, thick * 0.4, w * 0.47, y)], skin, n=7)
        tips.loft([(-size * 0.25 * k, thick * 0.2, w * 0.28, y), (-size * 0.2 * k, thick * 0.31, w * 0.42, y), (thick * 0.25, thick * 0.35, w * 0.45, y)], skin, n=7)
    thumb = a.part(f"thumb_{side}", inward * thick * 0.35, -broad * 0.38, -palm * 0.3, parent=f"hand_{side}")
    thumb.loft([(-size * 0.36, thick * 0.24, thick * 0.24), (-size * 0.3, thick * 0.36, thick * 0.36), (-size * 0.12, thick * 0.4, thick * 0.42), (thick * 0.4, thick * 0.34, thick * 0.4)], skin, n=8)


def foot(b, h, low, lw, skin, shoes, bare):
    """Toes forward (-y). In slippers, or in shoes."""
    long, wide = h * 0.142, h * 0.026
    back = h * 0.034
    upper = skin if bare else shoes
    with b.at(0, back, low + 0.014, rx=90):
        b.loft([(0, wide * 0.62, h * 0.012, h * 0.013), (long * 0.12, wide * 0.8, h * 0.017, h * 0.017), (long * 0.42, wide * 0.84, h * 0.015, h * 0.015), (long * 0.74, wide * 1.08, h * 0.0095, h * 0.0095), (long * (0.86 if bare else 0.97), wide * (1.0 if bare else 0.6), h * 0.007, h * 0.007)], upper, n=12)
    if bare:
        for i in range(5):
            x = (i - 2) * wide * 0.43
            b.ball(x, back - long * (0.9 - 0.016 * (i - 2) ** 2), low + 0.014 + h * 0.0055, wide * 0.23, h * 0.011, h * 0.0062, skin, n=7, rows=3)
        for s in (-1, 1):
            b.tube([(0, back - long * 0.8, low + 0.014 + h * 0.014), (s * wide * 0.6, back - long * 0.6, low + 0.016 + h * 0.0245), (s * wide * 0.98, back - long * 0.36, low + 0.014)], h * 0.0032, lighter(shoes, 0.75), n=6)
    with b.at(0, back + h * 0.006, low, rx=90):
        # A flat sole, rounded at both ends
        b.loft([(0, wide * 0.7, 0.007, 0.007), (long * 0.1, wide * 1.0, 0.007, 0.007), (long * 0.45, wide * 0.98, 0.007, 0.007), (long * 0.78, wide * 1.24, 0.007, 0.007), (long * 1.0, wide * 0.95, 0.007, 0.007), (long * 1.06, wide * 0.5, 0.007, 0.007)], shoes if bare else lighter(shoes, 0.6), n=8)


def person(a, h, shirt, legs, *, skin=SKIN, hair=P.BLACK, style="short", build=1.0, head=None, sleeve=0.5,
           bare_shins=False, skirt=None, shoes=P.WOOD_DARK, extras=()):
    a.shade_round()
    b = a.body
    hs = head or h * 0.08             # half height of the head
    hip, shoulder = h * 0.475, h * 0.952 - hs * 2
    sw = h * 0.118 * build            # half shoulder width
    d = h * 0.066 * build
    # Pelvis and torso
    b.loft([(hip - 0.05 * h, sw * 0.76, d * 0.95), (hip - 0.02 * h, sw * 0.83, d * 1.04), (hip + 0.05 * h, sw * 0.8, d)], legs, n=18)
    waist = 0.9 + build * 0.1
    b.loft([
        (hip + 0.004 * h, sw * 0.9, d * 1.12), (hip + 0.03 * h, sw * 0.87, d * 1.08),
        (hip + 0.13 * h, sw * 0.82 * waist, d * (0.7 + build * 0.38)),
        (shoulder - 0.11 * h, sw * 0.93, d * 1.1, -d * 0.05), (shoulder - 0.05 * h, sw * 1.0, d * 1.05),
        (shoulder - 0.012 * h, sw * 0.99, d * 0.9), (shoulder + 0.012 * h, sw * 0.8, d * 0.74), (shoulder + 0.032 * h, sw * 0.4, d * 0.6),
    ], shirt, n=18)
    # Neckline and neck
    b.loft([(shoulder + 0.022 * h, sw * 0.42, d * 0.63), (shoulder + 0.036 * h, sw * 0.36, d * 0.56)], lighter(shirt, 0.82), n=16)
    b.loft([(shoulder, h * 0.031, h * 0.031), (shoulder + 0.03 * h, h * 0.0285, h * 0.029), (shoulder + 0.075 * h, h * 0.03, h * 0.032)], skin, n=12)
    if skirt:
        folds = [(h * 0.2, 1.14, 1.52), (h * 0.3, 1.05, 1.42), (hip - 0.03 * h, 0.95, 1.22), (hip + 0.03 * h, 0.88, 1.1)]
        b.loft([(z, sw * x, d * y) for z, x, y in folds], skirt, n=20)
        b.loft([(h * 0.2 - 0.002, sw * 1.15, d * 1.53), (h * 0.21, sw * 1.145, d * 1.525)], lighter(skirt, 0.8), n=20)

    hd = a.part("head", 0, 0, shoulder + 0.045 * h)
    r = hs * 0.76
    hd.loft([(hs * z, r * x, r * y, r * o) for z, x, y, o in (
        (0.03, 0.2, 0.24, -0.5), (0.1, 0.42, 0.42, -0.38), (0.26, 0.68, 0.68, -0.2), (0.48, 0.86, 0.86, -0.05), (0.78, 0.96, 0.97, 0),
        (1.08, 1.0, 1.02, 0.02), (1.4, 0.96, 0.99, 0.04), (1.68, 0.76, 0.8, 0.05), (1.86, 0.46, 0.5, 0.05), (1.94, 0.15, 0.17, 0.05))], skin, n=18)
    face(hd, hs, r, skin, hair, hair if style != "cap" else P.BLACK)
    # Hair
    top = hs * 1.06
    if style != "bald":
        hd.ball(0, hs * 0.1, top + hs * 0.16, r * 1.1, r * 1.06, hs * 0.88, hair, n=16, rows=8)
    if style == "short":
        for i in range(7):
            x = (i - 3) * r * 0.27
            hd.box(x, -r * (0.86 - 0.055 * abs(i - 3)), hs * (1.44 + 0.03 * (i % 2)), r * 0.31, r * 0.2, hs * 0.3, hair, bevel=r * 0.07, rx=-22, ry=(i - 3) * 7 + (i % 2) * 6)
        for i in range(6):
            t = i * 1.05 + 0.3
            hd.box(math.cos(t) * r * 0.45, math.sin(t) * r * 0.45, hs * 1.78, r * 0.36, r * 0.3, hs * 0.16, hair, bevel=r * 0.08, rx=math.sin(t) * -24, ry=math.cos(t) * 24, rz=i * 40)
    if style in ("bun", "long"):
        for s in (-1, 1):
            hd.loft([(hs * 1.22, r * 0.12, r * 0.2, -r * 0.84, s * r * 0.8), (hs * 1.5, r * 0.36, r * 0.14, -r * 0.86, s * r * 0.45), (hs * 1.72, r * 0.3, r * 0.12, -r * 0.62, s * r * 0.14)], hair, n=8)
    if style == "bun":
        hd.ball(0, r * 1.15, hs * 1.15, hs * 0.36, hs * 0.32, hs * 0.34, hair, n=12, rows=6)
    if style == "long":
        hd.loft([(-hs * 0.6, r * 0.62, r * 0.2, r * 0.78), (-hs * 0.45, r * 0.8, r * 0.3, r * 0.76), (hs * 0.3, r * 0.98, r * 0.42, r * 0.66), (hs * 1.1, r * 1.06, r * 0.55, r * 0.5)], hair, n=14)
    if style == "cap":
        hd.ball(0, 0, hs * 1.5, r * 1.16, r * 1.14, hs * 0.52, P.BLUE, n=16, rows=6)
        with hd.at(0, -r * 0.85, hs * 1.4, rx=98):
            hd.loft([(0, r * 0.95, hs * 0.035), (r * 0.6, r * 0.86, hs * 0.03), (r * 0.98, r * 0.5, hs * 0.025)], P.BLUE, n=14)

    reach = h * 0.165
    # Facing -y, a person's right hand is on the -x side.
    for s, side in ((-1, "r"), (1, "l")):
        arm = a.part(f"arm_{side}", s * (sw + h * 0.004), 0, shoulder - 0.034 * h)
        w = h * 0.03 * (0.75 + build * 0.25)
        arm.loft([(-reach - w * 0.2, w * 0.66, w * 0.68), (-reach * 0.55, w * 0.84, w * 0.88), (-reach * 0.15, w * 0.96, w), (h * 0.01, w * 0.8, w * 0.8), (h * 0.02, w * 0.4, w * 0.4)], skin, n=12)
        if sleeve:
            end = -reach * sleeve * 1.6 if sleeve < 0.6 else -reach - w * 0.3
            arm.loft([(end, w * 1.34, w * 1.38), (end * 0.5, w * 1.28, w * 1.32), (0.0, w * 1.24, w * 1.24), (h * 0.016, w * 0.98, w * 1.0), (h * 0.026, w * 0.5, w * 0.55)], shirt, n=14)
            arm.loft([(end - 0.002, w * 1.36, w * 1.4), (end + 0.012, w * 1.355, w * 1.395)], lighter(shirt, 0.82), n=14)
        fore = a.part(f"fore_{side}", 0, 0, -reach, parent=f"arm_{side}")
        long_sleeve = sleeve > 0.9
        k = 1.35 if long_sleeve else 1
        fore.loft([(-reach * (0.84 if long_sleeve else 0.93), w * 0.5 * k, w * 0.54 * k), (-reach * 0.5, w * 0.66 * k, w * 0.7 * k), (-reach * 0.16, w * 0.78 * k, w * 0.8 * k), (w * 0.35, w * 0.6 * k, w * 0.62 * k)], shirt if long_sleeve else skin, n=12)
        hand(a, side, s, h, skin, w * 0.52, reach)

        thigh = hip - h * 0.255
        leg = a.part(f"leg_{side}", s * sw * 0.42, 0, hip - 0.02 * h)
        lw = h * 0.045 * (0.7 + build * 0.3)
        leg.loft([(-thigh - 0.02, lw * 0.86, lw * 0.92), (-thigh * 0.5, lw * 0.97, lw * 1.04), (0, lw * 1.05, lw * 1.15), (0.03 * h, lw * 0.8, lw * 0.95)], legs, n=14)
        if bare_shins:
            leg.loft([(-thigh - 0.024, lw * 0.89, lw * 0.95), (-thigh - 0.008, lw * 0.885, lw * 0.945)], lighter(legs, 0.8), n=14)
        shin = a.part(f"shin_{side}", 0, 0, -thigh, parent=f"leg_{side}")
        low = -(hip - 0.02 * h - thigh)
        shin.loft([(low + 0.02 * h, lw * 0.5, lw * 0.56), (low * 0.72, lw * 0.52, lw * 0.6), (low * 0.38, lw * 0.7, lw * 0.8, 0.007), (low * 0.1, lw * 0.68, lw * 0.76), (0.02, lw * 0.7, lw * 0.74)], skin if bare_shins else legs, n=12)
        foot(shin, h, low, lw, skin, shoes, bare_shins)
    for fn in extras:
        fn(a, hd, h, hs, sw, d, shoulder, hip)


def C(h, label, tris=(3000, 9000), w=0.32, d=0.19):
    return asset("characters", size=(w * h, d * h, h), tris=tris, label=label)


def towel(a, hd, h, hs, sw, d, shoulder, hip):
    b = a.body
    for z0, z1, y in ((shoulder + 0.02 * h, shoulder - 0.17 * h, -d * 1.12), (shoulder + 0.02 * h, shoulder - 0.12 * h, d * 1.12)):
        b.grid([[(sw * 0.35, y * 0.7, z0), (sw * 0.85, y * 0.7, z0)], [(sw * 0.36, y, z1), (sw * 0.86, y * 0.95, z1)]], P.CREAM)
        b.grid([[(sw * 0.355, y * 1.03, z1 + 0.05), (sw * 0.865, y * 0.99, z1 + 0.05)], [(sw * 0.36, y * 1.04, z1 + 0.02), (sw * 0.86, y * 0.99, z1 + 0.02)]], P.RED)
    b.grid([[(sw * 0.35, -d * 0.78, shoulder + 0.02 * h), (sw * 0.85, -d * 0.78, shoulder + 0.02 * h)], [(sw * 0.36, 0, shoulder + 0.045 * h), (sw * 0.86, 0, shoulder + 0.022 * h)], [(sw * 0.35, d * 0.78, shoulder + 0.02 * h), (sw * 0.85, d * 0.78, shoulder + 0.02 * h)]], P.CREAM)


def glasses(a, hd, h, hs, sw, d, shoulder, hip):
    r = hs * 0.76
    for s in (-1, 1):
        ring = [(s * r * 0.42 + hs * 0.2 * math.cos(t), -r * 1.08, hs * 1.06 + hs * 0.18 * math.sin(t)) for t in [math.pi * k / 4 for k in range(9)]]
        hd.tube(ring, 0.0035, P.IRON, "metal", 3)
        hd.bar((s * r * 0.72, -r * 1.05, hs * 1.1), (s * r * 1.02, 0, hs * 1.08), 0.0035, P.IRON, "metal", 3)
    hd.bar((-r * 0.18, -r * 1.09, hs * 1.09), (r * 0.18, -r * 1.09, hs * 1.09), 0.0035, P.IRON, "metal", 3)


def moustache(a, hd, h, hs, sw, d, shoulder, hip):
    hd.box(0, -hs * 0.76 * 0.98, hs * 0.6, hs * 0.5, hs * 0.1, hs * 0.1, P.BLACK, bevel=0.004)


def apron(a, hd, h, hs, sw, d, shoulder, hip):
    a.body.box(0, -d * 1.42, hip - 0.2 * h, sw * 1.3, 0.012, 0.36 * h, 0xD8B25A, taper=0.8)
    a.body.box(0, -d * 1.48, hip - 0.06 * h, sw * 0.7, 0.012, 0.09 * h, P.CREAM)


def collar(a, hd, h, hs, sw, d, shoulder, hip):
    for s in (-1, 1):
        a.body.box(s * 0.035, -d * 0.86, shoulder - 0.005 * h, 0.055, 0.02, 0.05, P.WHITE, rz=s * 20, ry=s * 24)
    a.body.box(sw * 0.45, -d * 1.1, shoulder - 0.1 * h, 0.06, 0.012, 0.04, P.BRASS, "metal")


def splint(a, hd, h, hs, sw, d, shoulder, hip):
    """Bamboo either side of the broken leg, tied with rope. Added to the shin itself."""
    shin = next(p[3] for p in a.parts if p[0] == "shin_r")
    for x in (-0.06, 0.06):
        shin.cyl(x, 0, -0.34, 0.013, 0.36, P.BAMBOO, n=6)
    for z in (-0.28, -0.17, -0.06):
        shin.cyl(0, 0, z, 0.072, 0.025, P.CREAM, n=9)


def number(a, hd, h, hs, sw, d, shoulder, hip):
    a.body.box(0, -d * 1.12, shoulder - 0.19 * h, 0.08, 0.02, 0.1, P.WHITE)
    a.body.box(0, -d * 1.18, shoulder - 0.175 * h, 0.022, 0.02, 0.07, P.RED)


@C(1.42, "Isko, 11", w=0.285)
def isko(a):
    person(a, 1.42, 0x6D95AE, 0x54604F, head=0.134, build=0.86, sleeve=0, bare_shins=True, shoes=P.BLUE)


@C(1.68, "Tatay (Ramon), 41")
def tatay(a):
    person(a, 1.68, 0x7E8C94, 0x4A5160, skin=SKIN_DARK, build=0.98, extras=(towel, glasses, moustache))


@C(1.68, "Tatay na may balian ang binti")
def tatay_pilay(a):
    person(a, 1.68, 0x7E8C94, 0x4A5160, skin=SKIN_DARK, build=0.98, bare_shins=True, extras=(glasses, moustache, splint))


@C(1.52, "Aling Nena, 58", w=0.4, d=0.255)
def nena(a):
    person(a, 1.52, 0xB4574B, 0x6B5A66, style="bun", hair=0x3A3230, build=1.3, skirt=0x5C6E88, extras=(apron,))


@C(1.62, "Mang Berto, 63", w=0.38, d=0.205)
def berto(a):
    person(a, 1.62, 0xC9B98F, 0x57606B, skin=SKIN_DARK, style="cap", hair=0x8D8A85, build=1.22, extras=(moustache, towel))


@C(1.46, "Lola Sela, 79")
def sela(a):
    person(a, 1.46, 0xC7B4C4, 0x8A7B8C, style="bun", hair=0xCFCBC4, build=0.95, sleeve=0.95, skirt=0x7D6C86)


@C(1.46, "Lola Sela na may salamin")
def sela_salamin(a):
    person(a, 1.46, 0xC7B4C4, 0x8A7B8C, style="bun", hair=0xCFCBC4, build=0.95, sleeve=0.95, skirt=0x7D6C86, extras=(glasses,))


@C(1.66, "Kapitan Dolor, 50", w=0.38)
def kapitan(a):
    person(a, 1.66, 0xD6D2C4, 0x3E4552, build=1.12, style="long", hair=0x2E2826, extras=(collar,))


@C(1.36, "Junjun, 10")
def junjun(a):
    person(a, 1.36, P.RED, 0x39424F, head=0.13, build=0.92, sleeve=0.45, bare_shins=True, shoes=P.YELLOW, extras=(number,))


def salakot(a, hd, h, hs, sw, d, shoulder, hip):
    hd.loft([(hs * 1.36, hs * 2.3, hs * 2.3), (hs * 1.8, hs * 1.1, hs * 1.1), (hs * 2.12, hs * 0.12, hs * 0.12)], 0xB9A06A, n=12)


@C(1.56, "Ate Baby, 34", w=0.33, d=0.2)
def baby(a):
    person(a, 1.56, P.YELLOW, 0x5E6B7A, style="long", hair=0x2B2320, build=1.0, bare_shins=True, skirt=0x7A4F5C)


@C(1.64, "Mang Kanor, 60", w=0.355, d=0.355)
def kanor(a):
    person(a, 1.64, 0x6F7F86, 0x5A5347, skin=SKIN_DARK, style="short", hair=0x8D8A85, build=0.95, sleeve=0.95, bare_shins=True, extras=(salakot,))
