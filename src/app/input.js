// Gamepad first. Keyboard and touch drive the same two virtual sticks.
const DEAD = 0.18;
const KEYS = { left: ['KeyA', 'KeyD', 'KeyW', 'KeyS'], right: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], alt: ['KeyJ', 'KeyL', 'KeyI', 'KeyK'] };
const BUTTONS = { turnL: [4], turnR: [5], swat: [0], whistle: [7], stamp: [2], nothing: [1], start: [9], up: [12], down: [13], left: [14], right: [15] };
const KEYBUTTONS = { KeyQ: 'turnL', KeyE: 'turnR', Space: 'swat', KeyF: 'whistle', KeyR: 'stamp', KeyG: 'nothing', Enter: 'start', KeyP: 'start', Escape: 'start', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const PLAIN = { axes: [0, 1, 2, 3], buttons: BUTTONS };
/** Browsers on Linux may hand over a controller as the system numbers it: triggers among the sticks, and the cross as two more axes. */
export function layout(gp, agent) {
  if (gp.mapping === 'standard' || gp.axes.length < 6 || !/Linux/.test(agent) || /Android/.test(agent)) return PLAIN;
  return /054c|sony|playstation|dualshock|dualsense/i.test(gp.id) ? { axes: [0, 1, 3, 4], buttons: { ...BUTTONS, stamp: [3] }, cross: 6 } : { axes: [0, 1, 3, 4], buttons: { ...BUTTONS, start: [7], whistle: [] }, trigger: 5, cross: 6 };
}

export class Input {
  constructor() {
    this.sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    this.speed = [0, 0]; this.device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys';
    this.pressed = {}; this.held = new Set(); this.prev = {}; this.blocked = false; this.pad = null; this.padStyle = 'xbox'; this.rumbleOn = true;
    this.letters = {}; this.padId = ''; this.stuck = []; this.rest = null; this.touch = [null, null]; this.kick = { s: 0, w: 0, until: 0 }; this.lastRumble = 0;
    addEventListener('keydown', e => {
      // Somebody typing a name needs the space bar and the arrows for that.
      if (e.target?.tagName === 'INPUT' && e.code !== 'Escape') return;
      // With Ctrl or Cmd down the keys belong to the browser, and a Mac never tells when they are let go.
      if (e.ctrlKey || e.metaKey || e.altKey) { this.held.clear(); return; }
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      // A key held down presses a button once, not all the way through the letter and into the next shift.
      if (e.repeat) { if (e.code === 'Enter' || e.code === 'NumpadEnter') e.preventDefault(); return; }
      this.held.add(e.code); if (this.learn(e.code, e.key)) this.onDevice?.(this.device); this.setDevice('keys');
      // Enter and Space on a focused button already click it.
      if (KEYBUTTONS[e.code] && !(document.activeElement?.tagName === 'BUTTON' && /Enter|Space/.test(e.code))) this.pressed[KEYBUTTONS[e.code]] = true;
      if (e.code === 'Escape') this.pressed.back = true;
    });
    addEventListener('keyup', e => this.held.delete(e.code));
    addEventListener('blur', () => this.held.clear());
    addEventListener('gamepadconnected', () => this.setDevice('pad'));
    // Keys are chosen by place, so a French keyboard has other letters on them. Chrome and Edge tell; elsewhere they are learned as they are pressed.
    navigator.keyboard?.getLayoutMap?.().then(m => { let n = false; for (const [code, key] of m) n = this.learn(code, key) || n; if (n) this.onDevice?.(this.device); }).catch(() => {});
  }
  /** Remembers what is printed on a key. True if that is news. */
  learn(code, key) { if (!/^Key[A-Z]$/.test(code) || !/^[a-z]$/i.test(key ?? '')) return false; const k = key.toUpperCase(), news = (this.letters[code] ?? code[3]) !== k; this.letters[code] = k; return news; }
  setDevice(d) { if (this.device !== d) { this.device = d; if (d !== 'pad') this.rest = null; this.onDevice?.(d); } }
  /** The two sticks. An axis that starts at its end is a trigger or broken, and counts for nothing until it has been near the middle. */
  axes(gp, map) {
    const id = `${gp.index} ${gp.id}`; if (id !== this.padId) { this.padId = id; this.stuck = map.map(a => Math.abs(gp.axes[a]) > 0.9); this.rest = null; }
    const v = map.map((a, i) => { const x = gp.axes[a] || 0; if (Math.abs(x) < 0.5) this.stuck[i] = false; return this.stuck[i] ? 0 : x; });
    this.rest ??= v; return v;
  }

  bindTouch(zones, buttons) {
    // A thumb that rests is saluting, not asking for a menu.
    for (const e of [...zones, ...buttons]) e.addEventListener('contextmenu', m => m.preventDefault());
    zones.forEach((z, i) => {
      z.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; this.setDevice('touch'); z.setPointerCapture(e.pointerId); this.touch[i] = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }; });
      z.addEventListener('pointermove', e => { const t = this.touch[i]; if (t?.id !== e.pointerId) return; let x = (e.clientX - t.ox) / 52, y = -(e.clientY - t.oy) / 52; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } t.x = x; t.y = y; });
      const end = e => { if (this.touch[i]?.id === e.pointerId) this.touch[i] = null; };
      z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
    });
    buttons.forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); this.pressed[b.dataset.act] = true; }));
  }

  update(dt) {
    let gp = null;
    try { const all = [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected && p.axes.length >= 4); gp = all.find(p => p.mapping === 'standard') || all[0] || null; }
    catch { this.blocked = true; }
    this.pad = gp;
    const style = /dualsense|dualshock|playstation|sony|054c/i.test(gp?.id || '') ? 'ps' : 'xbox';
    if (style !== this.padStyle) { this.padStyle = style; this.onDevice?.(this.device); }
    const raw = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    if (gp) {
      const how = layout(gp, navigator.userAgent), v = this.axes(gp, how.axes), hat = how.cross ? { left: gp.axes[how.cross] < -0.5, right: gp.axes[how.cross] > 0.5, up: gp.axes[how.cross + 1] < -0.5, down: gp.axes[how.cross + 1] > 0.5 } : {};
      raw.forEach((r, i) => {
        const x = v[i * 2], y = -v[i * 2 + 1], m = Math.hypot(x, y);
        if (m > DEAD) { const k = Math.min(1, (m - DEAD) / (0.95 - DEAD)) / m; r.x = x * k; r.y = y * k; }
      });
      // A worn stick that leans by itself must not take over from the keyboard.
      if (v.some((x, i) => Math.abs(x - this.rest[i]) > 0.25)) this.setDevice('pad');
      for (const [act, ids] of Object.entries(how.buttons)) {
        const down = ids.some(i => gp.buttons[i]?.pressed) || !!hat[act] || (act === 'whistle' && !!how.trigger && gp.axes[how.trigger] > 0.2);
        if (down && !this.prev[act]) { this.pressed[act] = true; this.setDevice('pad'); }
        this.prev[act] = down;
      }
    }
    if (this.device !== 'pad') raw.forEach((r, i) => {
      const t = this.touch[i];
      if (t) { r.x = t.x; r.y = t.y; return; }
      const sets = i ? [KEYS.right, KEYS.alt] : [KEYS.left], on = k => sets.some(s => this.held.has(s[k]));
      let x = on(1) - on(0), y = on(2) - on(3); const m = Math.hypot(x, y) || 1;
      const s = this.sticks[i], k = 1 - Math.exp(-dt * 15);
      r.x = s.x + (x / m - s.x) * k; r.y = s.y + (y / m - s.y) * k;
    });
    raw.forEach((r, i) => { const s = this.sticks[i], v = Math.hypot(r.x - s.x, r.y - s.y) / Math.max(dt, 0.001); this.speed[i] += (v - this.speed[i]) * (1 - Math.exp(-dt * 16)); s.x = r.x; s.y = r.y; });
  }
  take(act) { const p = this.pressed[act]; this.pressed[act] = false; return !!p; }
  clear() { this.pressed = {}; }

  bump(strong, weak, ms) { const n = performance.now(); if (n > this.kick.until || strong >= this.kick.s) this.kick = { s: strong, w: weak, until: n + ms }; const buzz = Math.min(200, ms * strong); if (this.device === 'touch' && this.rumbleOn && buzz) try { if (navigator.vibrate?.(buzz)) this.onBuzz?.(buzz / 1000); } catch {} }
  // Called every frame with the continuous rumble; sent in short overlapping slices.
  rumble(strong, weak) {
    const n = performance.now(); if (n - this.lastRumble < 70) return; this.lastRumble = n;
    if (n < this.kick.until) { strong = Math.max(strong, this.kick.s); weak = Math.max(weak, this.kick.w); }
    if (!this.rumbleOn || !this.pad || this.device !== 'pad') return;
    strong = Math.min(1, strong); weak = Math.min(1, weak);
    if (strong + weak < 0.02) { if (this.shaking) { this.shaking = false; this.pad.vibrationActuator?.reset?.()?.catch?.(() => {}); } return; }
    this.shaking = true;
    const a = this.pad.vibrationActuator;
    try {
      if (a?.playEffect) a.playEffect('dual-rumble', { startDelay: 0, duration: 130, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {});
      else this.pad.hapticActuators?.[0]?.pulse?.(Math.max(strong, weak), 130);
    } catch {}
  }
  get canRumble() { return !!(this.pad?.vibrationActuator || this.pad?.hapticActuators?.length); }
}
