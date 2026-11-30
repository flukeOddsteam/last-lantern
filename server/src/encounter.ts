import {
  ART,
  BALANCE,
  FACING_VECTOR,
  SKILLS,
  TRAINING,
  combatStats,
  damage,
  walkable,
  type CombatFacing,
  type Job,
} from "@last-lantern/shared";

type Fighter = {
  session: string;
  job: Job;
  level: number;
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
type Dummy = {
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  stunUntil: number;
  tauntedUntil: number;
};
type Event = {
  owner: string;
  kind: string;
  x: number;
  y: number;
  amount?: number;
  radius?: number;
  duration?: number;
  slot?: number;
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
};
const statsFor = (member: Fighter) => combatStats(member.job, member.level);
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
    });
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
    this.time.emit({ owner: member.session, kind, x, y, ...extra });
  }

  private hit(
    member: Fighter,
    power: number,
    element: string,
    now: number,
    range: number,
  ) {
    if (this.dummy.hp <= 0 || toDummy(member, this.dummy) > range) return false;
    const state = this.controls.get(member.session);
    if (!state || !member.hp) return false;
    const stats = statsFor(member);
    const bonus = now < state.heatHotUntil ? 0.3 : 0;
    const amount = Math.min(
      this.dummy.hp,
      damage(
        member.job === "Emberweaver" ? stats.magic : stats.physical,
        power,
        BALANCE.combat.trainingDefense,
        this.random(),
        bonus,
      ),
    );
    this.dummy.hp -= amount;
    state.frozenUntil = now + BALANCE.combat.hitStopMs;
    this.fx(member, element, this.dummy.x, this.dummy.y - 50, { amount });
    if (!this.dummy.hp) {
      this.resetAt = now + 2500;
      this.fx(member, "defeated", this.dummy.x, this.dummy.y);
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
        !walkable(x, y) ||
        Math.hypot(x - this.dummy.x, y - this.dummy.y) < 24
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
      this.dash(member, ART.tile * 1.1);
      return;
    }

    if (now < state.globalAt) return;
    if (action === "basic") {
      if (now < state.basicAt) return;
      const { comboResetMs, comboDelayMs, comboPower } = BALANCE.combat;
      state.combo =
        !state.lastBasic || now - state.lastBasic > comboResetMs
          ? 0
          : (state.combo + 1) % comboPower.length;
      state.lastBasic = now;
      state.basicAt = now + comboDelayMs;
      state.globalAt = now + 100;
      this.pose(member, state, `attack_${state.combo + 1}`, now, 300);
      this.fx(member, member.job === "Emberweaver" ? "magic" : "slash");
      this.hit(
        member,
        comboPower[state.combo],
        member.job === "Emberweaver" ? "fire" : "physical",
        now,
        ART.tile * (member.job === "Emberweaver" ? 5 : 1.7),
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
      360,
    );

    if (skill.id === "blink" || skill.id === "bash")
      this.dash(member, skill.range * ART.tile);
    if (
      skill.id === "taunt" &&
      toDummy(member, this.dummy) <= skill.range * ART.tile
    ) {
      this.dummy.tauntedUntil = now + 4000;
      this.focus = member.session;
    }
    if (skill.id === "bulwark")
      member.guarding = !member.guarding && member.resolve > 0;
    if (skill.id === "guardian")
      for (const ally of this.time.players()) {
        if (
          Math.hypot(ally.x - member.x, ally.y - member.y) <=
          skill.range * ART.tile
        )
          ally.shield = Math.max(ally.shield, Math.round(ally.maxHp * 0.15));
      }
    if (skill.id === "bash" && toDummy(member, this.dummy) <= 2 * ART.tile)
      this.dummy.stunUntil = now + 1000;

    const range = Math.max(ART.tile, skill.range * ART.tile);
    if (skill.id === "meteor") {
      if (toDummy(member, this.dummy) <= range) {
        const { x, y } = this.dummy;
        const round = this.resetAt;
        this.fx(member, "spell-mark", x, y, {
          radius: ART.tile * 3,
          duration: 1200,
        });
        this.time.once(1200, () => {
          const active = this.time.current(member.session);
          if (
            active &&
            round === this.resetAt &&
            Math.hypot(this.dummy.x - x, this.dummy.y - y) <= ART.tile * 3
          )
            this.hit(active, skill.power, skill.element, Date.now(), Infinity);
        });
      }
    } else if (skill.id === "wall") {
      const { x, y, direction } = member;
      const [dx, dy] = FACING_VECTOR[direction];
      const round = this.resetAt;
      this.fx(member, "fire-wall", x + (dx * range) / 2, y + (dy * range) / 2, {
        radius: range / 2,
        duration: 5000,
      });
      for (let i = 0; i < 5; i++)
        this.time.once(i * 1000, () => {
          const active = this.time.current(member.session);
          const along = (this.dummy.x - x) * dx + (this.dummy.y - y) * dy;
          const across = (this.dummy.x - x) * dy - (this.dummy.y - y) * dx;
          if (
            active &&
            round === this.resetAt &&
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
            );
        });
    } else if (skill.power) {
      const power =
        skill.id === "vent" ? skill.power + member.heat / 80 : skill.power;
      const struck = this.hit(member, power, skill.element, now, range);
      if (skill.id === "ring" && struck && this.dummy.hp) {
        const distance = Math.max(1, toDummy(member, this.dummy));
        const dx = (this.dummy.x - member.x) / distance;
        const dy = (this.dummy.y - member.y) / distance;
        const x = this.dummy.x + dx * 45;
        const y = this.dummy.y + dy * 45;
        if (walkable(x, y)) {
          this.dummy.x = Math.round(x);
          this.dummy.y = Math.round(y);
        }
      }
      if (skill.id === "cleave" && struck) {
        const round = this.resetAt;
        for (let i = 1; i <= 3; i++)
          this.time.once(i * 1000, () => {
            const active = this.time.current(member.session);
            if (active && round === this.resetAt)
              this.hit(active, 0.22, "burn", Date.now(), Infinity);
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
    this.fx(member, skill.element, member.x, member.y - 30, {
      radius: Math.min(ART.tile * 2, range),
    });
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
      (member) => toDummy(member, this.dummy) < ART.tile * 1.9 && member.hp > 0,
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
    this.fx(target, "telegraph", this.dummy.x, this.dummy.y, {
      radius: ART.tile * 1.9,
      duration: 600,
    });
    this.time.once(600, () => {
      const live = this.time.current(target.session);
      const state = live && this.controls.get(live.session);
      if (
        !live ||
        !state ||
        !this.dummy.hp ||
        toDummy(live, this.dummy) > ART.tile * 1.9 ||
        Date.now() < state.dodgeUntil ||
        Date.now() < this.dummy.stunUntil
      )
        return;
      const [dx, dy] = FACING_VECTOR[live.direction];
      const facingDummy =
        (this.dummy.x - live.x) * dx + (this.dummy.y - live.y) * dy > 0;
      let amount = live.guarding && facingDummy ? 7 : 17;
      if (live.job === "Lanternguard") {
        if (live.hp < 0.3 * live.maxHp) amount = Math.round(amount * 0.8);
        live.resolve = Math.min(100, live.resolve + 12);
      }
      const absorbed = Math.min(live.shield, amount);
      live.shield -= absorbed;
      live.hp = Math.max(0, live.hp - amount + absorbed);
      this.fx(live, "hurt", live.x, live.y - 56, { amount: amount - absorbed });
      this.pose(
        live,
        state,
        live.hp ? "hit" : "death",
        Date.now(),
        live.hp ? 190 : 1200,
      );
      if (!live.hp)
        this.time.once(1200, () => {
          const current = this.time.current(live.session);
          if (!current) return;
          current.hp = current.maxHp;
          current.mana = current.maxMana;
          current.x = TRAINING.x - ART.tile * 4;
          current.y = TRAINING.y;
          current.pose = "idle";
        });
    });
  }
}
