// The working week. Each day is a script; the rules live in sim/shift.ts.
import type { Script, Shift } from '../sim/shift';
import { NAMES } from './names';

export interface Day { id: string; weekday: string; title: string; order: string; script: (s: Shift) => Script }
const cleared = (s: Shift) => () => s.traffic.done;

function* lesson(s: Shift): Script {
  s.say(`Good morning, ${NAMES.country}! It is six o’clock. There is no traffic. Well done.`, 6); yield s.sec(4.5);
  s.say('Correction. There is one car.'); s.spawn(3); yield s.sec(3); s.hint('Car on your left. Point your left arm at it', ['out', null]); yield s.until(cleared(s), 60); s.hint(); yield s.sec(1);
  s.say('Magnificent. Another car, from the right. It is a different car.'); s.spawn(1); yield s.sec(2.5); s.hint('Now the right arm. Drop it to stop the next car', [null, 'out']); yield s.until(cleared(s), 60); s.hint(); yield s.sec(1);
  s.say('A car is behind you. It has been there for some time.'); s.spawn(2, 'car', 50); yield s.sec(2); s.hint('Turn with {turnL} or {turnR}, then point at it'); yield s.until(cleared(s), 60); s.hint(); yield s.sec(1.2);
}
function* rush(s: Shift, waves: readonly (readonly [number, number])[], bee = true): Script {
  for (const [i, [from, gap]] of waves.entries()) { s.spawn(from); if (i === 4) { s.hint('Hold an arm straight up to freeze everybody'); if (bee) s.bee.arrive(); } if (i === 6) s.hint(); yield s.sec(gap); }
  yield s.until(cleared(s), 34); s.hint(); s.bee.leave(); yield s.sec(1.5);
}
function* attention(s: Shift, want: Shift['demand'] & object, how: string): Script {
  s.hint(how, want); yield s.until(() => s.heading === 0 && s.arms.every((a, i) => a.pose === want[i] || want[i] === 'down'), 16); while (s.heading) s.turn(s.heading === 3 ? 1 : -1); s.hint(); s.out.sound('gong'); s.begin(want);
}
function* silence(s: Shift): Script {
  s.say(`Sad news. ${NAMES.fish}, goldfish and close adviser to ${NAMES.short}, has passed away.`, 6); s.out.sound('gong'); yield s.sec(5);
  s.say('There will now be a minute of silence, performed by the State Orchestra. Face the statue and salute.', 7); yield* attention(s, ['down', 'salute'], 'Face the statue. Right arm: up and inward to salute. Left arm down');
  s.silence = 34; s.beeTold = false; yield s.sec(2.5); s.hint('Your arm gets tired and drifts. Steer the dot back into the pink'); yield s.sec(5); s.hint('When the statue looks away, drop your arm and rest'); s.bee.arrive(); yield s.sec(6); s.hint();
  yield s.until(() => s.silence! < 14); s.out.tip(2); s.out.sound('slap'); yield s.until(() => s.silence! < 3);
  s.silence! += 32; s.say('By popular demand, the minute has been extended. Please also hold the fish.', 6); s.out.sound('gong'); s.prop = 'fish'; s.begin(['out', 'salute']); s.hint('Left arm out to the side as well'); yield s.sec(5); s.hint(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.out.sound('gong'); s.say('The silence was very good. It will be repeated tomorrow, louder.'); yield s.sec(1.2); s.prop = null; s.end(); s.bee.leave(); s.score(10); yield s.sec(4);
}
function* press(s: Shift): Script {
  s.say('A foreign journalist is visiting. The journalist will write that our streets are full.', 6); yield s.sec(5); s.say('We have three cars. They will go round the block. Please make them look like more.', 6); yield s.sec(3);
  const loop: { from: number; at: number }[] = [{ from: 3, at: 0 }, { from: 1, at: 1.5 }, { from: 0, at: 6 }]; let t = 0; s.busy = 70; s.hint('Keep something moving. Never let the junction look empty'); let told = false;
  yield dt => {
    t += dt; for (const c of s.traffic.cars) if (!c.vip && (c.out || c.wreck) && c.d < -30 || c.wreck > 2.9) { c.gone = true; loop.push({ from: Math.floor(s.random() * 4), at: t + 0.4 + s.random() * 1.6 }); }
    for (const l of [...loop]) if (l.at <= t) { loop.splice(loop.indexOf(l), 1); s.spawn(l.from, 'car', 92); }
    if (t > 8 && !told) { told = true; s.hint(); s.bee.arrive(); } if (Math.abs(t - 35) < dt / 2 + 1e-6) s.say('The journalist asks why every car has the same driver. The driver is popular.', 6); return s.busy! <= 0;
  };
  s.busy = null; s.bee.leave(); s.say('The journalist has written: “Cars.” We are quoted accurately.', 6); s.score(6); yield s.sec(5);
}
function* motorcade(s: Shift, cars: readonly ('limo' | 'tank' | 'marshal')[], text = `Attention! ${NAMES.leader} is coming. He must not stop. He does not know how.`): Script {
  s.say(text, 6); s.traffic.cars.forEach(c => { if (!c.out) c.gone = true; }); s.motorcade = true; s.anthem = true; s.out.restart('anthem'); while (s.heading) s.turn(s.heading === 3 ? 1 : -1); s.begin(['out', 'salute']); s.hint('Keep saluting, and wave him through with your left arm'); s.spawn(0); yield s.sec(2.5);
  for (const type of cars) { s.spawn(3, type); yield s.sec(1.7); if (type === 'tank') { s.hint(); s.bee.arrive(); } } s.hint();
  yield s.until(() => s.traffic.cars.filter(c => c.vip).every(c => c.out || c.wreck > 0), 50); s.anthem = false; s.motorcade = false; s.end(); s.bee.leave(); s.say('He is gone. You may blink.', 4); yield s.sec(4.5);
}
function* birthday(s: Shift): Script {
  s.say(`Today ${NAMES.leader} is forty-nine again. Happy birthday, every year, by order.`, 6); yield s.sec(5); s.say('You are the candelabrum. Both arms up. Do not blow.', 6);
  yield* attention(s, ['up', 'up'], 'Face the statue. Both arms straight up'); s.prop = 'cake'; s.silence = 28; s.beeTold = true; yield s.sec(3); s.bee.arrive(); yield s.until(() => s.silence! < 2); s.silence! += 16; s.say('He has not made a wish yet. He already has everything. Keep holding.', 6); yield s.until(() => s.silence! <= 0); s.silence = null; s.prop = null; s.end(); s.bee.leave(); s.out.sound('gong'); yield s.sec(2);
}
const off = function* (s: Shift, text = 'The shift is over. Your replacement will arrive when there is one.'): Script { s.say(text); yield s.sec(4); };

export const DAYS: readonly Day[] = [
  { id: 'rush', weekday: 'Monday', title: 'Rush Hour', order: 'Direct all eleven cars. If there are twelve, report the twelfth.', script: function* (s) { yield* lesson(s); s.say('Citizens, it is rush hour. We expect as many as eleven cars.', 6); yield* rush(s, [[0, 2.5], [1, 2.4], [3, 3.2], [2, 2.6], [3, 2.6], [1, 3], [0, 2], [2, 2.6], [3, 2.6], [0, 2.4], [1, 2]]); yield* off(s); } },
  { id: 'silence', weekday: 'Tuesday', title: 'A Minute of Silence', order: 'A goldfish has died. Grieve upright.', script: function* (s) { s.say('Good morning. It is Tuesday again, by decree.'); yield* rush(s, [[3, 2.6], [1, 2.6], [0, 2.8], [2, 2.4]], false); yield* silence(s); yield* off(s); } },
  { id: 'press', weekday: 'Wednesday', title: 'The Foreign Press', order: 'Make three cars look like a traffic jam.', script: function* (s) { yield* press(s); yield* off(s, 'The shift is over. The journalist has been given a turnip.'); } },
  { id: 'motorcade', weekday: 'Thursday', title: 'The Motorcade', order: 'Salute with one arm, wave with the other. Do not mix them up.', script: function* (s) { s.say('Something important is on its way. First, some things that are not.'); yield* rush(s, [[0, 2.2], [2, 1.6], [1, 2.4], [3, 2], [0, 2], [1, 2.2]]); yield* motorcade(s, ['limo', 'limo', 'tank', 'limo', 'marshal', 'limo']); yield* off(s); } },
  { id: 'birthday', weekday: 'Friday', title: 'His Birthday', order: 'Be a candelabrum. Then be a conductor. Then be grateful.', script: function* (s) { yield* birthday(s); s.say('The guests are arriving. Both of them, several times.'); yield* rush(s, [[3, 1.8], [0, 1.8], [1, 1.8], [2, 1.8], [3, 1.6], [0, 1.6], [1, 1.6], [2, 1.6], [3, 1.6], [1, 1.6]]); yield* motorcade(s, ['tank', 'limo', 'tank', 'limo', 'tank', 'marshal', 'tank'], 'And now the cake. It is coming by tank.'); yield* off(s, 'The week is over. It was the best one this week.'); } },
];
