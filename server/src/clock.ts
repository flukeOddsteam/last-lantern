import {
  CYCLE_SECONDS,
  PHASE_START,
  type LightPhase,
} from "@last-lantern/shared";

export class WorldClock {
  constructor(private offset = 0) {}
  read(now = Date.now()) {
    const elapsed = Math.floor((now + this.offset) / 1000);
    return ((elapsed % CYCLE_SECONDS) + CYCLE_SECONDS) % CYCLE_SECONDS;
  }
  set(phase: LightPhase, now = Date.now()) {
    this.offset = PHASE_START[phase] * 1000 - now;
  }
}

export const worldClock = new WorldClock();
