"""Validate shipped atlas pixels and metadata against the Phase 0 art masters."""

import json
import random
from pathlib import Path

from PIL import Image, ImageColor, ImageDraw

from pixel_art import ART, PUBLIC, BODIES, DIRECTIONS, canvas, character, palette, resources
from poses import CLIPS


class Library:
    def __init__(self):
        self.data = json.loads((PUBLIC/"phase0.json").read_text())
        self.pages = {kind: [Image.open(PUBLIC/name).convert("RGBA") for name in names]
                      for kind,names in self.data["pages"].items()}

    def entries(self):
        for body in BODIES:
            for direction in DIRECTIONS:
                for name,frames in self.data["characters"][body][direction].items():
                    for i,frame in enumerate(frames):
                        yield body,direction,name,i,frame

    def crop(self, rect):
        page,x,y,w,h,_,_,group = rect
        kind = group if group in ("characters","fx") else "environment"
        sheet = self.pages[kind][page]
        assert x > 0 and y > 0 and w > 0 and h > 0
        assert x+w < sheet.width and y+h < sheet.height
        return sheet.crop((x,y,x+w,y+h))

    def rebuild(self, rect):
        image = canvas()
        image.paste(self.crop(rect),tuple(rect[5:7]))
        return image


def check_layers(library):
    from collections import Counter

    checked = Counter()
    for body,direction,name,i,frame in library.entries():
        images, anchors, order = character(body,direction,CLIPS[name][1][i],name,i)
        assert frame["anchors"] == {key: list(value) for key, value in anchors.items()}, (body,direction,name,i,"anchors")
        assert list(frame["parts"]) == order, (body,direction,name,i,"order")
        for part,rect in frame["parts"].items():
            actual = library.rebuild(rect)
            assert actual.tobytes() == images[part].tobytes(), (body,direction,name,i,part)
            checked[part] += 1
        for part,anchor in (("head","head"),("torso","chest"),("sword","weapon_grip"),
                            ("shield","hand_L"),("shoes","foot_L"),("shoes","foot_R")):
            x,y = anchors[anchor]
            left,top,right,bottom = images[part].getbbox()
            assert left <= x < right and top <= y < bottom, (body,direction,name,i,part,anchor)
    assert len(set(checked.values())) == 1
    print(f"Verified {sum(checked.values()):,} layer placements, anchor positions, and draw orders.")


def check_palettes(library):
    seen = set()
    swatches = {group:{ImageColor.getrgb(color) for color in palette(group)}
                for group in ("characters","hearthhold","whisperwood","fx")}

    def check(rect):
        key = tuple(rect[:5]+rect[-1:])
        if key in seen:
            return
        seen.add(key)
        group = rect[-1]
        for _,(r,g,b,a) in library.crop(rect).getcolors(1024):
            assert a in (0,255) or group == "fx", (rect,r,g,b,a)
            assert a == 0 or (r,g,b) in swatches[group], (rect,r,g,b,a)

    for *_,frame in library.entries():
        for rect in frame["parts"].values():
            check(rect)
    for rect in library.data["resources"].values():
        check(rect)
    print(f"Verified palette and alpha of {len(seen):,} unique packed sprites.")


def check_animation(library):
    expected = {name: {"frames":count,"fps":fps} for name,(count,_,fps) in CLIPS.items()}
    assert library.data["clips"] == expected
    for body in BODIES:
        for direction in DIRECTIONS:
            clips = library.data["characters"][body][direction]
            assert set(clips) == set(CLIPS)
            for name,(count,_,_) in CLIPS.items():
                frames = clips[name]
                assert len(frames) == count
                if count > 1:
                    assert len({tuple(frame["parts"]["body"][:7]) for frame in frames}) > 1 or len({
                        tuple(frame["parts"]["arm_r"][:7]+frame["parts"]["arm_l"][:7])
                        for frame in frames}) > 1, (body,direction,name)
    assert set(library.data["resources"]) == {name for name,_,_ in resources()}
    print(f"Verified {len(expected)} body clips, all four directions, and animated FX/prop coverage.")


def check_sizes(library):
    for pages in library.pages.values():
        for page in pages:
            assert max(page.size) <= 2048
    for body,direction,name,frame,entry in library.entries():
        for part,rect in entry["parts"].items():
            _,_,_,w,h,x,y,_ = rect
            assert x>=0 and y>=0 and x+w<=128 and y+h<=128, (body,direction,name,frame,part)
        if name in ("idle","idle_combat","walk","run"):
            top = min(entry["parts"][p][6] for p in ("body","head"))
            shoe = entry["parts"]["shoes"]
            bottom = shoe[6]+shoe[4]-1
            assert bottom == 112 and 60 <= bottom-top+1 <= 68, (body,direction,name,frame,top,bottom)
    for name,rect in library.data["resources"].items():
        if name.startswith(("hearthhold_","whisperwood_")):
            assert rect[3:7] == [32,32,0,0], name
    print("Verified character frame bounds, standing height, foot baseline, tiles and atlas caps.")


def check_combos(library):
    rng = random.Random(4837)
    board = Image.new("RGBA",(1280,20*116),"#292332")
    draw = ImageDraw.Draw(board)
    for i in range(200):
        body = BODIES[i%3]
        direction = DIRECTIONS[(i//3)%4]
        dracari,hair,outfit,helmet,weapon = [rng.choice((True,False)) for _ in range(5)]
        name = rng.choice(tuple(CLIPS))
        frame = rng.choice(library.data["characters"][body][direction][name])
        visible = {"body","head","arm_l","arm_r"}
        if outfit:
            visible.update(("legs","shoes","torso","cape_front","glove_l","glove_r","shield",
                            "cape_split" if dracari else "cape_back"))
        if weapon:
            visible.add("sword")
        if dracari:
            visible.update(("horns","tail","wing_near","wing_far"))
        if hair:
            visible.update(("hair_front","hair_back"))
        if helmet:
            visible.add("helmet")
        x,y = (i%10)*128,(i//10)*116
        for name,rect in frame["parts"].items():
            if name in visible:
                board.alpha_composite(library.crop(rect),(x+rect[5],y+rect[6]-17))
        draw.text((x+3,y+104),f"{i+1:03} {body} {direction}{' +D' if dracari else ''}",fill="#fff1c7")
    board.convert("RGB").save(ART/"combos.png")
    print("Rendered 200 seeded combinations for manual review in docs/art/combos.png.")


CHECKS = {
    "layer-check": check_layers,
    "palette-check": check_palettes,
    "anim-check": check_animation,
    "size-check": check_sizes,
    "combo-check": check_combos,
}


def run(path):
    CHECKS[Path(path).name](Library())
