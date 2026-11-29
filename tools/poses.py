"""Animation timings and articulated pose keys for the Phase 0 sprites."""

# Key format: lean, height offset, stride, right arm x/y, left arm x/y.
NEUTRAL = (0, 0, 0, -12, 30, 12, 30)
READY = (1, 2, 4, -17, 23, 14, 23)
WIND = (-4, 2, -6, -23, 13, 10, 25)
CUT = (6, 3, 8, 22, 22, 16, 30)
LOW = (4, 11, 7, 21, 33, 14, 30)
UP = (0, -2, 4, -14, -4, 14, -4)
OPEN = (0, -1, 6, -25, 15, 25, 15)
REACH = (6, 2, 7, 24, 14, 21, 21)
GUARD = (2, 4, 7, -13, 23, 18, 13)
DRAW = (-4, 1, -6, -9, 12, 22, 12)
GROUNDED = (12, 35, 10, 21, 25, -4, 26)
SEATED = (1, 12, -5, -10, 27, 11, 27)

CLIPS = {}


def clips(names, count, keys, fps=10):
    for name in names.split():
        CLIPS[name] = (count, keys, fps)


clips("idle", 4, [NEUTRAL, (0, -1, 0, -12, 29, 12, 29), NEUTRAL, (0, 1, 0, -12, 30, 12, 30)], 4)
clips("idle_combat", 4, [READY, GUARD, READY, WIND], 5)
for name, speed, stride in [("walk", 9, 7), ("run", 13, 12)]:
    clips(name, 6, [(0, abs(step)//5-1, step, -12-step//2, 27, 12-step//2, 27)
                    for step in (stride, stride//2, 0, -stride, -stride//2, 0)], speed)
clips("dodge_roll", 5, [READY, (9, 9, 11, -8, 20, 10, 18), (14, 27, 8, 8, 12, -8, 12), LOW, READY], 13)
clips("jump_leap", 6, [READY, LOW, (3, -10, 6, -13, 8, 13, 8), (5, -19, 8, -14, 4, 15, 8), (6, -11, 10, 21, 24, 16, 26), LOW], 11)
clips("slash_light_1", 4, [READY, WIND, CUT, LOW], 12)
clips("slash_light_2", 4, [READY, (4, 2, 7, 24, 16, 6, 25), (-4, 2, -7, -24, 19, 12, 26), READY], 12)
clips("slash_light_3", 4, [WIND, UP, LOW, READY], 12)
clips("slash_heavy", 6, [READY, WIND, (-7, 4, -8, -23, 3, 11, 27), UP, CUT, LOW])
clips("slash_spin", 6, [WIND, OPEN, CUT, OPEN, WIND, READY], 12)
clips("thrust", 5, [READY, DRAW, REACH, CUT, READY], 12)
clips("slam", 6, [READY, OPEN, UP, LOW, (9, 15, 7, 23, 37, 20, 37), READY])
clips("bash", 5, [READY, GUARD, (10, 8, 10, -8, 29, 26, 18), GUARD, READY], 12)
clips("block", 2, [READY, GUARD], 8)
clips("guard_hold", 2, [GUARD, (2, 3, 7, -13, 22, 18, 12)], 5)
clips("bow_shot", 5, [READY, DRAW, (-5, 1, -7, -15, 11, 24, 11), REACH, READY])
clips("bow_charge_hold", 3, [DRAW, (-5, 1, -7, -14, 10, 24, 11), DRAW], 5)
clips("bow_multishot", 5, [DRAW, REACH, DRAW, CUT, READY])
clips("throw", 5, [READY, WIND, (-3, 0, -5, -8, -6, 12, 25), REACH, READY])
clips("cast_forward", 6, [READY, DRAW, GUARD, REACH, (5, 0, 6, 27, 12, 24, 18), READY])
clips("cast_up", 6, [READY, LOW, OPEN, UP, (-2, -2, 3, -8, -8, 19, 3), READY])
clips("cast_ground", 6, [READY, OPEN, UP, LOW, (5, 13, 8, 24, 39, 20, 38), READY])
clips("channel_loop", 4, [REACH, (5, 1, 7, 25, 15, 21, 20), REACH, GUARD], 6)
clips("buff_self", 6, [NEUTRAL, READY, (0, 0, 0, -5, 13, 5, 13), UP, OPEN, NEUTRAL])
clips("buff_party", 6, [NEUTRAL, GUARD, UP, OPEN, (-1, 0, 6, -27, 12, 27, 12), READY])
clips("summon", 6, [LOW, READY, (1, 0, 2, -9, 10, 9, 10), UP, OPEN, GUARD])
clips("ring_bell", 6, [READY, WIND, (-2, 0, 6, -10, 2, 14, 20), UP, CUT, READY])
clips("swing_censer", 6, [READY, WIND, (1, 3, 4, -8, 36, 12, 23), CUT, REACH, READY])
clips("claw_combo", 6, [READY, WIND, CUT, DRAW, REACH, LOW], 13)
clips("breath", 4, [(-4, 1, -5, -20, 23, 12, 25), (8, 2, 8, -22, 27, -11, 23),
                    (9, 3, 8, -23, 27, -10, 23), READY], 7)
clips("ultimate_pose", 10, [READY, LOW, GUARD, DRAW, WIND, UP, OPEN, REACH, CUT, READY], 8)
clips("hit", 2, [(-8, 2, -6, -21, 23, 19, 21), READY], 9)
clips("knockdown", 4, [READY, (-9, 5, -9, -25, 16, 19, 12), (-12, 16, -12, -20, 22, 18, 23), GROUNDED])
clips("getup", 4, [GROUNDED, SEATED, LOW, READY])
clips("death", 6, [READY, DRAW, LOW, SEATED, (10, 22, 9, 20, 28, 6, 25), GROUNDED], 7)
clips("sit", 3, [NEUTRAL, LOW, SEATED], 6)
clips("sleep", 2, [GROUNDED, (12, 36, 10, 20, 24, -3, 25)], 2)
clips("gather_chop", 5, [READY, WIND, UP, CUT, LOW], 8)
clips("gather_mine", 6, [READY, WIND, UP, (-6, 0, -4, -15, -7, 16, 7), LOW, READY], 8)
clips("gather_fish_cast", 5, [READY, WIND, UP, REACH, GUARD], 8)
clips("gather_fish_wait", 4, [GUARD, DRAW, GUARD, READY], 3)
clips("gather_fish_pull", 5, [GUARD, REACH, DRAW, WIND, READY], 8)
clips("gather_farm_hoe", 5, [READY, UP, LOW, (7, 11, 7, 23, 36, 16, 33), READY], 8)
clips("gather_farm_water", 5, [READY, GUARD, REACH, LOW, READY], 7)
clips("gather_cook", 4, [READY, GUARD, DRAW, LOW], 6)
socials = {
    "wave": [NEUTRAL, (-2, 0, 0, -16, 1, 12, 30), (-2, 0, 0, -10, -3, 12, 30), NEUTRAL],
    "cheer": [NEUTRAL, LOW, UP, OPEN, UP, NEUTRAL],
    "dance": [NEUTRAL, WIND, OPEN, UP, CUT, LOW, GUARD, READY],
    "cry": [NEUTRAL, (-2, 4, 0, -5, 12, 5, 14), (-2, 5, 0, -5, 13, 5, 15), NEUTRAL],
    "laugh": [NEUTRAL, (-2, -1, 0, -12, 27, 4, 23), (-2, 2, 0, -12, 30, 4, 23), NEUTRAL],
    "bow": [NEUTRAL, READY, (9, 10, 0, -9, 28, 10, 27), NEUTRAL],
    "clap": [OPEN, (0, 0, 0, -2, 13, 2, 13), OPEN, (0, 1, 0, -2, 14, 2, 14)],
    "sleep": [NEUTRAL, LOW, SEATED, GROUNDED],
    "sit_chair": [NEUTRAL, LOW, SEATED, (1, 12, -4, -9, 26, 11, 27)],
    "point": [NEUTRAL, GUARD, REACH, NEUTRAL],
    "heart": [NEUTRAL, OPEN, (0, 0, 0, -4, -3, 4, -3), NEUTRAL],
    "angry": [NEUTRAL, GUARD, WIND, GUARD],
}
for name, keys in socials.items():
    clips("emote_" + name, len(keys), keys, 6)
for number in range(1, 21):
    clips(f"pose_{number:02}", 1, [(number % 7 - 3, number % 4, number % 9 - 4,
                                   -12-number % 11, 7+number % 24,
                                   11+number % 13, 8+(number*3) % 23)])
clips("job_change", 12, [SEATED, LOW, READY, GUARD, DRAW, WIND, UP, OPEN, UP, REACH, OPEN, READY], 8)
