import {
  ART,
  BALANCE,
  FACING_VECTOR,
  SKILLS,
  TRAINING,
  combatStats,
  damage,
  insideTelegraph,
  walkable,
  type Allocation,
  type GearStats,
  type CombatFacing,
  type Job,
} from "@last-lantern/shared";

export type Fighter = {
  zone?: number;
  session: string;
  targetId?: string;
  job: Job;
  level: number;
  allocated?: Allocation;
  gear?: GearStats;
  checkpoint?: number;
  protectedUntil?: number;
  x: number;
  y: number;
  direction: CombatFacing;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  heat: number;
  resolve: number;
  shield: number;
  guarding: boolean;
  pose: string;
};
export type Dummy = {
  id?: string;
  visualHeight?: number;
  defense?: number;
  hitAt?: number;
  lastHitBy?: string;
  focus?: string;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  stunUntil: number;
  tauntedUntil: number;
};
export type Event = {
  zone?: number;
  from?: { x: number; y: number };
  owner: string;
  kind: string;
  x: number;
  y: number;
  amount?: number;
  rarity?: string;
  label?: string;
  level?: number;
  critical?: boolean;
  combo?: number;
  radius?: number;
  duration?: number;
  slot?: number;
  skill?: string;
  stage?: "cast" | "area" | "projectile" | "impact";
  facing?: CombatFacing;
  target?: string;
};
type Timeline = {
  once(delay: number, action: () => void): void;
  emit(event: Event): void;
  current(session: string): Fighter | undefined;
  players(): Fighter[];
};

type Control = {
  basicAt: number;
  lastBasic: number;
  combo: number;
  globalAt: number;
  staminaAt: number;
  dodgeUntil: number;
  frozenUntil: number;
  poseUntil: number;
  heatHotUntil: number;
  heatLockedUntil: number;
  cooldowns: Map<string, number>;
  respawnAt: number;
};
const statsFor = (member: Fighter) =>
  combatStats(member.job, member.level, member.allocated, member.gear);
const toDummy = (fighter: Fighter, dummy: Dummy) =>
  Math.hypot(fighter.x - dummy.x, fighter.y - dummy.y);
const stepClock = 0.05;

export class PracticeEncounter {
  private controls = new Map<string, Control>();
  private attackAt = 0;
  private resetAt = 0;
  private focus?: string;
  constructor(
    private dummy: Dummy,
    private time: Timeline,
    private random = Math.random,
    private field?: {
      target(member: Fighter): Dummy | undefined;
      walkable(zone: number, x: number, y: number): boolean;
      respawn(member: Fighter): void;
      died?(member: Fighter): void;
      defeated?(member: Fighter, target: Dummy): void;
      practice?(member: Fighter, mark: number): void;
    },
  ) {}

  join(member: Fighter) {
    const stats = statsFor(member);
    member.hp = member.maxHp = stats.hp;
    member.mana = member.maxMana = stats.mana;
    member.stamina = BALANCE.stamina.max;
    member.heat = 0;
    member.resolve = 0;
    member.shield = 0;
    member.guarding = false;
    this.controls.set(member.session, {
      basicAt: 0,
      lastBasic: 0,
      combo: 0,
      globalAt: 0,
      staminaAt: 0,
      dodgeUntil: 0,
      frozenUntil: 0,
      poseUntil: 0,
      heatHotUntil: 0,
      heatLockedUntil: 0,
      cooldowns: new Map(),
      respawnAt: 0,
    });
  }
  refresh(member: Fighter) {
    const stats = statsFor(member);
    if (member.hp) member.hp = Math.min(member.hp, stats.hp);
    member.mana = Math.min(member.mana, stats.mana);
    member.maxHp = stats.hp;
    member.maxMana = stats.mana;
  }

  inherit(member: Fighter, prior: Fighter, encounter: PracticeEncounter) {
    const previous = encounter.controls.get(prior.session);
    if (previous) this.controls.set(member.session, previous);
    member.hp = Math.min(prior.hp, member.maxHp);
    member.mana = Math.min(prior.mana, member.maxMana);
    member.stamina = prior.stamina;
    member.protectedUntil = prior.protectedUntil ?? 0;
    member.pose = prior.pose;
  }

  remove(session: string) {
    this.controls.delete(session);
  }
  frozen(member: Fighter, now: number) {
    return now < (this.controls.get(member.session)?.frozenUntil ?? 0);
  }
  posing(member: Fighter, now: number) {
    return now < (this.controls.get(member.session)?.poseUntil ?? 0);
  }

  private pose(
    member: Fighter,
    state: Control,
    name: string,
    now: number,
    ms: number,
  ) {
    member.pose = name;
    state.poseUntil = now + ms;
  }

  private fx(
    member: Fighter,
    kind: string,
    x = member.x,
    y = member.y,
    extra: Partial<Event> = {},
  ) {
    this.time.emit({
      zone: member.zone || 0,
      owner: member.session,
      kind,
      x,
      y,
      ...extra,
    });
  }

  private hit(
    member: Fighter,
    power: number,
    element: string,
    now: number,
    range: number,
    dummy: Dummy | undefined,
    skill?: string,
  ) {
    if (!dummy) return false;
    if (dummy.hp <= 0 || toDummy(member, dummy) > range) return false;
    const state = this.controls.get(member.session);
    if (!state || !member.hp) return false;
    const stats = statsFor(member);
    const bonus = now < state.heatHotUntil ? 0.3 : 0;
    const roll = this.random();
    const critical = element !== "burn" && this.random() < stats.crit;
    const amount = Math.min(
      dummy.hp,
      damage(
        member.job === "Emberweaver" ? stats.magic : stats.physical,
        critical ? power * stats.critDamage : power,
        dummy.defense ?? BALANCE.combat.trainingDefense,
        roll,
        bonus,
      ),
    );
    dummy.hp -= amount;
    if (member.zone) {
      dummy.hitAt = now;
      dummy.lastHitBy = member.session;
      if (now >= dummy.tauntedUntil) dummy.focus = member.session;
    }
    state.frozenUntil = now + BALANCE.combat.hitStopMs + (critical ? 12 : 0);
    this.fx(
      member,
      element,
      dummy.x,
      dummy.y - (dummy.visualHeight ?? 70) * 0.52,
      {
        amount,
        critical,
        combo: skill ? undefined : state.combo + 1,
        skill,
        stage: "impact",
        target: dummy.id ?? TRAINING.id,
      },
    );
    if (!member.zone && !skill && element !== "burn")
      this.field?.practice?.(member, 1);
    if (!dummy.hp) {
      if (member.zone) this.field?.defeated?.(member, dummy);
      else this.resetAt = now + 2500;
      this.fx(member, "defeated", dummy.x, dummy.y);
    }
    return true;
  }

  private dash(member: Fighter, length: number) {
    const [dx, dy] = FACING_VECTOR[member.direction];
    for (let travelled = 0; travelled < length; travelled += 8) {
      const delta = Math.min(8, length - travelled);
      const x = member.x + dx * delta;
      const y = member.y + dy * delta;
      if (
        !(member.zone
          ? this.field?.walkable(member.zone, x, y)
          : walkable(x, y)) ||
        (!member.zone && Math.hypot(x - this.dummy.x, y - this.dummy.y) < 24)
      )
        break;
      member.x = x;
      member.y = y;
    }
  }

  act(member: Fighter, action: "basic" | "dodge" | number, now = Date.now()) {
    const state = this.controls.get(member.session);
    if (!state || member.hp <= 0) return;
    if (action === "dodge") {
      const { dodgeCost, dodgeMs } = BALANCE.stamina;
      if (member.stamina < dodgeCost || now < state.dodgeUntil) return;
      member.stamina -= dodgeCost;
      state.staminaAt = now;
      state.dodgeUntil = now + dodgeMs;
      state.globalAt = now + 250;
      this.pose(member, state, "dodge", now, dodgeMs);
      this.fx(member, "dust");
      if (!member.zone && toDummy(member, this.dummy) <= ART.tile * 4)
        this.field?.practice?.(member, 2);
      this.dash(member, ART.tile * 1.1);
      return;
    }

    if (now < state.globalAt || now < state.frozenUntil) return;
    const zone = member.zone;
    const { speed } = statsFor(member);
    const dummy = zone ? this.field?.target(member) : this.dummy;
    if (action === "basic") {
      if (now < state.basicAt) return;
      const { comboResetMs, comboDelayMs, comboPower } = BALANCE.combat;
      state.combo =
        !state.lastBasic || now - state.lastBasic > comboResetMs
          ? 0
          : (state.combo + 1) % comboPower.length;
      state.lastBasic = now;
      state.basicAt = now + comboDelayMs / speed;
      state.globalAt = now + 100;
      this.pose(member, state, `attack_${state.combo + 1}`, now, 300);
      this.fx(
        member,
        member.job === "Emberweaver" ? "magic" : "slash",
        member.x,
        member.y,
        { facing: member.direction },
      );
      this.hit(
        member,
        comboPower[state.combo],
        member.job === "Emberweaver" ? "fire" : "physical",
        now,
        ART.tile * (member.job === "Emberweaver" ? 5 : 1.7),
        dummy,
      );
      return;
    }

    const skill = SKILLS[member.job][action - 1];
    if (
      !skill ||
      skill.id === "unbreakable" ||
      now < (state.cooldowns.get(skill.id) ?? 0) ||
      (now >= state.heatHotUntil && now < state.heatLockedUntil) ||
      member.mana < skill.mana ||
      member.resolve < skill.resolve
    )
      return;
    if (skill.id === "vent" && !member.heat) return;
    member.mana -= skill.mana;
    member.resolve -= skill.resolve;
    state.cooldowns.set(skill.id, now + skill.cooldown);
    this.fx(member, "cooldown", member.x, member.y, {
      slot: action,
      duration: skill.cooldown,
    });
    state.globalAt = now + 200;
    this.pose(
      member,
      state,
      skill.element === "physical" || skill.id === "cleave"
        ? "attack_3"
        : "cast",
      now,
      360 / speed,
    );

    if (!zone && dummy && toDummy(member, dummy) <= ART.tile * 4 && action <= 2)
      this.field?.practice?.(member, action === 1 ? 4 : 8);
    const origin = { x: member.x, y: member.y };
    this.fx(member, skill.element, origin.x, origin.y - 36, {
      skill: skill.id,
      stage: "cast",
      facing: member.direction,
    });
    if (skill.id === "blink" || skill.id === "bash")
      this.dash(member, skill.range * ART.tile);
    if (
      skill.id === "taunt" &&
      dummy &&
      toDummy(member, dummy) <= skill.range * ART.tile
    ) {
      dummy.tauntedUntil = now + 4000;
      if (zone) dummy.focus = member.session;
      else this.focus = member.session;
    }
    if (skill.id === "bulwark")
      member.guarding = !member.guarding && member.resolve > 0;
    if (skill.id === "guardian")
      for (const ally of this.time.players()) {
        if (
          ally.zone === zone &&
          Math.hypot(ally.x - member.x, ally.y - member.y) <=
            skill.range * ART.tile
        )
          ally.shield = Math.max(ally.shield, Math.round(ally.maxHp * 0.15));
      }
    if (skill.id === "bash" && dummy && toDummy(member, dummy) <= 2 * ART.tile)
      dummy.stunUntil = now + 1000;

    const range = Math.max(ART.tile, skill.range * ART.tile);
    const [dx, dy] = FACING_VECTOR[member.direction];
    const targetInRange =
      dummy?.hp && toDummy(member, dummy) <= range ? dummy : undefined;
    const aim = targetInRange
      ? { x: targetInRange.x, y: targetInRange.y }
      : { x: origin.x + dx * range, y: origin.y + dy * range };
    if (skill.id === "bolt") {
      const duration = Math.round(240 / speed);
      this.fx(
        member,
        skill.element,
        aim.x,
        aim.y - (targetInRange?.visualHeight ?? 70) * 0.52,
        {
          from: { x: origin.x + dx * 32, y: origin.y - 36 + dy * 12 },
          duration,
          skill: skill.id,
          stage: "projectile",
        },
      );
      const round = this.resetAt;
      this.time.once(duration, () => {
        const active = this.time.current(member.session);
        if (!active?.hp || active.zone !== zone) return;
        if (
          targetInRange &&
          (zone ? targetInRange.hp : round === this.resetAt) &&
          Math.hypot(targetInRange.x - aim.x, targetInRange.y - aim.y) <=
            ART.tile
        ) {
          this.hit(
            active,
            skill.power,
            skill.element,
            Date.now(),
            Infinity,
            targetInRange,
            skill.id,
          );
        } else {
          this.fx(active, skill.element, aim.x, aim.y - 45, {
            skill: skill.id,
            stage: "impact",
          });
        }
      });
    } else if (skill.id === "meteor") {
      const { x, y } = aim;
      const duration = Math.round(1200 / speed);
      const round = this.resetAt;
      this.fx(member, "spell-mark", x, y, {
        radius: ART.tile * 3,
        duration,
        skill: skill.id,
        stage: "area",
      });
      this.time.once(duration, () => {
        const active = this.time.current(member.session);
        if (!active?.hp || active.zone !== zone) return;
        if (
          targetInRange &&
          (zone ? targetInRange.hp : round === this.resetAt) &&
          Math.hypot(targetInRange.x - x, targetInRange.y - y) <= ART.tile * 3
        ) {
          this.hit(
            active,
            skill.power,
            skill.element,
            Date.now(),
            Infinity,
            targetInRange,
            skill.id,
          );
        } else {
          this.fx(active, skill.element, x, y, {
            skill: skill.id,
            stage: "impact",
          });
        }
      });
    } else if (skill.id === "wall") {
      const { x, y, direction } = member;
      const round = this.resetAt;
      this.fx(member, "fire-wall", x + (dx * range) / 2, y + (dy * range) / 2, {
        radius: range / 2,
        duration: 5000,
        skill: skill.id,
        stage: "area",
        facing: direction,
      });
      if (dummy)
        for (let i = 0; i < 5; i++)
          this.time.once(i * 1000, () => {
            const active = this.time.current(member.session);
            const along = (dummy.x - x) * dx + (dummy.y - y) * dy;
            const across = (dummy.x - x) * dy - (dummy.y - y) * dx;
            if (
              active &&
              active.zone === zone &&
              (zone ? dummy.hp > 0 : round === this.resetAt) &&
              along >= 0 &&
              along <= range &&
              Math.abs(across) <= 38
            )
              this.hit(
                active,
                i ? 0.22 : skill.power,
                "burn",
                Date.now(),
                Infinity,
                dummy,
                skill.id,
              );
          });
    } else {
      this.fx(member, skill.element, member.x, member.y, {
        radius: range,
        skill: skill.id,
        stage: "area",
        facing: member.direction,
      });
      const power =
        skill.id === "vent" ? skill.power + member.heat / 80 : skill.power;
      const struck =
        power > 0 &&
        this.hit(member, power, skill.element, now, range, dummy, skill.id);
      if (!struck)
        this.fx(member, skill.element, member.x, member.y - 45, {
          skill: skill.id,
          stage: "impact",
        });
      if (skill.id === "ring" && struck && dummy?.hp) {
        const distance = Math.max(1, toDummy(member, dummy));
        const dx = (dummy.x - member.x) / distance;
        const dy = (dummy.y - member.y) / distance;
        const x = dummy.x + dx * 45;
        const y = dummy.y + dy * 45;
        if (zone ? this.field?.walkable(zone, x, y) : walkable(x, y)) {
          dummy.x = Math.round(x);
          dummy.y = Math.round(y);
        }
      }
      if (skill.id === "cleave" && struck && dummy) {
        const round = this.resetAt;
        for (let i = 1; i <= 3; i++)
          this.time.once(i * 1000, () => {
            const active = this.time.current(member.session);
            if (
              active &&
              active.zone === zone &&
              (zone ? dummy.hp > 0 : round === this.resetAt)
            )
              this.hit(active, 0.22, "burn", Date.now(), Infinity, dummy);
          });
      }
    }
    if (skill.id === "vent") member.heat = 0;
    else if (
      member.job === "Emberweaver" &&
      skill.element === "fire" &&
      now >= state.heatHotUntil
    ) {
      member.heat = Math.min(
        100,
        member.heat + (skill.id === "bolt" ? 10 : 18),
      );
      if (member.heat === 100) {
        state.heatHotUntil = now + 5000;
        state.heatLockedUntil = now + 8000;
        member.heat = 0;
        this.fx(member, "overheat");
      }
    }
  }

  tick(members: Fighter[], now = Date.now()) {
    if (!this.dummy.hp && now >= this.resetAt) {
      this.dummy.hp = this.dummy.maxHp;
      this.dummy.x = TRAINING.x;
      this.dummy.y = TRAINING.y;
      this.attackAt = now + 900;
    }
    for (const member of members) {
      const state = this.controls.get(member.session);
      if (!state) continue;
      if (!member.hp) {
        if (!state.respawnAt || now < state.respawnAt) continue;
        state.respawnAt = 0;
        member.hp = member.maxHp;
        member.mana = member.maxMana;
        member.stamina = BALANCE.stamina.max;
        member.heat = member.resolve = member.shield = 0;
        member.guarding = false;
        member.protectedUntil = now + BALANCE.progression.protectionMs;
        member.pose = "idle";
        this.field?.respawn(member);
        this.fx(member, "protected", member.x, member.y, {
          duration: BALANCE.progression.protectionMs,
        });
      }
      if (now - state.staminaAt >= BALANCE.stamina.regenDelayMs) {
        member.stamina = Math.min(
          BALANCE.stamina.max,
          member.stamina + BALANCE.stamina.regen * stepClock,
        );
      }
      member.mana = Math.min(member.maxMana, member.mana + 3 * stepClock);
      if (member.guarding) {
        member.resolve = Math.max(0, member.resolve - 8 * stepClock);
        if (!member.resolve) member.guarding = false;
      }
    }
    const nearby = members.filter(
      (member) =>
        !member.zone &&
        toDummy(member, this.dummy) < ART.tile * 1.9 &&
        member.hp > 0,
    );
    const target =
      (now < this.dummy.tauntedUntil
        ? nearby.find((member) => member.session === this.focus)
        : undefined) ?? nearby[0];
    if (
      !target ||
      !this.dummy.hp ||
      now < this.attackAt ||
      now < this.dummy.stunUntil
    )
      return;
    this.attackAt = now + 2700;
    const marker = { x: this.dummy.x, y: this.dummy.y, radius: ART.tile * 1.9 };
    this.fx(target, "telegraph", marker.x, marker.y, {
      radius: marker.radius,
      duration: 600,
    });
    this.time.once(600, () => {
      const live = this.time.current(target.session);
      const state = live && this.controls.get(live.session);
      if (
        !live ||
        live.zone ||
        !state ||
        !this.dummy.hp ||
        !insideTelegraph(live, marker) ||
        Date.now() < state.dodgeUntil ||
        Date.now() < this.dummy.stunUntil
      )
        return;
      this.receive(live, 17, marker.x, marker.y);
    });
  }

  receive(
    live: Fighter,
    force: number,
    x: number,
    y: number,
    now = Date.now(),
    magic = false,
  ) {
    const state = this.controls.get(live.session);
    if (
      !state ||
      !live.hp ||
      now < Math.max(state.dodgeUntil, live.protectedUntil ?? 0)
    )
      return false;
    const stats = statsFor(live);
    if (stats.dodge && this.random() < stats.dodge) {
      this.fx(live, "evade", live.x, live.y - 70);
      return false;
    }
    force = damage(force, 1, magic ? stats.magicDefense : stats.defense, 0.5);
    const [dx, dy] = FACING_VECTOR[live.direction];
    const facing = (x - live.x) * dx + (y - live.y) * dy > 0;
    let amount = live.guarding && facing ? Math.round(force * 0.4) : force;
    if (live.job === "Lanternguard") {
      if (live.hp < 0.3 * live.maxHp) amount = Math.round(amount * 0.8);
      live.resolve = Math.min(100, live.resolve + 12);
    }
    const absorbed = Math.min(live.shield, amount);
    live.shield -= absorbed;
    live.hp = Math.max(0, live.hp - amount + absorbed);
    if (amount > absorbed)
      state.frozenUntil = Math.max(
        state.frozenUntil,
        now + BALANCE.combat.hitStopMs,
      );
    this.fx(live, "hurt", live.x, live.y - 56, {
      amount: amount - absorbed,
      target: live.session,
      stage: "impact",
    });
    if (
      live.job === "Lanternguard" &&
      live.hp > 0 &&
      live.hp < live.maxHp * 0.3 &&
      live.hp + amount - absorbed >= live.maxHp * 0.3
    ) {
      for (const stage of ["cast", "area", "impact"] as const)
        this.fx(
          live,
          "physical",
          live.x,
          live.y - (stage === "area" ? 0 : 56),
          { skill: "unbreakable", stage },
        );
    }
    this.pose(
      live,
      state,
      live.hp ? "hit" : "death",
      now,
      live.hp ? 190 : 1200,
    );
    if (!live.hp) {
      state.respawnAt = now + 1200;
      this.field?.died?.(live);
    }
    return true;
  }
}
