import { PATTERNS, Rumble } from './rumble';
// Gamepad first. Keyboard and touch drive the same two virtual sticks.
const DEAD = 0.18;
const KEYS = { left: ['KeyA', 'KeyD', 'KeyW', 'KeyS'], right: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], alt: ['KeyJ', 'KeyL', 'KeyI', 'KeyK'] };
/** Held, not pressed. Three neighbors, so that whichever finger is free can smile. */
const SMILE = ['KeyC', 'KeyX', 'KeyV'];
const BUTTONS = { turnL: [4], turnR: [5], swat: [0], whistle: [7], stamp: [2], nothing: [1], start: [9], up: [12], down: [13], left: [14], right: [15] };
const KEYBUTTONS = { KeyQ: 'turnL', KeyE: 'turnR', Space: 'swat', KeyF: 'whistle', KeyR: 'stamp', KeyG: 'nothing', Enter: 'start', KeyP: 'start', Escape: 'start', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const PLAIN = { axes: [0, 1, 2, 3], buttons: BUTTONS };
/** Browsers on Linux may hand over a controller as the system numbers it: triggers among the sticks, and the cross as two more axes. */
export function layout(gp, agent) {
  if (gp.mapping === 'standard' || gp.axes.length < 6 || !/Linux/.test(agent) || /Android/.test(agent)) return PLAIN;
  return /054c|sony|playstation|dualshock|dualsense/i.test(gp.id) ? { axes: [0, 1, 3, 4], buttons: { ...BUTTONS, stamp: [3] }, grin: 2, cross: 6 } : { axes: [0, 1, 3, 4], buttons: { ...BUTTONS, start: [7], whistle: [] }, trigger: 5, grin: 2, cross: 6 };
}

export class Input {
  constructor() {
    this.sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    this.speed = [0, 0]; this.device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys';
    this.pressed = {}; this.held = new Set(); this.prev = {}; this.blocked = false; this.pad = null; this.padStyle = 'xbox'; this.rumbleOn = true;
    this.letters = {}; this.padId = ''; this.stuck = []; this.rest = null; this.touch = [null, null]; this.lastRumble = 0; this.hands = new Rumble(); /** How wide a smile is wanted, 0 to 1. On a trigger it can be anything between. */ this.smile = 0; this.grin = false;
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
    // Both thumbs are busy being arms, so on glass a smile stays until it is taken off again.
    buttons.forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); if (b.dataset.act === 'smile') this.grin = !this.grin; else this.pressed[b.dataset.act] = true; }));
  }

  update(dt) {
    let gp = null, grin = 0;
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
      grin = this.trigger(gp, how); if (grin > 0.3) this.setDevice('pad');
      for (const [act, ids] of Object.entries(how.buttons)) {
        const down = ids.some(i => gp.buttons[i]?.pressed) || !!hat[act] || (act === 'whistle' && !!how.trigger && gp.axes[how.trigger] > 0.2);
        if (down && !this.prev[act]) { this.pressed[act] = true; this.setDevice('pad'); }
        this.prev[act] = down;
      }
    }
    this.smile = Math.max(grin, this.grin && this.device === 'touch' ? 1 : 0, SMILE.some(k => this.held.has(k)) ? 1 : 0);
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
  /** The trigger that smiles. On Linux it is an axis that rests at -1, and at 0 until it is first touched. */
  trigger(gp, how) { if (how.grin === undefined) return gp.buttons[6]?.value ?? (gp.buttons[6]?.pressed ? 1 : 0); const v = gp.axes[how.grin] || 0; return v > 0.05 ? v : 0; }
  take(act) { const p = this.pressed[act]; this.pressed[act] = false; return !!p; }
  clear() { this.pressed = {}; this.grin = false; this.hands.stop(); }

  /** Something happened. A controller feels it in the next slice, a phone at once. */
  bump(kind, side = 0) {
    this.hands.play(kind, performance.now(), side); const buzz = PATTERNS[kind].phone; if (this.device !== 'touch' || !this.rumbleOn || !buzz) return;
    try { if (navigator.vibrate?.(buzz)) this.onBuzz?.(buzz.reduce((a, b) => a + b, 0) / 1000); } catch {}
  }
  // Called every frame. Sent in short overlapping slices, because a new effect always ends the one before.
  rumble(feel) {
    const n = performance.now(); if (n - this.lastRumble < 50) return; this.lastRumble = n; this.hands.feel = feel; const f = this.hands.at(n);
    if (!this.rumbleOn || !this.pad || this.device !== 'pad') return;
    const a = this.pad.vibrationActuator, triggers = this.canFeelTriggers; let [heavy, light, left, right] = f;
    // Without motors in the triggers, what belongs there is felt in the grips instead, more quietly.
    if (!triggers) { light = Math.max(light, left * 0.45, right * 0.5); left = right = 0; }
    if (heavy + light + left + right < 0.02) { if (this.shaking) { this.shaking = false; a?.reset?.()?.catch?.(() => {}); } return; }
    this.shaking = true; const effect = { startDelay: 0, duration: 120, strongMagnitude: heavy, weakMagnitude: light };
    try {
      if (a?.playEffect) a.playEffect(triggers ? 'trigger-rumble' : 'dual-rumble', triggers ? { ...effect, leftTrigger: left, rightTrigger: right } : effect)?.catch?.(() => { if (triggers) this.noTriggers = true; });
      else this.pad.hapticActuators?.[0]?.pulse?.(Math.max(heavy, light), 120);
    } catch {}
  }
  get canFeelTriggers() { return !this.noTriggers && !!this.pad?.vibrationActuator?.effects?.includes?.('trigger-rumble'); }
  get canRumble() { return !!(this.pad?.vibrationActuator || this.pad?.hapticActuators?.length); }
}
