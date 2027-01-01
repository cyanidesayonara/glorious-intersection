// What the player sees over the picture: sticks, dignity, the loudspeaker, waiting cars.
import type { Step } from '../sim/routine';
import type { Shift, Pose } from '../sim/shift';
import { Lane } from './lane';
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const DEG = 180 / Math.PI, ANG: Partial<Record<Pose, [number, number]>> = { out: [180, 0], salute: [42, 138], up: [90, 90] }, NAME: Record<Pose, string> = { down: 'At rest', out: 'Out', up: 'Up', salute: 'Salute', mid: 'Unclear' };
/** What the same arm means to a driver. */
const MEANS: Record<Pose, string> = { ...NAME, down: 'Wait', out: 'Go', up: 'All stop' };
const STICKS = { outL: 'left stick, to the left', outR: 'right stick, to the right', up: 'either stick, straight up' };
const KEYS: Record<string, Record<string, string>> = {
  pad: { ...STICKS, turnL: 'LB', turnR: 'RB', swat: 'A', light: 'A', whistle: 'RT', smile: 'LT', stamp: 'X', nothing: 'B' },
  ps: { ...STICKS, turnL: 'L1', turnR: 'R1', swat: 'Cross', light: 'Cross', whistle: 'R2', smile: 'L2', stamp: 'Square', nothing: 'Circle' },
  keys: { outL: 'hold KeyA', outR: 'hold the right arrow', up: 'hold KeyW', turnL: 'KeyQ', turnR: 'KeyE', swat: 'Space', light: 'Space', whistle: 'KeyF', smile: 'KeyC', stamp: 'KeyR', nothing: 'KeyG' },
  touch: { outL: 'slide your left thumb left', outR: 'slide your right thumb right', up: 'slide a thumb up', turnL: 'the left', turnR: 'the right Turn button', swat: 'Swat', light: 'Light', whistle: 'Whistle', smile: 'the Smile button (touch again to stop)', stamp: 'Stamp', nothing: 'Nothing' },
};
const LATER = ['swat', 'whistle', 'smile'];
/** With a phone in the hands, these are things to do and not buttons to press. */
const MOVES: readonly (readonly [RegExp, string])[] = [
  [/Turn with \{turnL\} or \{turnR\}/, 'Turn yourself, phone and all,'],
  [/Press \{swat\}/, 'Flick the phone'], [/Scratch it with \{swat\}/, 'Flick the phone to scratch it'],
];
/** The routine gives the same buttons other limbs. */
const LIMB: Record<Step, string> = { arms: 'outL', legL: 'turnL', legR: 'turnR', squat: 'swat', smile: 'smile', whistle: 'whistle' }, ON_GLASS: Partial<Record<Step, string>> = { legL: 'Left leg', legR: 'Right leg', squat: 'Squat', smile: 'Smile', whistle: 'Whistle' };
const arc = (a: number, w: number) => { const p = (d: number) => `${50 + 38 * Math.cos(d / DEG)} ${50 - 38 * Math.sin(d / DEG)}`; return `M${p(a - w)}A38 38 0 0 0 ${p(a + w)}`; };
const text = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; };

/** Nought is only shown when there is none left. */
export const percent = (d: number) => String(d > 0 ? Math.max(1, Math.round(d)) : 0);

export class Hud {
  letters: Record<string, string> = {}; device = 'keys'; padStyle = 'xbox'; motion = false; private raw = ''; private speech = 0; private lane = new Lane(); private gym = false; private chips = [...document.querySelectorAll<HTMLElement>('.chip')];
  say(t: string, secs = 5) { if (t) $('speech').textContent = t; $('speaker').classList.toggle('on', !!t); this.speech = secs; }
  /** Which buttons the player has been told about. The rest stay out of sight, so that a bee is still a surprise. */
  learn(names: readonly string[]) { for (const n of LATER) document.body.classList.toggle(`knows-${n}`, names.includes(n)); }
  /** The rules on the pause screen name the key as well, except on glass, where the button says it. */
  rules() { for (const e of document.querySelectorAll<HTMLElement>('#rules [data-act]')) { const n = e.dataset.act!; e.querySelectorAll('kbd').forEach(k => k.remove()); if (this.device !== 'touch') for (const k of n === 'turn' ? ['turnL', 'turnR'] : [n]) { const b = document.createElement('kbd'); b.textContent = this.key(k); e.append(b); } } }
  hint(raw: string) { this.raw = raw; for (const n of LATER) if (raw.includes(`{${n}}`)) document.body.classList.add(`knows-${n}`); const e = $('hint'); e.hidden = !raw; e.textContent = (this.motion ? MOVES.reduce((t, [a, b]) => t.replace(a, b), raw) : raw).replace(/\{(\w+)\}/g, (_, n: string) => this.key(n)).replace(/^(.+): \1$/, '$1'); }
  private key(n: string) { const k = this.device === 'pad' && this.padStyle === 'ps' ? 'ps' : this.device; return (k === 'touch' && this.gym && { turnL: 'Left leg', turnR: 'Right leg', swat: 'Squat', smile: 'Smile' }[n]) || (KEYS[k]?.[n] ?? n).replace(/Key([A-Z])/, (c, l: string) => this.letters[c] ?? l); }
  rename(device: string, padStyle = this.padStyle, motion = this.motion) { this.device = device; this.padStyle = padStyle; this.motion = motion; this.hint(this.raw); }
  pop(t: string, bad = false) { const e = document.createElement('div'); e.className = `pop${bad ? ' bad' : ''}`; e.textContent = t; e.style.setProperty('--dx', `${(Math.random() - 0.5) * 90}px`); e.style.top = `${($('pops').childElementCount % 3) * 44}px`; $('pops').append(e); setTimeout(() => e.remove(), 1400); }
  honk(rel: number) { const c = this.chips.find(e => Number(e.dataset.rel) === rel); if (!c) return; c.classList.remove('honk'); void c.offsetWidth; c.classList.add('honk'); c.dataset.heard = '1.5'; }
  tick(dt: number) { if (this.speech > 0 && (this.speech -= dt) <= 0) $('speaker').classList.remove('on'); }
  monitor(r: { x: number; y: number; w: number; h: number } | null, full: boolean, alpha: number) { const m = $('monitor'); m.hidden = !r; if (r) { Object.assign(m.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, opacity: String(alpha) }); m.classList.toggle('full', full); } }
  /** What his body wants. Each line is only there while it matters. */
  private urges(s: Shift) {
    const line = (id: string, on: boolean, full: number, name: string, bad: boolean) => { const e = $(id); e.hidden = !on; if (!on) return; text(e.firstElementChild!, name); (e.querySelector('i') as HTMLElement).style.width = `${Math.round(full * 100)}%`; e.classList.toggle('bad', bad); };
    line('cheeks', s.mood === 'smile' || (s.smile.on && !s.routine), 1 - s.smile.tired, s.smile.gone ? 'Cheeks: resting' : s.mood === 'smile' && s.watch && !s.smile.on ? 'Smile!' : 'Cheeks', s.smile.gone || (s.mood === 'smile' && s.watch && !s.smile.on));
    line('nose', s.itch.level > 0.02, Math.min(1, s.itch.level), s.itch.level > 0.75 ? 'About to sneeze' : 'Itchy nose', s.itch.level > 0.75); line('lungs', s.breath.full < 1 && !s.routine, s.breath.full, 'Breath', false);
    $('hud').style.setProperty('--urges', String(document.querySelectorAll('.urge:not([hidden])').length));
  }
  show(s: Shift, split: boolean, dt: number) {
    if (this.gym !== s.gym) { this.gym = s.gym; document.body.classList.toggle('gym', s.gym); this.hint(this.raw); for (const [act, a, b] of [['turnL', 'Left leg', 'Turn ↶'], ['turnR', 'Right leg', 'Turn ↷'], ['swat', 'Squat', 'Swat']] as const) document.querySelector(`#acts [data-act=${act}]`)!.textContent = s.gym ? a : b; }
    document.body.classList.toggle('smiles', s.mood === 'smile' || s.gym || s.smile.on); this.lane.show(s.routine, step => this.device === 'touch' ? ON_GLASS[step] ?? '' : this.key(LIMB[step])); this.urges(s);
    document.body.classList.toggle('split', split); const bar = $('bar'); bar.style.width = `${s.dignity}%`; bar.classList.toggle('low', s.dignity < 35); text($('pct'), percent(s.dignity));
    const g = $('gaze'); g.classList.toggle('watching', s.watch); g.classList.toggle('returning', s.returning); text(g.lastElementChild!, s.watch ? 'He is looking at you' : s.returning ? 'He is about to look' : 'He is looking away');
    const clock = $('clock'), n = s.silence ?? s.busy; clock.hidden = (n === null && s.quota === null) || s.cone;
    if (n !== null) { text(clock.firstElementChild!, `0:${String(Math.ceil(n)).padStart(2, '0')}`); text(clock.lastElementChild!, s.busy !== null ? 'of looking busy remaining' : s.prop === 'cake' ? 'of being a candelabrum' : 'of silence remaining'); }
    else if (s.quota !== null) { text(clock.firstElementChild!, String(s.quota)); text(clock.lastElementChild!, s.quota === 1 ? 'car left in endless rush hour' : 'cars left in endless rush hour'); }
    [0, 1].forEach(i => {
      const e = $(i ? 'stR' : 'stL'), z = s.hintZones?.[i] ?? null, st = s.arms[i]!, a = z ? ANG[z] : undefined, dot = e.querySelector('.dot')!; e.querySelector('path')!.setAttribute('d', a ? arc(a[i]!, z === 'out' ? 31 : 25) : ''); (e.querySelector('.rest') as SVGElement).style.display = z === 'down' ? '' : 'none';
      dot.setAttribute('cx', String(50 + st.x * 38)); dot.setAttribute('cy', String(50 - st.y * 38)); dot.classList.toggle('off', !!z && st.pose !== z); text(e.nextElementSibling!, (s.ceremony ? NAME : MEANS)[st.pose]);
    });
    const murk = Math.max(s.fog, s.night * 0.6); for (const el of this.chips) {
      const rel = Number(el.dataset.rel), from = (s.heading + rel) % 4, heard = Number(el.dataset.heard ?? 0) > 0; el.dataset.heard = String(Math.max(0, Number(el.dataset.heard ?? 0) - dt)); const cars = s.traffic.cars.filter(c => c.from === from && !c.out && !c.wreck && c.d < 60 - 38 * murk), n2 = cars.length;
      el.hidden = split || rel === 0 || !(n2 || heard); text(el.firstElementChild!, !n2 ? 'A horn' : murk > 0.4 ? 'Something' : `${n2} ${n2 === 1 ? 'car' : 'cars'}${cars.some(c => c.stuck) ? ' waiting' : ''}`); el.classList.toggle('angry', Math.max(0, ...cars.map(c => c.wait)) > s.traffic.patience - 1.5);
    }
  }
}
