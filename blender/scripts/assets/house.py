"""Isko's house. Front faces -y. Added to over the years: block below, sawali above, GI roof."""
from lib import palette as P
from lib.builder import asset
from lib.building import door, gi_roof, jalousie, wall

F = 0.3          # floor above ground
H = 2.5          # wall height
W, D = 4.0, 3.0  # half width, half depth
SPLIT_X = 0.6    # bedrooms to the right of this
RIDGE = 3.95


@asset("house", size=(9.0, 8.7, 4.05), tris=(3000, 9000), base=False, label="Bahay nina Isko")
def bahay(a):
    b = a.body
    # Ground works. The slab reaches below ground so uneven soil never shows a gap.
    b.box(0, 0, -0.35, 8.24, 6.24, F + 0.31, P.CONCRETE)
    b.box(0, 0, F - 0.04, 8.0, 6.0, 0.04, P.FLOOR_RED, "gloss")
    a.col(0, 0, -0.35, 8.24, 6.24, F + 0.35)
    # Porch
    b.box(-1.9, -3.82, -0.35, 4.3, 1.44, F + 0.31, P.CONCRETE)
    b.box(-1.9, -3.8, F - 0.04, 4.24, 1.4, 0.04, P.FLOOR_RED, "gloss")
    a.col(-1.9, -3.82, -0.35, 4.3, 1.44, F + 0.35)
    b.box(-1.15, -4.72, -0.35, 1.3, 0.36, 0.35 + 0.15, P.CONCRETE, bevel=0.015)
    a.col(-1.15, -4.72, -0.35, 1.3, 0.36, 0.5)

    win = 0.9, 1.95
    # Outer walls
    wall(a, "x", -D, -W, W, F, H, [(-1.6, -0.7, 0, 2.05)], [(-3.5, -2.2, *win), (1.7, 2.9, *win)])
    wall(a, "x", D, -W, W, F, H, [(-0.6, 0.3, 0, 2.05)], [(-3.2, -1.9, 1.05, 1.95)])
    wall(a, "y", -W, -D, D, F, H, [], [(-2.1, -0.9, *win)])
    wall(a, "y", W, -D, D, F, H, [], [(-2.2, -1.0, *win), (1.4, 2.6, *win)])
    # Rooms: sala in front, kusina behind, two bedrooms on the right
    wall(a, "y", SPLIT_X, -D, D, F, H, [(-1.5, -0.6, 0, 2.05), (1.2, 2.1, 0, 2.05)])
    wall(a, "x", 0.3, -W, SPLIT_X, F, H, [(-2.9, -0.6, 0, 2.15)])
    wall(a, "x", 0.0, SPLIT_X, W, F, H)

    # Opening between sala and kusina
    for x in (-2.9, -0.6):
        b.box(x, 0.3, F, 0.08, 0.18, 2.15, P.WOOD_DARK)
    b.box(-1.75, 0.3, F + 2.13, 2.38, 0.18, 0.08, P.WOOD_DARK)

    jalousie(a, -2.85, -D, F + 0.9, 1.3, 1.05, 0)
    jalousie(a, 2.3, -D, F + 0.9, 1.2, 1.05, 0)
    jalousie(a, -2.55, D, F + 1.05, 1.3, 0.9, 180)
    jalousie(a, -W, -1.5, F + 0.9, 1.2, 1.05, -90)
    jalousie(a, W, -1.6, F + 0.9, 1.2, 1.05, 90)
    jalousie(a, W, 2.0, F + 0.9, 1.2, 1.05, 90)

    door(a, "front", -1.6, -D, F, 0.9, 2.05, 0, P.PAINT_TRIM)
    door(a, "back", -0.6, D, F, 0.9, 2.05, 0, P.WOOD)
    door(a, "isko", SPLIT_X, -1.5, F, 0.9, 2.05, 90, P.WOOD_PALE)
    door(a, "tatay", SPLIT_X, 1.2, F, 0.9, 2.05, 90, P.WOOD_PALE)

    # Posts and plates
    top = F + H
    for x in (-W, SPLIT_X, W):
        for y in (-D, D):
            b.box(x, y, F, 0.17, 0.17, H, P.WOOD_DARK)
    for y in (-D, D):
        b.box(0, y, top - 0.05, 8.3, 0.12, 0.13, P.WOOD_DARK)
    for x in (-W, SPLIT_X, W):
        b.box(x, 0, top - 0.05, 0.12, 6.0, 0.13, P.WOOD_DARK)
    # Trusses and purlins, visible from inside
    slope = (RIDGE - (top + 0.05)) / D
    for x in (-2.6, -1.0, 2.3):
        b.box(x, 0, top - 0.03, 0.07, 6.0, 0.12, P.WOOD)
        b.box(x, 0, top + 0.05, 0.07, 0.07, RIDGE - top - 0.14, P.WOOD)
        for side in (-1, 1):
            b.bar((x, side * 3.45, RIDGE - slope * 3.45 - 0.08), (x, 0, RIDGE - 0.08), 0.045, P.WOOD, n=4)
    for y in (0, 1.1, 2.2, 3.2):
        for side in (-1, 1) if y else (1,):
            b.box(0, side * y, RIDGE - slope * y - 0.095, 8.7, 0.05, 0.05, P.WOOD_DARK)
    # Gables: sawali with a slatted vent at the peak
    for x in (-W, W):
        with b.at(x, 0, 0, rz=90):
            b.prism([(-D, top), (D, top), (0.75, RIDGE - slope * 0.75 - 0.03), (-0.75, RIDGE - slope * 0.75 - 0.03)], -0.03, 0.03, P.BAMBOO, "sawali")
            for i in range(4):
                z = RIDGE - slope * 0.75 - 0.03 + i * 0.075
                half = max(0.06, (RIDGE - z) / slope - 0.06)
                b.box(0, 0, z, half * 2, 0.05, 0.035, P.WOOD, rx=25)

    eave = 3.5
    for side in (-1, 1):
        gi_roof(b, -4.5, 4.5, (side * eave, RIDGE - slope * eave), (0, RIDGE + 0.01))
        b.box(0, side * (eave - 0.03), RIDGE - slope * eave - 0.13, 8.9, 0.03, 0.14, P.PAINT_TRIM)
    for i in range(10):
        b.box(-4.05 + i * 0.9, 0, RIDGE + 0.01, 0.93, 0.3, 0.05, P.GI if i % 4 else P.RUST, "gi", taper=0.35)

    # Porch roof, posts, low wall
    gi_roof(b, -4.25, 0.45, (-4.95, 2.22), (-3.1, 2.62))
    for x in (-3.92, -2.0, 0.12):
        b.box(x, -4.38, F, 0.11, 0.11, 1.95, P.WOOD_DARK, bevel=0.012)
        a.col(x, -4.38, F, 0.11, 0.11, 2.0)
    b.box(-1.9, -4.38, F + 1.9, 4.3, 0.09, 0.1, P.WOOD_DARK)
    for x, w in ((-2.96, 1.86), (-0.17, 0.52)):
        b.box(x, -4.38, F, w, 0.13, 0.5, P.PAINT)
        b.box(x, -4.38, F + 0.5, w + 0.02, 0.2, 0.05, P.FLOOR_RED, "gloss", bevel=0.01)
        a.col(x, -4.38, F, w, 0.2, 0.55)
    b.box(-3.95, -3.72, F, 0.13, 1.3, 0.5, P.PAINT)
    b.box(-3.95, -3.72, F + 0.5, 0.2, 1.32, 0.05, P.FLOOR_RED, "gloss", bevel=0.01)
    a.col(-3.95, -3.72, F, 0.2, 1.32, 0.55)
    b.box(0.15, -3.72, F, 0.13, 1.3, 0.5, P.PAINT)
    b.box(0.15, -3.72, F + 0.5, 0.2, 1.32, 0.05, P.FLOOR_RED, "gloss", bevel=0.01)
    a.col(0.15, -3.72, F, 0.2, 1.32, 0.55)
    # Back step
    b.box(-0.15, 3.32, -0.35, 1.2, 0.4, 0.5, P.CONCRETE, bevel=0.015)
    a.col(-0.15, 3.32, -0.35, 1.2, 0.4, 0.5)

    for name, x, y in (("sala", -1.9, -1.3), ("kusina", -1.6, 1.5), ("isko", 2.3, -1.5), ("tatay", 2.3, 1.5)):
        a.socket(f"light_{name}", x, y, F + 2.42)
