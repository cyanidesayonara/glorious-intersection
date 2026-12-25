// Gamepad first. Keyboard and touch drive the same two virtual sticks.
const DEAD = 0.18;
const KEYS = { left: ['KeyA', 'KeyD', 'KeyW', 'KeyS'], right: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], alt: ['KeyJ', 'KeyL', 'KeyI', 'KeyK'] };
const BUTTONS = { turnL: [4], turnR: [5], swat: [0], whistle: [7], stamp: [2], nothing: [1], start: [9], up: [12], down: [13], left: [14], right: [15] };
const KEYBUTTONS = { KeyQ: 'turnL', KeyE: 'turnR', Space: 'swat', KeyF: 'whistle', KeyR: 'stamp', KeyG: 'nothing', Enter: 'start', KeyP: 'start', Escape: 'start', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

export class Input {
  constructor() {
    this.sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    this.speed = [0, 0]; this.device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys';
    this.pressed = {}; this.held = new Set(); this.prev = {}; this.blocked = false; this.pad = null; this.padStyle = 'xbox'; this.rumbleOn = true;
    this.touch = [null, null]; this.kick = { s: 0, w: 0, until: 0 }; this.lastRumble = 0;
    addEventListener('keydown', e => {
      // Somebody typing a name needs the space bar and the arrows for that.
      if (e.target?.tagName === 'INPUT') return;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code); this.setDevice('keys');
      // Enter and Space on a focused button already click it.
      if (KEYBUTTONS[e.code] && !(document.activeElement?.tagName === 'BUTTON' && /Enter|Space/.test(e.code))) this.pressed[KEYBUTTONS[e.code]] = true;
    });
    addEventListener('keyup', e => this.held.delete(e.code));
    addEventListener('blur', () => this.held.clear());
    addEventListener('gamepadconnected', () => this.setDevice('pad'));
  }
  setDevice(d) { if (this.device !== d) { this.device = d; this.onDevice?.(d); } }

  bindTouch(zones, buttons) {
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
      raw.forEach((r, i) => {
        const x = gp.axes[i * 2], y = -gp.axes[i * 2 + 1], m = Math.hypot(x, y);
        if (m > DEAD) { const k = Math.min(1, (m - DEAD) / (0.95 - DEAD)) / m; r.x = x * k; r.y = y * k; this.setDevice('pad'); }
      });
      for (const [act, ids] of Object.entries(BUTTONS)) {
        const down = ids.some(i => gp.buttons[i]?.pressed);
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
    raw.forEach((r, i) => { const s = this.sticks[i], v = Math.hypot(r.x - s.x, r.y - s.y) / Math.max(dt, 0.001); this.speed[i] += (v - this.speed[i]) * Math.min(1, dt * 14); s.x = r.x; s.y = r.y; });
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
