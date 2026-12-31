// What a body wants while its owner stands to attention: a rest for the cheeks, a scratch of the nose, a breath for the whistle.
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Wide enough to be seen from a plinth. */
export const SMILING = 0.4;
const CHEEKS = 17, REST = 3.2;

/** A smile that is held by muscles. Always long enough for his longest look, never for two. */
export class Smile {
  /** How wide it is, and how tired the cheeks are. 0 to 1. */ width = 0; tired = 0; /** They gave up and must recover first. */ gone = false;
  update(dt: number, wanted: number) {
    const on = !this.gone && wanted > 0.1; this.width += ((on ? wanted : 0) - this.width) * (1 - Math.exp(-dt * 11)); this.tired = clamp(this.tired + dt * (on && wanted > SMILING ? 1 / CHEEKS : -1 / REST), 0, 1);
    if (this.tired >= 1) this.gone = true; else if (this.tired < 0.45) this.gone = false;
  }
  get on() { return this.width > SMILING; }
}

/** The nose. It grows until it is scratched or lets go by itself. */
export class Itch {
  level = 0; /** Itching today at all. */ on = false; private wait = 3; private chance = 0; private slow = 12;
  constructor(private random: () => number, private sneeze: () => void) {}
  start(wait = 3, slow = 12) { this.on = true; this.level = 0; this.wait = wait; this.slow = slow; }
  stop() { this.on = false; this.level = 0; }
  /** True if there was something to scratch. */
  scratch() { if (this.level <= 0) return false; this.calm(); return true; }
  private calm() { this.level = 0; this.chance = 0; this.wait = 6 + this.random() * 6; }
  /** `free` means nobody would see a hand at the nose. */
  update(dt: number, free: boolean) {
    if (!this.on) return; if (this.wait > 0) { this.wait -= dt; return; }
    // Nobody has to sneeze who was never given the time to scratch.
    this.chance += free ? dt : 0; this.level = Math.min(this.level + dt / this.slow, this.chance > 1.6 ? 2 : 0.88); if (this.level >= 1) { this.calm(); this.sneeze(); }
  }
}

/** One lungful, one blow. */
export class Breath {
  full = 1; private slow: number; constructor(level: number) { this.slow = 6 + 5 * level; }
  update(dt: number) { this.full = Math.min(1, this.full + dt / this.slow); }
  blow() { if (this.full < 1) return false; this.full = 0; return true; }
}
