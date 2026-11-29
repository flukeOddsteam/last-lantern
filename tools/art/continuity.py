"""Reuse the authored neutral pose as the pixel master for locomotion."""
from PIL import Image, ImageDraw

LOOPS = ("idle", "walk", "run")

# Lower-leg windows in the aligned neutral poses. The split runs between boots.
# Above the window the exact same pixels travel as one upper-body cel.
LEGS = {
    "down": (103, 126, 151, 202),
    "up": (100, 126, 153, 202),
    "right": (98, 125, 151, 202),
    "left": (100, 128, 153, 202),
}

# Foreground weapons and shield edges crossing the boot windows.
WEAPONS = {
    "down": [(103,197),(110,197),(125,220),(124,226),(119,226),(108,212)],
    "right": [(112,197),(121,197),(149,220),(148,226),(142,225),(125,215)],
    "left": [(125,199),(134,199),(112,226),(103,228),(103,222),(115,209)],
}

WALK = ((-5, 4, 0, 3), (-2, 2, 0, 6), (2, -3, 3, 0),
        (5, -4, 3, 0), (2, -2, 6, 0), (-2, 3, 0, 3))
RUN = ((-11, 8, 0, 7), (-6, 3, 0, 12), (5, -8, 9, 0),
       (11, -8, 7, 0), (6, -3, 12, 0), (-5, 8, 0, 9))


# Small matte pockets isolated by outlines in the neutral cels.
MATTE = {
    "down": ((99,136,107,146),(147,137,159,146),(121,214,136,232)),
    "up": ((79,207,102,224),(104,124,119,140),(133,203,149,230),
           (90,145,98,153),(97,148,108,155),(184,189,203,224)),
    "right": ((97,133,109,148),(136,216,145,230)),
    "left": ((145,137,153,144),(109,217,116,231)),
}


def clean_master(master, direction):
    frame = master.copy()
    for x1,y1,x2,y2 in MATTE[direction]:
        for y in range(y1,y2):
            for x in range(x1,x2):
                r, g, b, a = frame.getpixel((x,y))
                if a and min(r,g,b) > 184 and max(r,g,b)-min(r,g,b) <= 26:
                    frame.putpixel((x,y),(0,0,0,0))
    return frame


def warp_leg(cel, shift, lift):
    """Move the boot while pinning the top of its greave."""
    w, h = cel.size
    room = 18
    result = Image.new("RGBA",(w+2*room,h))
    height = h-lift
    for y in range(height):
        source = min(h-1,round(y*(h-1)/max(1,height-1)))
        offset = round(shift*y/max(1,height-1))
        result.paste(cel.crop((0,source,w,source+1)), (room+offset,y))
    return result


def breathe(master, distance):
    """Keep the boots on the floor as the chest and head rise together."""
    seam = 180
    frame = Image.new("RGBA",master.size)
    frame.paste(master.crop((0,0,256,seam)), (0,-distance))
    belt = master.crop((0,seam,256,200)).resize((256,20+distance),Image.Resampling.NEAREST)
    frame.paste(belt,(0,seam-distance))
    frame.paste(master.crop((0,200,256,256)),(0,200))
    return frame


def locomotion(master, direction, clip):
    if clip == "idle":
        return [breathe(master, height) for height in (0,1,2,1)]

    x1, split, x2, top = LEGS[direction]
    # Keep the floor shadow separate from the moving boots.
    foot_bottom = 232
    windows = [(x1,top,split,foot_bottom),(split,top,x2,foot_bottom)]
    weapon_mask = Image.new("L",master.size)
    if direction in WEAPONS:
        ImageDraw.Draw(weapon_mask).polygon(WEAPONS[direction],fill=255)
    weapon = Image.composite(master,Image.new("RGBA",master.size),weapon_mask)
    behind = Image.composite(Image.new("RGBA",master.size),master,weapon_mask)
    boots = [behind.crop(box) for box in windows]
    base = master.copy()
    for box in windows:
        base.paste((0,0,0,0),box)
    holdout = Image.new("L",base.size)
    ImageDraw.Draw(holdout).rectangle((x1,top,x2-1,foot_bottom-1),fill=255)
    exterior = Image.composite(base,Image.new("RGBA",base.size),holdout.point(lambda a: 255-a))
    # Rear/front draw order changes with facing. Render the far leg first.
    near = int(direction in ("down", "left"))
    sequence = WALK if clip == "walk" else RUN
    frames = []
    for dx1,dx2,lift1,lift2 in sequence:
        frame = base.copy()
        shifts = (dx1,dx2)
        lifts = (lift1,lift2)
        for i in (1-near,near):
            foot = warp_leg(boots[i],shifts[i],lifts[i])
            frame.alpha_composite(foot,(windows[i][0]-18,top))
        # Keep all of the surrounding wing, shield, cape and sword pixels
        # from the master, including foreground edges that occlude a boot.
        frame.alpha_composite(exterior)
        frame.alpha_composite(weapon)
        frames.append(frame)
    return frames


def lantern_cast(master, direction):
    """The lantern releases a spell while the guard keeps their neutral stance."""
    x = {"down":166, "up":102, "right":167, "left":99}[direction]
    frames = []
    for i, rise in enumerate((0,1,2,2,1,0)):
        frame = breathe(master,rise)
        draw = ImageDraw.Draw(frame)
        center = (x,151-4*i)
        cx, cy = center
        radius = (2,5,8,11,7,3)[i]
        draw.polygon([(cx-radius,cy),(cx,cy-radius),(cx+radius,cy),(cx,cy+radius)],
                     fill="#f2a168")
        draw.polygon([(cx-radius//2,cy),(cx,cy-radius+1),(cx+radius//2,cy),(cx,cy+radius-1)],
                     fill="#ffe0a2")
        draw.rectangle((cx-1,cy-1,cx+1,cy+1),fill="#fff4c7")
        if i in (2,3,4):
            draw.point((cx-13,cy+4),fill="#f6b766")
            draw.point((cx+12,cy-7),fill="#f6b766")
        frames.append(frame)
    return frames


def pose_track(master, states, sign=1):
    """Transform a fixed cel around the ground anchor without redrawing it."""
    source = master.crop((0,0,256,232))
    source = source.crop(source.getbbox())
    frames = []
    for stretch, angle, lift, slide in states:
        sprite = source.resize((source.width,round(source.height*stretch)),Image.Resampling.NEAREST)
        sprite = sprite.rotate(-angle*sign,Image.Resampling.NEAREST,expand=True)
        sprite = sprite.crop(sprite.getbbox())
        frame = Image.new("RGBA",master.size)
        frame.paste(sprite,((256-sprite.width)//2+slide*sign,233-sprite.height-lift))
        frames.append(frame)
    return frames


def dodge_cycle(master, direction):
    """Move the neutral guard cel through a brace, hop, tuck and recovery."""
    sign = -1 if direction in ("left", "up") else 1
    return pose_track(master, ((.93,-4,0,-3),(.92,9,8,1),(1,11,24,7),
                              (.84,13,6,11),(.96,3,0,15)),sign)


def rear_reaction(master, clip):
    # Preserve rear handedness when the generated reaction changed it.
    if clip == "hit":
        return pose_track(master, ((.98,-12,0,-5),(.99,-4,0,-2)))
    return pose_track(master, ((1,-8,0,-3),(.92,-15,0,-4),(.83,-26,0,-5),
                              (.78,-43,0,-6),(.71,-67,0,-7),(.56,-86,0,-7)))
