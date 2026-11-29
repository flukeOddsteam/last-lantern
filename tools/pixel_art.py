"""Pixel masters for the character, environment and effects atlases."""
from math import atan2, cos, pi, sin
from functools import cache
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "docs/art"
PUBLIC = ROOT / "public/art"
BODIES = ("A", "B", "Stonekin")
DIRECTIONS = ("down", "up", "right", "left")


@cache
def palette(name):
    return (ROOT / "assets/palettes" / f"{name}.hex").read_text().splitlines()


def canvas(size=128):
    return Image.new("RGBA", (size, size))


def painter(image, colors, x=0, y=0, flip=1):
    draw = ImageDraw.Draw(image)

    def poly(color, points):
        draw.polygon([(x + a * flip, y + b) for a, b in zip(points[::2], points[1::2])], fill=colors[color])

    def line(color, points, width=1):
        draw.line([(x + a * flip, y + b) for a, b in zip(points[::2], points[1::2])], fill=colors[color], width=width)

    def box(color, x1, y1, x2, y2):
        draw.rectangle((min(x+x1*flip, x+x2*flip), y+y1, max(x+x1*flip, x+x2*flip), y+y2), fill=colors[color])

    return poly, line, box


def limb(image, colors, start, end, width, ramp):
    poly, line, _ = painter(image, colors)
    x, y = start
    a, b = end
    poly(ramp[0], (x-width, y, x+width, y, a+width-1, b-1, a+width-1, b+3, a-width+1, b+3, a-width+1, b-1))
    line(ramp[1], (x, y+1, a, b+1), max(1, width))
    line(ramp[2], (x-1, y+1, a-1, b))


def character(body, direction, key, name, frame):
    c = palette("characters")
    lean, drop, stride, rx, ry, lx, ly = key
    side = direction in ("right", "left")
    back = direction == "up"
    flip = -1 if direction == "left" else 1
    breadth = {"A": 0, "B": -2, "Stonekin": 3}[body]
    skin = (0, 2, 3, 4, 5) if body != "Stonekin" else (7, 24, 25, 26, 27)
    head_x = 64 + lean * flip
    head_y = 48 + drop
    hip_y = 91 + drop//2
    standing_y = 112 + min(0, drop+3)
    if drop > 20:
        hip_y = 103
    feet = [
        (64 + flip*(-6 + stride//(1 if side else 3)), standing_y - max(0, -stride)//4),
        (64 + flip*(6 - stride//(1 if side else 3)), standing_y - max(0, stride)//4),
    ]
    if drop >= 9:
        feet[0] = (feet[0][0]-2*flip, feet[0][1])
        feet[1] = (feet[1][0]+4*flip, feet[1][1])

    def hand(x, y, sign):
        if side:
            x = int(x * .75) + (5 if sign > 0 else -1)
        elif back:
            x = -x
        return (head_x + x * flip, min(109, head_y + 20 + y))

    hands = [hand(rx, ry, -1), hand(lx, ly, 1)]
    anchors = {
        "head": [head_x, head_y+14], "neck": [head_x, head_y+26],
        "chest": [head_x, hip_y-11], "hip": [head_x, hip_y],
        "hand_R": hands[0], "hand_L": hands[1], "foot_R": feet[0], "foot_L": feet[1],
        "back": [head_x, head_y+30], "tail_root": [head_x, hip_y-3],
        "weapon_grip": hands[0],
    }
    layers = {}

    def layer(name, x=head_x, y=head_y, sign=flip):
        image = layers[name] = canvas()
        return painter(image, c, x, y, sign)

    p, l, b = layer("body", head_x, hip_y)
    w = 8 + breadth
    p(skin[0], (-w-2,-13, -6,-17, 7,-17, w+2,-13, w,0, 4,4, -5,4, -w,0))
    p(skin[2], (-w,-12, -5,-15, 6,-15, w,-12, w-2,-1, 0,2, -w+2,-1))
    p(skin[3], (-w+1,-11, -4,-14, 5,-14, 3,-3, -w+3,-2))
    l(skin[1], (0,-2, 2,0, w-2,-1))
    layer("legs")
    p, l, b = layer("shoes", 0, 0, 1)
    for j, (fx, fy) in enumerate(feet):
        limb(layers["body"], c, (head_x + (-5 if j == 0 else 5), hip_y), (fx, fy-3), 4+breadth//2, skin[:3])
        limb(layers["legs"], c, (head_x + (-5 if j == 0 else 5), hip_y), (fx, fy-5), 5+breadth//2, (12, 16, 17))
        tip = 2 if side else 0
        p(7, (fx-4,fy-6, fx+3,fy-6, fx+4+tip,fy-2, fx+4+tip,fy, fx-4,fy))
        b(8, fx-3,fy-5,fx+3,fy-1)
        l(10, (fx-3,fy-4,fx,fy-4))

    p, l, b = layer("torso", head_x, hip_y)
    p(12, (-w-3,-15, -5,-19, 7,-19, w+3,-15, w+1,-1, 8,5, -7,5, -w-1,-1))
    p(16, (-w-1,-14, 0,-15, w+1,-14, w,-1, 7,4, -6,4, -w,-1))
    p(7, (-w,-15, -4,-18, 7,-18, w+1,-13, w-2,-5, 2,-2, -w+1,-5))
    p(9, (-w+1,-14, -3,-17, 6,-17, w,-13, w-3,-7, 1,-4, -w+2,-7))
    p(10, (-w+2,-14, -3,-16, 6,-16, 3,-12, -w+2,-10))
    l(8, (-w+3,-8, 1,-6, w-3,-9))
    l(17, (-w,-1, w,0), 2)
    b(19, -2,-2,1,0)
    if not back:
        p(18, (0,-14, 3,-11, 0,-8, -3,-11))
        b(6, 0,-12,1,-11)

    for j, target in enumerate(hands):
        suffix = "r" if j == 0 else "l"
        shoulder = (head_x + flip*((-w if j == 0 else w) if not side else (-5 if j == 0 else 5)), hip_y-12)
        layer("arm_"+suffix)
        limb(layers["arm_"+suffix], c, shoulder, target, 4+breadth//2, skin[:3])
        layer("glove_"+suffix)
        limb(layers["glove_"+suffix], c, shoulder, target, 5+breadth//2, (7, 8, 10))
        a, by = shoulder
        p, l, b = painter(layers["glove_"+suffix], c, a, by)
        p(7, (-6,2, -6,-4, -2,-7, 4,-6, 7,-2, 5,5, -2,6))
        p(9, (-5,1, -5,-3, -2,-6, 3,-5, 5,-2, 3,3, -2,4))
        l(11, (-5,-3,-2,-5,2,-5))
        if j == 1:
            b(16, -3,-3,3,3)
            b(18, -2,-2,2,2)
            b(6, -1,-1,1,1)
            l(19, (-3,-4,0,-6,3,-4))

    p, l, b = layer("head")
    h = 12 + (breadth//2)
    nose = h+3 if side else h
    p(skin[0], (-h+4,1, h-5,1, h,5, h,12, nose,16, h,19, h-2,24, 4,28, -5,28, -h+1,23, -h-2,17, -h,6))
    p(skin[2], (-h+4,2, h-5,2, h-1,6, h-1,13, nose-1,16, h-1,19, h-3,23, 4,27, -5,27, -h+2,22, -h-1,17, -h+1,7))
    p(skin[3], (-h+4,3, h-5,3, h-2,8, h-3,13, h-1,17, h-3,21, 3,24, -5,24, -h+2,19, -h+2,8))
    p(skin[4], (-h+5,4, 4,4, 8,7, 6,11, -6,13, -h+3,11, -h+2,8))
    if body == "Stonekin":
        l(24, (-9,6,-5,10,-7,14,-4,16))
        l(26, (7,7,10,10,8,13))
        b(23, -8,10,-7,10)
    if not back:
        for ex in ([7] if side else [-6, 5]):
            l(1, (ex-2,13, ex+2,13))
            b(6, ex-1,14,ex+2,16)
            b(0, ex,14,ex+1,16)
        l(skin[1], (7 if side else -2,21, 11 if side else 3,21))
        b(skin[4], 8 if side else 0,17,10 if side else 2,17)
    else:
        l(skin[1], (-7,22,-3,24,6,24,10,21))

    sway = (0, 1, 2, 0, -1, -2)[frame % 6]
    p, l, b = layer("hair_back")
    p(0, (-11,4,-8,-1,7,-2,12,2,14,13,12+sway,26,7,30,6,22,-7,22,-11+sway,27,-15,18))
    p(21, (-11,5,-6,0,7,0,11,4,12,13,10+sway,25,8,27,8,19,-7,19,-11+sway,23,-13,16))
    if back:
        p(22, (-11,5,-5,1,7,1,11,7,6,16,2,23,-7,21,-11,16))
        l(23, (-10,6,-6,3,1,3,-3,8,-7,11))
    p, l, b = layer("hair_front")
    p(0, (-13,9,-12,4,-8,0,4,-3,10,-1,14,5,14,11,8,8,4,14,0,9,-6,17,-6,11,-12,16))
    p(21, (-12,9,-11,4,-7,1,4,-2,10,0,13,5,13,9,8,6,4,11,1,7,-6,14,-5,8,-11,13))
    p(22, (-11,7,-7,2,5,-1,9,1,3,2,-4,8,-5,5,-10,10))
    l(23, (-9,5,-6,3,0,1,5,1))

    p, l, b = layer("helmet")
    p(7, (-11,3,-8,-2,8,-2,12,3,12,9,9,11,7,7,-9,8,-11,11))
    p(9, (-10,3,-7,-1,7,-1,11,3,11,7,8,6,-9,7,-10,9))
    l(11, (-8,2,-5,0,5,0))
    b(19, -2,1,1,4)
    b(6, -1,1,0,2)

    for name_suffix, split in (("cape_back", False), ("cape_split", True)):
        p, l, b = layer(name_suffix, head_x, hip_y)
        for sign in (-1, 1):
            end = sign * (11 + breadth) + sway
            inner = sign * 4 if split else -sign * 2
            p(12, (sign*2,-16,sign*(w+1),-13,end+sign*5,10,end+sign*3,16,inner,18,inner,-3))
            p(14, (sign*3,-14,sign*w,-12,end+sign*3,10,end+sign*2,15,inner,16,inner,-3))
            l(15, (sign*w,-11,end+sign*2,9,end+sign,13,inner,15))
    p, l, b = layer("cape_front", head_x, hip_y)
    p(12, (-w-1,-16,-6,-18,8,-18,w+1,-15,6,-11,2,-14,-4,-13))
    p(15, (-w,-15,-6,-17,7,-17,w,-15,6,-13,2,-15,-4,-14))

    p, l, b = layer("horns")
    for sign in (-1, 1):
        p(0, (sign*7,5,sign*7,0,sign*10,-10,sign*13,-7,sign*16,-2,sign*15,4,sign*11,7))
        p(17, (sign*8,4,sign*8,0,sign*10,-8,sign*12,-6,sign*15,-2,sign*14,3,sign*11,5))
        l(19, (sign*10,-7,sign*10,-3,sign*12,1))
        l(18, (sign*9,2,sign*13,3))
    p, l, b = layer("tail", head_x, hip_y)
    p(0, (1,-5,7,-7,18,-1,26,6+sway,34,4+sway,40,-4+sway,40,5+sway,35,11+sway,27,14+sway,18,12,7,4,1,3))
    p(2, (3,-4,7,-5,18,0,26,8+sway,34,6+sway,39,1+sway,37,7+sway,31,12+sway,23,12+sway,16,8,6,2,3,2))
    l(3, (7,-3,16,2,24,8+sway,30,9+sway,35,7+sway))
    for x, y in [(11,0), (17,4), (23,8+sway), (29,10+sway)]:
        l(1, (x-1,y+2,x+1,y-1))

    for sign, wing in [(-1, "wing_far"), (1, "wing_near")]:
        p, l, b = layer(wing, head_x, head_y+28, sign*flip)
        tip = 30 + (2 if side and sign > 0 else 0)
        p(0, (2,4,7,-8,16,-15,tip,-18+sway,tip-4,-9+sway,tip-5,2,tip-10,-2,18,10,15,6,8,13))
        p(2, (4,4,8,-7,17,-14,tip-2,-16+sway,tip-6,-9+sway,tip-6,0,tip-11,-4,18,8,15,4,8,11))
        p(3, (5,3,9,-6,16,-12,tip-4,-15+sway,tip-11,-5,17,-1,10,8))
        l(1, (8,9,13,0,tip-4,-14+sway))
        l(1, (13,0,18,7,19,-7,tip-6,-1))
        l(4, (9,-6,16,-12,tip-3,-15+sway))
        b(18, tip-2,-17+sway,tip-1,-16+sway)

    shield_x, shield_y = hands[1]
    p, l, b = layer("shield", shield_x, shield_y)
    narrow = 4 if direction == "left" else 0
    s = 11-narrow
    p(7, (-s,-14,-6,-19,6,-19,s,-14,s,9,6,16,0,19,-7,15,-s,9))
    p(16, (-s+1,-13,-5,-18,5,-18,s-1,-13,s-1,9,5,15,0,18,-6,14,-s+1,9))
    p(18, (-s+2,-13,-5,-17,5,-17,s-2,-13,s-2,8,4,14,0,16,-5,13,-s+2,8))
    p(8, (-s+4,-11,-4,-15,4,-15,s-4,-11,s-4,7,0,13,-s+4,7))
    p(9, (-s+5,-11,0,-14,0,12,-s+5,7))
    l(11, (-s+4,-10,-s+4,6))
    for x, y in [(-s+3,-12),(s-3,-12),(-s+3,8),(s-3,8),(0,15)]:
        b(19,x,y,x,y)
    p(16, (-4,-3,0,-7,4,-3,4,7,-4,7))
    b(18,-3,-2,3,6)
    b(19,-2,-1,2,4)
    b(6,-1,0,1,3)
    l(16, (-3,3,3,3))

    j = 0 if name in ("idle", "walk", "run") else round(atan2(ry-22,rx)*4/pi) % 8
    angle = (j * pi/4) * flip + (pi if flip < 0 else 0)
    grip_x, grip_y = hands[0]
    # Draw the sword as an eight-way sprite with the origin on the hilt.
    # Shorten only when the pose puts the weapon close to a cell edge.
    extent = 33
    while not (2 <= grip_x+extent*cos(angle) <= 125 and 2 <= grip_y+extent*sin(angle) <= 125):
        extent -= 1
    def sword_points(points):
        return tuple(value for a,b in zip(points[::2],points[1::2])
                     for value in (round(a*cos(angle)-b*sin(angle)), round(a*sin(angle)+b*cos(angle))))
    p, l, b = layer("sword", grip_x, grip_y, 1)
    p(7, sword_points((-7,-2, 2,-2, 2,-6, 6,-6, 7,-3, extent-5,-3, extent,0, extent-5,3, 7,3, 6,6, 2,6, 2,2,-7,2)))
    p(9, sword_points((7,-2, extent-5,-2, extent-1,0, extent-5,2, 7,2)))
    l(11, sword_points((8,-1, extent-5,-1,extent-2,0)))
    l(19, sword_points((4,-5,4,5)), 2)
    l(17, sword_points((-5,0,3,0)), 2)
    anchors["weapon_tip"] = [grip_x+round(extent*cos(angle)), grip_y+round(extent*sin(angle))]

    far = "r" if direction == "right" else "l"
    near = "l" if far == "r" else "r"
    weapon = {"l":"shield", "r":"sword"}
    core = ["body","legs","shoes","torso","cape_front"]
    head = ["head","hair_front","horns","helmet"]
    if side:
        order = ["arm_"+far,"glove_"+far,weapon[far],"tail","wing_far","cape_back","cape_split","hair_back",
                 *core,"arm_"+near,"glove_"+near,weapon[near],*head,"wing_near"]
    elif back:
        order = ["sword","shield",*core,"arm_r","arm_l","glove_r","glove_l","head","hair_front","hair_back",
                 "horns","helmet","cape_back","cape_split","wing_far","wing_near","tail"]
    else:
        order = ["wing_far","wing_near","tail","cape_back","cape_split","hair_back",*core,
                 "arm_r","arm_l","glove_r","glove_l","sword","shield",*head]
        if name == "slash_heavy" and frame == 2:
            order.remove("sword")
            order.insert(order.index("body"), "sword")
    return layers, anchors, order


def tile(biome, variant):
    from random import Random

    image = canvas(32)
    p, l, b = painter(image, palette(biome))
    rng = Random(98+variant)
    if biome == "hearthhold" and variant < 4:
        b(2,0,0,31,31)
        for row in range(4):
            for x in range(-9 if row % 2 else 0,32,16):
                base = 3 + rng.randrange(3)
                y = row*8
                p(base,(x,y+1,x+13,y+1,x+15,y+3,x+13,y+7,x+1,y+7,x,y+5))
                l(base+1,(x+2,y+2,x+12,y+2))
                l(base-1,(x+2,y+6,x+12,y+6))
    else:
        hearth = biome == "hearthhold"
        low, middle, high = (14,15,16) if hearth else (1,2,3)
        b(middle,0,0,31,31)
        for _ in range(29):
            x,y = rng.randrange(32),rng.randrange(32)
            size = rng.randrange(1,6)
            color = rng.choice((low,middle,high))
            p(color, (x,y,x+size,y,x+size+1,y+1,x+size-1,y+3,x-1,y+2))
        for _ in range(10):
            x,y = rng.randrange(32),rng.randrange(32)
            l(high+1, (x,y,x-1,y-2))
        if not hearth and variant == 2:
            p(6,(0,14,7,13,13,8,22,9,31,7,31,22,23,24,13,21,0,24))
            l(7,(0,15,7,14,13,9,22,10,31,8))
    return image


def prop(name, frame=0, stage=0, glow=False):
    biome = "whisperwood" if name in ("tree", "glowcap") else "hearthhold"
    image = canvas(128)
    p, l, b = painter(image, palette(biome), 64, 111)
    swing = (0,-2,1,3,0,-1)[frame % 6]
    if name == "tree":
        p(0,(-20,0,-11,-7,-8,-34,-1,-46,9,-34,10,-8,20,-1,10,3,1,0,-8,4))
        p(7,(-15,0,-8,-8,-5,-33,3,-37,7,-28,7,-7,17,0,8,1,0,-2,-8,2))
        l(6,(-5,-27,-3,-17,-5,-7,-10,-1),2)
        for x,y,r in [(-18,-33,20),(18,-32,18),(-4,-52,28),(13,-51,19),(-15,-53,17),(-2,-65,18)]:
            coords = (-r,0,-r+3,-8,-r+9,-14,0,-17,r-7,-13,r,-6,r+2,3,r-7,10,0,11,-6,13,-r+4,8)
            p(0,tuple(value for a,bp in zip(coords[::2],coords[1::2]) for value in (a+x,bp+y)))
            p(2,(x-r+2,y,x-r+6,y-8,x-6,y-13,x+2,y-15,x+r-6,y-11,x+r,y,x+r-6,y+8,x,y+9,x-7,y+11))
            p(3,(x-r+5,y-3,x-r+9,y-9,x-3,y-13,x+6,y-13,x+r-7,y-9,x+4,y-2,x-7,y+3))
            l(5,(x-r+9,y-7,x-5,y-11,x+2,y-11))
    elif name == "glowcap":
        for x,y,r in [(-11,-1,7),(10,-2,8),(-1,-5,12)]:
            if not glow:
                b(0,x-3,y-11,x+3,y+1)
                b(5,x-2,y-11,x+1,y)
            if glow:
                l(11,(x-r+4,y-11,x+r-4,y-11))
                b(10,x-2,y-17+(frame%2),x+1,y-16+(frame%2))
            else:
                p(0,(x-r,y-10,x-r+1,y-14,x-4,y-19,x+3,y-20,x+r-2,y-16,x+r,y-10,x+4,y-8,x-4,y-8))
                p(8,(x-r+2,y-11,x-r+3,y-14,x-4,y-18,x+3,y-19,x+r-3,y-15,x+r-2,y-11,x+3,y-9,x-4,y-9))
                p(9,(x-r+4,y-13,x-4,y-17,x+3,y-18,x+r-4,y-15,x+2,y-13))
                b(10,x-4,y-16,x-2,y-15)
    elif name == "lantern":
        if not glow:
            p(0,(-28,-2,-24,-9,-15,-13,16,-13,25,-8,28,-1,21,3,-23,3))
            p(4,(-27,-2,-23,-8,-16,-11,16,-11,24,-7,27,-2,20,1,-21,1))
            l(6,(-22,-7,-15,-10,15,-10,22,-7))
            p(7,(-17,-11,-13,-20,-21,-25,-21,-66,-14,-73,-12,-79,-4,-82,-4,-89,4,-89,5,-82,14,-78,15,-72,21,-65,21,-25,13,-20,18,-12,10,-7,-10,-7))
            p(8,(-15,-12,-10,-22,-19,-27,-19,-64,-13,-70,-11,-77,-3,-80,-3,-87,3,-87,4,-80,12,-76,14,-69,19,-64,19,-26,11,-20,15,-12,9,-9,-9,-9))
            p(9,(-18,-63,-12,-69,11,-69,17,-64,15,-61,-15,-60))
            p(1,(-16,-58,-11,-63,12,-63,16,-58,16,-30,9,-26,-9,-26,-16,-30))
            p(3,(-14,-56,-10,-60,10,-60,14,-56,14,-32,7,-29,-7,-29,-14,-32))
            l(10,(-18,-61,-18,-30,-12,-25,12,-25,18,-30))
            l(10,(-10,-74,-7,-77,8,-77,11,-75))
            b(10,-4,-16,4,-13)
            b(11,-1,-16,1,-15)
            for x in (-18,18):
                for y in (-56,-32):
                    b(10,x,y,x,y+2)
            for i in range(stage):
                b(10,-10+i*4,-20,-9+i*4,-19)
        else:
            flame(p,l,b,-44,swing,max(10,13+stage//2))
            l(13,(-11,-29,-6,-28,6,-28,11,-29))
    elif name == "campfire":
        if not glow:
            p(1,(-26,-4,-21,-13,-10,-17,11,-17,23,-12,26,-3,18,3,-17,3))
            for x,y in [(-20,-5),(-14,-11),(-6,-14),(5,-14),(15,-11),(21,-4),(14,1),(5,2),(-6,2),(-15,1)]:
                p(2,(x-4,y,x-2,y-4,x+3,y-4,x+5,y,x+2,y+3,x-3,y+3))
                l(5,(x-3,y-1,x-1,y-3,x+2,y-3))
            p(7,(-14,-2,-16,-6,10,-16,15,-13,14,-10,-10,0))
            p(8,(-13,-4,-13,-6,10,-14,12,-12,-10,-2))
            p(7,(-13,-12,-11,-16,15,-7,14,-2,10,-1))
            l(9,(-10,-14,12,-6),2)
        else:
            flame(p,l,b,-9,swing,21)
            b(10,7+swing,-29,8+swing,-28)
            b(13,-7-swing,-33,-7-swing,-32)
    return image


def flame(p,l,b,y,sway,height):
    p(12,(-11,y,-10,y-6,-6,y-10,-6+sway,y-height+2,-2+sway,y-height,
         4+sway,y-10,8,y-13,11,y-7,10,y-2,5,y+3,-6,y+3))
    p(13,(-9,y,-8,y-6,-4,y-10,-4+sway,y-height+3,3+sway,y-9,7,y-10,
         9,y-6,8,y-1,4,y+2,-5,y+2))
    p(10,(-7,y,-5,y-5,-2,y-8,-2+sway,y-height+6,2+sway,y-7,5,y-8,7,y-3,4,y+1,-4,y+1))
    p(11,(-4,y,-3,y-3,1,y-7,3,y-3,4,y-1,2,y+1,-2,y+1))


ELEMENTS = {
    "physical": (0,1,2,3), "fire": (4,5,6,3), "ice": (7,8,3,8),
    "storm": (10,9,3,9), "holy": (11,12,6,3), "void": (13,14,15,14),
    "nature": (16,17,18,3),
}


def effect(family, element, variant, frame):
    image = canvas(96)
    p,l,b = painter(image,palette("fx"),48,48)
    dark, edge, bright, core = ELEMENTS.get(element, (19,20,21,2))
    if family == "hit":
        radius = {"small":9,"medium":15,"large":22}[variant] + frame*3
        for i in range(7):
            angle = i*2*pi/7 + .25
            x,y = round(cos(angle)*radius),round(sin(angle)*radius)
            start = (x*frame//8,y*frame//8)
            p(dark,(*start,x-y//7,y+x//7,x,y,x+y//7,y-x//7))
            l(edge,(*start,x,y),2)
            if frame < 3:
                l(bright,(*start,x*3//4,y*3//4))
        if frame < 3:
            p(core,(-4,0,0,-6,5,0,0,5))
    elif family == "slash":
        radius = {"light":25,"heavy":34,"spin":38}[variant]
        count = (19 if variant == "spin" else 13) + frame
        start = (-2.5 if variant == "spin" else -1.7)+frame*.24
        outer, inner = [], []
        for i in range(count):
            angle = start + i*(.31 if variant == "spin" else .20)
            thick = max(1,round(sin(pi*i/(count-1))*(9-frame)))
            outer.append((round(cos(angle)*radius),round(sin(angle)*radius*.66)))
            inner.append((round(cos(angle)*(radius-thick)),round(sin(angle)*(radius-thick)*.66)))
        p(dark,tuple(v for pt in outer+inner[::-1] for v in pt))
        l(edge,tuple(v for pt in outer for v in pt),2)
        l(bright,tuple(v for pt in outer[3:-2] for v in pt))
    elif family == "circle":
        width, height = (35,14) if variant == "ground" else (25,35)
        def point(i, radius=1):
            a = i*pi/16
            return round(cos(a)*width*radius),round(sin(a)*height*radius)
        for i in range(32):
            l(dark,(*point(i),*point(i+1)),3)
            l(edge,(*point(i),*point(i+1)))
            if (i+frame)%4 < 2:
                l(bright,(*point(i,.83),*point(i+1,.83)))
        for i in range(0,32,8):
            x,y=point(i)
            p(core,(x-3,y,x,y-3,x+3,y,x,y+3))
        for i in range(0,32,4):
            l(edge,(*point(i,.65),*point(i+8,.65)))
    else:
        spread = {"step":11,"land":18,"dodge":26}[variant]
        for i in range(5):
            x=(i-2)*(spread+frame*2)//3
            y=(i%3)*3-frame*2
            r=max(1,5-frame+(i%2))
            p(dark,(x-r,y,x-r+2,y-r,x+2,y-r,x+r,y,x+r-2,y+3,x-r+1,y+2))
            p(edge,(x-r+1,y,x-r+3,y-r+1,x+2,y-r+1,x+r-1,y,x+1,y+2))
            if frame < 3:
                b(bright,x-1,y-r+2,x+1,y-r+2)
    return image


def resources():
    for biome in ("hearthhold","whisperwood"):
        for variant in range(6 if biome == "hearthhold" else 4):
            yield f"{biome}_{variant}", biome, tile(biome,variant)
    for name in ("lantern","campfire","tree","glowcap"):
        biome = "whisperwood" if name in ("tree","glowcap") else "hearthhold"
        for stage in range(6 if name == "lantern" else 1):
            for frame in range(1 if name == "tree" else 6):
                yield f"{name}_{stage}_{frame}", biome, prop(name,frame,stage)
                if name != "tree":
                    yield f"{name}_{stage}_{frame}_glow", biome, prop(name,frame,stage,True)
    for family, variants, elements in [
        ("hit",("small","medium","large"),ELEMENTS),
        ("slash",("light","heavy","spin"),ELEMENTS),
        ("circle",("ground","vertical"),("fire","holy")),
        ("dust",("step","land","dodge"),("neutral",)),
    ]:
        for element in elements:
            for variant in variants:
                for frame in range(6):
                    yield f"{family}_{element}_{variant}_{frame}", "fx", effect(family,element,variant,frame)
