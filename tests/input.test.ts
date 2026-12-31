import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Input } from '../src/app/input.js';
import { NOTHING } from '../src/app/rumble';

type Key = { code: string; key?: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; target?: { tagName: string } };
const LINUX = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Firefox/140.0';
let on: Record<string, ((e: unknown) => void)[]>, pads: unknown[];
const fire = (type: string, e: Key) => { for (const f of on[type] ?? []) f({ preventDefault() {}, repeat: false, ...e }); };
const pad = (axes: number[], over: object = {}) => ({ index: 0, id: 'Pretend pad', connected: true, mapping: 'standard', axes, buttons: Array.from({ length: 17 }, () => ({ pressed: false })), ...over });
const run = (i: Input, n = 30) => { for (let k = 0; k < n; k++) i.update(1 / 60); };
function setup(agent = 'Windows', keyboard?: object) { vi.stubGlobal('navigator', { userAgent: agent, getGamepads: () => pads, keyboard }); return new Input(); }
beforeEach(() => { on = {}; pads = []; vi.stubGlobal('addEventListener', (t: string, f: (e: unknown) => void) => { (on[t] ??= []).push(f); }); vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.stubGlobal('document', { activeElement: null }); });

describe('the keyboard', () => {
  it('leaves the browser its shortcuts, and no arm stuck after one', () => {
    const i = setup(); fire('keydown', { code: 'KeyF', ctrlKey: true }); expect(i.take('whistle')).toBe(false);
    fire('keydown', { code: 'KeyA', key: 'a' }); run(i); expect(i.sticks[0]!.x).toBeLessThan(-0.9);
    fire('keydown', { code: 'MetaLeft', metaKey: true }); fire('keydown', { code: 'KeyD', key: 'd', metaKey: true }); run(i); expect(i.sticks[0]!.x).toBeCloseTo(0, 1);
  });
  it('knows what is printed on the keys', async () => {
    const told: string[] = [], i = setup('Windows', { getLayoutMap: () => Promise.resolve(new Map([['KeyW', 'z'], ['KeyA', 'q'], ['KeyF', 'f'], ['KeyG', 'п']])) }); Object.assign(i, { onDevice: (d: string) => told.push(d) }); await Promise.resolve(); await Promise.resolve();
    expect(i.letters).toEqual({ KeyW: 'Z', KeyA: 'Q', KeyF: 'F' }); expect(told.length).toBe(1);
  });
  it('presses a button once, however long Enter is held', () => { setup(); let stopped = 0; for (const repeat of [false, true, true]) for (const f of on.keydown!) f({ code: 'Enter', key: 'Enter', repeat, preventDefault: () => { stopped++; } }); expect(stopped).toBe(2); });
  it('learns the letters by itself where the browser does not tell', () => { const i = setup(); fire('keydown', { code: 'KeyW', key: 'z' }); expect(i.letters).toEqual({ KeyW: 'Z' }); });
  it('lets a name be typed, but Escape still leads out of it', () => { const i = setup(), target = { tagName: 'INPUT' }; fire('keydown', { code: 'KeyF', key: 'f', target }); expect(i.take('whistle')).toBe(false); fire('keydown', { code: 'Escape', target }); expect(i.take('back')).toBe(true); });
});
describe('controllers', () => {
  it('work as before when the browser knows them', () => { const i = setup(); pads = [pad([0, 0, 0, 0])]; run(i, 2); pads = [pad([-1, 0, 0, -1])]; run(i, 2); expect(i.device).toBe('pad'); expect(i.sticks[0]!.x).toBeCloseTo(-1); expect(i.sticks[1]!.y).toBeCloseTo(1); });
  it('that lean by themselves do not take over from the keyboard', () => {
    const i = setup(); pads = [pad([0.3, 0, 0, 0])]; fire('keydown', { code: 'ArrowRight' }); run(i); expect(i.device).toBe('keys'); expect(i.sticks[1]!.x).toBeGreaterThan(0.9);
    pads = [pad([0.9, 0, 0, 0])]; run(i, 1); expect(i.device).toBe('pad');
  });
  it('with a trigger where a stick should be do not raise an arm', () => { const i = setup(); pads = [pad([0, 0, -1, 0], { mapping: '' })]; run(i); expect(i.device).toBe('keys'); expect(i.sticks[1]!.x).toBe(0); });
  it('are read in the order Linux gives them', () => {
    const i = setup(LINUX), raw = { mapping: '', id: '045e-028e-Microsoft X-Box 360 pad' }; pads = [pad([0, 0, -1, 0, 0, -1, 0, 0], raw)]; run(i); expect(i.device).toBe('keys');
    pads = [pad([0, 0, -1, 1, 0, 1, 0, -1], raw)]; run(i, 1); expect(i.sticks[1]!.x).toBeCloseTo(1); expect(i.take('whistle')).toBe(true); expect(i.take('up')).toBe(true); expect(i.take('left')).toBe(false);
  });
});
describe('how sudden a movement is', () => {
  // What a bee makes of a key press, as in src/sim/bee.ts, on slow and fast screens.
  const upset = (fps: number) => { const i = setup(); let anger = 0; fire('keydown', { code: 'KeyA', key: 'a' }); for (let k = 0; k < fps; k++) { i.update(1 / fps); anger += Math.min(6, Math.max(0, i.speed[0]! - 1.5)) / fps; } return anger; };
  it('does not depend on how fast the pictures come', () => { const usual = upset(60); for (const fps of [20, 30, 144, 240]) expect(Math.abs(upset(fps) / usual - 1), `${fps} a second`).toBeLessThan(0.08); });
});
describe('a smile', () => {
  const button = (value: number) => Array.from({ length: 17 }, (_, k) => ({ pressed: k === 6 && value > 0.5, value: k === 6 ? value : 0 }));
  it('is as wide as the trigger is deep, and all there on a key', () => { const i = setup(); pads = [pad([0, 0, 0, 0], { buttons: button(0.6) })]; run(i, 1); expect(i.smile).toBeCloseTo(0.6); expect(i.device).toBe('pad'); pads = []; run(i, 1); expect(i.smile).toBe(0); fire('keydown', { code: 'KeyC', key: 'c' }); run(i, 1); expect(i.smile).toBe(1); });
  it('is not worn by a Linux trigger that nobody touches', () => { const i = setup(LINUX), raw = { mapping: '', id: 'x360' }; for (const rest of [0, -1]) { pads = [pad([0, 0, rest, 0, 0, rest, 0, 0], raw)]; run(i, 2); expect(i.smile).toBe(0); } pads = [pad([0, 0, 0.8, 0, 0, -1, 0, 0], raw)]; run(i, 1); expect(i.smile).toBeCloseTo(0.8); });
});
describe('rumble', () => {
  const calls: [string, Record<string, number>][] = [], motor = (effects: string[]) => ({ effects, playEffect: (k: string, o: Record<string, number>) => { calls.push([k, o]); return Promise.resolve(); }, reset: () => Promise.resolve() });
  const buzz = (effects: string[]) => { calls.length = 0; const i = setup(); vi.stubGlobal('performance', { now: () => 5000 }); pads = [pad([0, 0, 0, 0], { vibrationActuator: motor(effects), buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: k === 7, value: k === 7 ? 1 : 0 })) })]; run(i, 2); i.bump('whistle'); i.rumble(NOTHING); vi.unstubAllGlobals(); return calls[0]!; };
  it('uses the triggers where there are motors in them', () => { const [k, o] = buzz(['dual-rumble', 'trigger-rumble']); expect(k).toBe('trigger-rumble'); expect(o.rightTrigger).toBeCloseTo(0.9); });
  it('puts it in the grips where there are none', () => { const [k, o] = buzz(['dual-rumble']); expect(k).toBe('dual-rumble'); expect(o.weakMagnitude).toBeGreaterThan(0.4); expect(o.rightTrigger).toBeUndefined(); });
});
