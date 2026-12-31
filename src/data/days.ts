// Sixteen shifts and a promotion. Each day is a script; the rules live in sim/shift.ts.
// Every day adds one idea, and the difficulty (`level`) rises evenly. All of them can be done without a mark.
import type { Pose, Script, Shift, Wait } from '../sim/shift';
import { Coach } from './coach';
import { NAMES } from './names';

export interface Day { id: string; weekday: string; title: string; order: string; script: (s: Shift) => Script }
const cleared = (s: Shift) => () => s.traffic.done;
type Wave = readonly (readonly [number, number])[];

/** The whole trade, one step at a time. Each step waits until it has been done, and says what it did. */
function* lesson(s: Shift): Script {
  const c = new Coach(s, 2.5, true), down = (i: number) => () => s.arms[i]!.pose === 'down', up = () => s.arms.some(a => a.pose === 'up'), gone = () => c.mind(s.until(cleared(s), 90));
  s.say(`Good morning, ${NAMES.country}! It is six o’clock. There is no traffic. Well done.`, 6); yield s.heard();
  s.say('Correction. There is one car.'); const first = s.spawn(3); c.show('A car is coming from your left. It stops at the line by itself, and then it waits for you'); yield c.mind(s.until(() => first.stuck || first.out, 14));
  c.show('It is waiting on your left. Point at it, and keep pointing until it has passed: {outL}', ['out', null]); yield gone();
  c.show('Off it goes. Now let go. An arm that is down makes the next car wait', ['down', null]); yield s.sec(2); yield s.until(down(0), 20);
  s.say('Magnificent. Another car, from the right. It is a different car.'); s.spawn(1); yield s.sec(2.5); c.show('The same on your right. Arm out means go: {outR}', [null, 'out']); yield gone();
  c.show('Arm out: go. Arm down: wait. That is most of the job', [null, 'down']); yield s.sec(2.5); yield s.until(down(1), 20);
  s.say('In an emergency, raise one arm. Everybody stops, including those who had plans.', 6); s.spawn(3); yield s.sec(1.5); c.show('One arm straight up freezes everybody, even in the middle. Try it: {up}', ['up', 'down']); yield c.hush(s.until(up, 40));
  c.show('Nobody moves while it is up'); yield s.sec(2.6); c.show('Let go to carry on'); yield c.hush(s.until(() => !up(), 40)); c.show('Now send the car on your left through, as before', ['out', null]); yield gone(); c.show();
  s.say('A car is behind you. It has been there for some time.'); s.spawn(2, 'car', 50); yield s.sec(1.5); c.show('You can only point to the sides. Turn with {turnL} or {turnR} until the car is beside you, then point at it'); yield gone();
  c.show('No need to turn back. You may face any way you like'); yield s.sec(3); c.show();
}
/** The cars come closer together as the weeks go on, whatever the script says. */
const rush = (s: Shift) => Math.min(1, 1.04 - 0.26 * s.level);
/** Cars from the given sides with the given gaps. `at` runs something when a wave starts. */
function* cars(s: Shift, waves: Wave, at: Record<number, () => void> = {}, coach?: Coach): Script {
  const mind = (w: Wait) => coach ? coach.mind(w) : w;
  for (const [i, [from, gap]] of waves.entries()) { at[i]?.(); s.spawn(from); yield mind(s.sec(gap * rush(s))); }
  yield mind(s.until(cleared(s), coach ? 60 : 34)); s.hint(); s.hush(); yield s.sec(1.5);
}
function* attention(s: Shift, want: [Pose, Pose], how: string): Script {
  s.hint(how, want); yield s.until(() => s.heading === 0 && s.arms.every((a, i) => a.pose === want[i] || want[i] === 'down'), 16); while (s.heading) s.turn(s.heading === 3 ? 1 : -1); s.hint(); s.out.sound('gong'); s.begin(want);
}
function* silence(s: Shift): Script {
  s.say(`Sad news. ${NAMES.fish}, goldfish and close adviser to ${NAMES.short}, has passed away.`, 6); s.out.sound('gong'); yield s.heard();
  s.say('There will now be a minute of silence, performed by the State Orchestra. Face the statue and salute.', 7); yield* attention(s, ['down', 'salute'], 'Face the statue. Right arm: up and inward to salute. Left arm down');
  s.mood = 'grave'; s.silence = 32; s.beeTold = false; yield s.sec(2.5); s.hint('Your arm gets tired and drifts. Steer the dot back into the pink'); yield s.sec(5); s.hint('When the statue looks away, drop your arm and rest'); s.buzz(); yield s.sec(6); s.hint();
  yield s.until(() => s.silence! < 14); s.out.tip(2); s.out.sound('slap'); yield s.until(() => s.silence! < 3);
  s.silence! += 24; s.say('By popular demand, the minute has been extended. Please also hold the fish.', 6); s.out.sound('gong'); s.prop = 'fish'; s.call(['out', 'salute'], 3); s.hint('Left arm out to the side as well'); yield s.sec(5); s.hint(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.mood = null; s.out.sound('gong'); s.say('The silence was very good. It will be repeated tomorrow, louder.'); yield s.sec(1.2); s.prop = null; s.end(); s.hush(); s.score(10); yield s.sec(4);
}
function* press(s: Shift): Script {
  s.say('A foreign journalist is visiting. The journalist will write that our streets are full.', 6); yield s.heard(); s.say('We have three cars. They will go round the block. Please make them look like more.', 6); yield s.sec(3);
  const loop: { from: number; at: number }[] = [{ from: 3, at: 0 }, { from: 1, at: 1.5 }, { from: 0, at: 6 }]; let t = 0, step = 0; s.busy = 60; /* The first car needs a while to get here. */ s.emptyT = -4; s.hint('Keep something moving. Never let the junction look empty');
  yield dt => {
    t += dt; for (const c of s.traffic.cars) if (!c.vip && (c.out && c.d < -30 || c.wreck > 2.9)) { c.gone = true; loop.push({ from: Math.floor(s.random() * 4), at: t + 0.4 + s.random() * 1.6 }); }
    for (const l of [...loop]) if (l.at <= t) { loop.splice(loop.indexOf(l), 1); s.spawn(l.from, 'car', 92); }
    if (t > 7 && step < 1) { step = 1; s.say(`The journalist also writes about faces. ${NAMES.leader} would like yours to be happy.`, 6); s.hint('Smile while he looks at you: hold {smile}. When he looks away, let go and rest your cheeks'); }
    if (t > 12.5 && step < 2) { step = 2; s.mood = 'smile'; } if (t > 21 && step < 3) { step = 3; s.hint(); } if (t > 26 && step < 4) { step = 4; s.buzz(); }
    if (t > 36 && step < 5) { step = 5; s.say('The journalist asks why every car has the same driver. The driver is popular.', 6); } return s.busy! <= 0;
  };
  s.busy = null; s.mood = null; s.hush(); s.say('The journalist has written: “Cars.” We are quoted accurately.', 6); s.score(6); yield s.sec(5);
}
function* crossing(s: Shift): Script {
  s.say('Today we welcome the Pedestrian. He is made of card and he is very brave.', 6); yield s.sec(4); const gone = () => s.walkers.every(w => w.fallen); s.walk(0, 2.1); s.hint('He is crossing ahead. Keep that road closed: nothing from the front or from behind'); s.spawn(0, 'car', 80); yield s.until(gone, 30); s.hint(); yield s.until(cleared(s), 40);
  s.say('He enjoyed it. He would like to go again, from all sides.', 5); const at: Record<number, () => void> = { 0: () => { s.walk(3, 2.1); s.hint('Drivers who wait too long honk, and that costs you. Press {whistle} and they forgive you'); }, 2: () => s.hint(), 3: () => s.walk(0, 2.2), 4: () => s.buzz(), 6: () => s.walk(1, 2.2), 8: () => s.walk(2, 2.4) };
  yield* cars(s, [[3, 3], [0, 3], [1, 3], [0, 3.4], [2, 3], [3, 3], [1, 3.2], [0, 3], [2, 3.2], [1, 3]], at); yield s.until(gone, 20); s.say('The Pedestrian has returned to his cupboard. He speaks of nothing else.', 5); yield s.sec(3);
}
function* fog(s: Shift): Script {
  s.fog = 1; s.say('There is no fog today. If you see fog, please report yourself.', 6); yield s.sec(4.5); s.hint('You cannot see far. Listen for engines and horns'); s.spawn(3); yield s.sec(3); s.spawn(1); yield s.sec(4); s.hint(); s.itch.start(5, 14);
  yield* cars(s, [[0, 3], [2, 2.8], [3, 2.6], [1, 2.8], [0, 2.6], [2, 2.4], [3, 2.4], [0, 2.4], [1, 2.4], [3, 2]], { 2: () => s.buzz(), 5: () => s.walk(1, 2.3), 7: () => s.out.sound('ship'), 8: () => s.say('A ship has been heard. We have no sea. Disregard the ship.', 5) }); s.itch.stop(); s.say('The fog that was not here has left.', 4); yield s.sec(3); s.fog = 0;
}
/** The exercise routine: what is said, how fast, and the cards (see `Routine.plan`). */
const DRILL: readonly { say: string; hint: string; bpm: number; cards: string }[] = [
  { say: 'We begin with the arms. You have two.', hint: 'Put your arms the way the card shows, by the time it reaches the frame', bpm: 92, cards: 'oo . . uu . . oo . . ds . . uu . dd . oo . . .' },
  { say: 'Now the legs. Kick as if the road were yours.', hint: 'Legs: {turnL} for the left, {turnR} for the right, on the beat', bpm: 98, cards: 'L . R . L . R . L R L R . uu . L . oo . R . . . .' },
  { say: 'And down. You may visit the ground, but not stay.', hint: 'Squat: {swat}', bpm: 104, cards: 'S . . S . . oo . S . uu . L R S . . . .' },
  { say: `From now on, do only what ${NAMES.short} orders. Some of these cards are from somebody else.`, hint: 'Grey cards were ordered by nobody. Let them pass', bpm: 106, cards: 'L . !R . * . !S . R . * . !uu . S . !oo . L . . . .' },
  { say: 'Enjoy it. Your enjoyment will be collected afterwards.', hint: 'Grin: hold {smile}. Whistle: {whistle}', bpm: 110, cards: 'G+oo . . . G+uu . . W . . G . L . R . W . . . .' },
  { say: 'Faster! The whole nation is taking part, so nobody can see you.', hint: '', bpm: 124, cards: '* . L R * . S . * . !S . uu+L . uu+R . * . !W . L R L R S . * . W . G+oo . . . .' },
];
function* gymnastics(s: Shift): Script {
  s.say('It is Sunday, the day of rest. Rest is compulsory, and it is done to music.', 6); yield s.heard(); while (s.heading) s.turn(s.heading === 3 ? 1 : -1); s.setpiece = 'rest'; const r = s.exercise(); s.out.restart('rest');
  for (const [i, d] of DRILL.entries()) { s.say(d.say, 5); s.hint(d.hint); r.plan(d.cards, d.bpm, i ? 8 : 10); yield s.until(() => r.end - r.beat < 6); }
  yield s.until(() => r.over); s.routine = null; s.hint(); s.score(6); s.say('Excellent. You are now rested. Do not rest again before Sunday.', 6); yield s.sec(4.5);
}
function* motorcade(s: Shift, list: readonly ('limo' | 'tank' | 'marshal' | 'float')[], text = `Attention! ${NAMES.leader} is coming. He must not stop. He does not know how.`, bees = 1): Script {
  s.say(text, 6); for (const c of s.traffic.cars) if (!c.out) c.gone = true; s.motorcade = true; s.anthem = true; s.out.restart('anthem'); while (s.heading) s.turn(s.heading === 3 ? 1 : -1); s.begin(['out', 'salute']); s.hint('Keep saluting, and wave him through with your left arm'); s.spawn(0); yield s.sec(2.5);
  // He rides in the pink car, and looks out of it.
  let seen = false; const he = (within: number) => s.traffic.cars.some(c => c.type === 'marshal' && !c.wreck && c.d < within && c.d > -9), eyes = (w: Wait): Wait => dt => { if (!seen && he(75)) { seen = true; s.hint('Here he comes, in the pink car. Smile at him: {smile}'); } if (s.mood && !he(38)) s.hint(); s.mood = he(38) ? 'smile' : null; return w(dt); };
  for (const [i, type] of list.entries()) { s.spawn(3, type); yield eyes(s.sec(1.7)); if (i === 2) { s.hint(); s.buzz(bees); } } if (!seen) s.hint();
  yield eyes(s.until(() => s.traffic.cars.filter(c => c.vip).every(c => c.out || c.wreck > 0), 50)); s.mood = null; s.anthem = false; s.motorcade = false; s.end(); s.hush(); s.say('He is gone. You may blink.', 4); yield s.sec(4.5);
}
function* blackout(s: Shift): Script {
  s.say('Tonight we celebrate electricity by letting it rest.', 6); yield s.sec(3); s.night = 1; s.out.sound('powerdown'); s.itch.start(9, 13); yield s.sec(3.5); s.hint('Watch for headlamps. The statue lends you its eyes, when it feels like it');
  yield* cars(s, [[0, 3], [3, 3], [1, 2.8], [2, 2.8], [0, 2.4], [3, 2.4], [1, 2.2], [0, 2.2], [2, 2.2], [3, 2.2], [1, 2], [0, 2]], { 2: () => s.hint(), 4: () => s.buzz(), 6: () => s.walk(3, 2.3) });
  s.itch.stop(); s.say('The power is back. The street lamp thanks you.', 5); s.night = 0; s.out.sound('gong'); yield s.sec(4);
}
function* maintenance(s: Shift): Script {
  s.setpiece = 'maintenance';
  s.say(`Good news. ${NAMES.leader}’s head has been removed for polishing. Please continue to feel intimidated by the neck.`, 6.5); yield s.sec(4.5);
  yield* cars(s, [[3, 2.5], [1, 2.4], [0, 2.4], [2, 2.4], [3, 2.2], [1, 2.2], [0, 2.2]], { 2: () => s.buzz(), 4: () => s.walk(3, 2.3) });
  s.say('The crane operator is swinging the head past for inspection. Salute the general direction of the crane.', 6.5);
  yield* attention(s, ['down', 'salute'], 'Face the arch. Salute with your right arm while the head swings past');
  s.silence = 18; s.beeTold = true; yield s.sec(2.5); s.buzz(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.end(); s.hush(); s.out.sound('gong'); s.score(8); s.say('The head is gleaming. It will be bolted back on before anyone notices.', 5); yield s.sec(3.5);
}
function* endless(s: Shift): Script {
  s.setpiece = 'festival'; s.quota = 14;
  s.say('Citizens, brace yourselves. Today is Endless Rush Hour. All fourteen vehicles in the republic are out at once.', 6.5); yield s.sec(4);
  s.hint('Direct all fourteen vehicles, including the State Turnip Float'); s.itch.start(10, 12);
  const waves: readonly (readonly [number, number, 'car' | 'float'])[] = [
    [3, 2.2, 'car'], [1, 2.1, 'car'], [0, 2.1, 'car'], [2, 2.1, 'car'], [3, 2.0, 'car'], [1, 2.0, 'car'], [3, 2.5, 'float'],
    [0, 2.0, 'car'], [2, 2.0, 'car'], [1, 1.9, 'car'], [3, 1.9, 'car'], [0, 1.9, 'car'], [2, 1.9, 'car'], [1, 1.8, 'car'],
  ];
  for (const [i, [from, gap, type]] of waves.entries()) {
    if (i === 2) s.hint();
    if (i === 5) s.buzz();
    if (i === 6) s.say('Make way for the Prize Turnip Float. It is the same turnip, on wheels.', 5.5);
    if (i === 9) s.walk(0, 2.3);
    s.spawn(from, type); yield s.sec(gap * rush(s));
  }
  yield s.until(cleared(s), 38); s.hush(); s.quota = null; s.itch.stop(); s.score(6);
  s.say('That was all fourteen. The rush hour has been declared historic.', 5.5); yield s.sec(3.5);
}
function* roundabout(s: Shift): Script {
  s.setpiece = 'roundabout';
  s.say('The Ministry has installed a roundabout. You are the centre of it. Please turn clockwise with civic pride.', 6.5); yield s.sec(4);
  s.hint('Traffic arrives in a clockwise circle. Turn with it, and watch for the State Omnibus');
  const waves: readonly (readonly [number, number, 'car' | 'bus'])[] = [
    [0, 2.3, 'car'], [1, 2.2, 'car'], [2, 2.2, 'bus'], [3, 2.4, 'car'],
    [0, 2.1, 'car'], [1, 2.2, 'bus'], [2, 2.2, 'car'], [3, 2.1, 'car'],
  ];
  for (const [i, [from, gap, type]] of waves.entries()) {
    if (i === 2) { s.hint(); s.say('Look out for the State Omnibus. Route 1 runs from here to here.', 5.5); }
    if (i === 5) s.say('A driver has gone round three times. He has been awarded a certificate of enthusiasm.', 5.5);
    s.spawn(from, type); yield s.sec(gap * rush(s));
  }
  yield s.until(cleared(s), 36);
  s.say('Inspection of the Rotary Arm. Face the arch: left arm out to circulate, right arm up to halt progress.', 6.5);
  yield* attention(s, ['out', 'up'], 'Face the statue. Left arm out, right arm straight up');
  s.silence = 18; s.beeTold = true; yield s.sec(2.5); s.buzz(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.end(); s.hush(); s.out.sound('gong'); s.score(8);
  s.say('Progress has been thoroughly circled. Everybody ended up where they began.', 5.5); yield s.sec(3.5);
}
function* drought(s: Shift): Script {
  s.setpiece = 'drought'; s.rain = 1; s.itch.start(9, 10);
  s.say('Good morning. The Official Drought enters its four hundred and twelfth day. Please ignore the damp.', 6.5); yield s.sec(4.5);
  const waves: readonly (readonly [number, number, 'car' | 'bus'])[] = [
    [3, 2.4, 'car'], [1, 2.3, 'bus'], [0, 2.3, 'car'], [2, 2.3, 'car'], [3, 2.2, 'bus'], [1, 2.2, 'car'], [0, 2.1, 'car'],
  ];
  for (const [i, [from, gap, type]] of waves.entries()) {
    if (i === 1) s.say('The State Omnibus is arriving. Its wipers have been removed for optimism.', 5.5);
    if (i === 3) s.walk(0, 2.3);
    if (i === 4) { s.buzz(); s.say('Citizens are reminded that puddles are simply reflections of our bright future.', 5.5); }
    s.spawn(from, type); yield s.sec(gap * rush(s));
  }
  yield s.until(cleared(s), 36);
  s.say('Hold still for the Solar Gratitude Salute. Do not squint at the non-existent rain.', 6);
  yield* attention(s, ['down', 'salute'], 'Face the statue. Right arm in a salute, left arm at rest');
  s.silence = 18; s.beeTold = true; yield s.sec(2.5); s.buzz(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.end(); s.hush(); s.out.sound('gong'); s.score(8);
  s.itch.stop(); s.say('Thank you. The drought remains bone dry on paper.', 5); yield s.sec(3); s.rain = 0;
}
function* exchange(s: Shift): Script {
  s.setpiece = 'exchange';
  s.say(`Under the Cultural Exchange Treaty, we welcome Conductor No. 1 of ${NAMES.neighbor}. Do not look at his posture.`, 6.5); yield s.sec(4.5);
  yield* cars(s, [[3, 2.4], [1, 2.3], [0, 2.3], [2, 2.2], [3, 2.1], [1, 2.1], [0, 2.1]], {
    1: () => s.say(`Notice his elbows. ${NAMES.neighbor} has elbows.`, 5),
    4: () => { s.buzz(); s.say('The Ministry reminds you that comparison is unpatriotic. Also, he is winning.', 5.5); },
  });
  s.say('Side-by-side posture inspection. Face the statue and hold a full salute. Try to look expensive, and happy.', 6);
  yield* attention(s, ['out', 'salute'], 'Face the statue. Left arm out, right arm in a salute');
  s.silence = 24; s.beeTold = true; s.hint('And smile, while he looks: hold {smile}'); yield s.sec(3); s.mood = 'smile'; yield s.sec(3); s.hint(); s.buzz();
  yield s.until(() => s.silence! < 11); s.say(`A bee has landed on Conductor No. 1 of ${NAMES.neighbor}. He has offered it a tiny chair.`, 6);
  yield s.until(() => s.silence! <= 0);
  s.mood = null; s.silence = null; s.end(); s.hush(); s.out.sound('gong'); s.score(8);
  s.say('Our guest has been asked to leave early. He was making the statue self-conscious.', 5.5); yield s.sec(3.5);
}
function* parade(s: Shift): Script {
  s.setpiece = 'parade';
  s.say('The Grand Parade of Stillness. The red carpet has been hoovered. Clear the ordinary cars before the carpet gets marks.', 6.5); yield s.sec(4);
  yield* cars(s, [[0, 2.2], [2, 2.1], [1, 2.1], [3, 2.1], [0, 2.0], [2, 2.0], [1, 1.9]], { 3: () => s.walk(0, 2.3) });
  yield* motorcade(s, ['limo', 'tank', 'float', 'marshal', 'tank', 'limo'], `Clear the carpet! ${NAMES.leader} and the Prize Turnip are parading together.`, 1);
  s.score(8); s.say('The carpet will now be rolled up until the next spontaneous celebration.', 5); yield s.sec(3);
}
function* birthday(s: Shift): Script {
  s.say(`Today ${NAMES.leader} is forty-nine again. Happy birthday, every year, by order.`, 6); yield s.heard(); s.say('You are the candelabrum. Both arms up. Do not blow.', 6);
  yield* attention(s, ['up', 'up'], 'Face the statue. Both arms straight up'); s.prop = 'cake'; s.silence = 24; s.beeTold = true; yield s.sec(3); s.buzz(); s.hint('When the statue looks away, drop both arms and rest'); yield s.sec(6); s.hint(); yield s.until(() => s.silence! < 2); s.silence! += 14; s.say('He has not made a wish yet. He already has everything. Keep holding, and look happy for him.', 6); s.hint('Smile while he looks: hold {smile}'); yield s.sec(3); s.mood = 'smile'; yield s.sec(3); s.hint(); yield s.until(() => s.silence! <= 0); s.mood = null; s.silence = null; s.prop = null; s.end(); s.hush(); s.out.sound('gong'); yield s.sec(2);
}
function* off(s: Shift, text = 'The shift is over. Your replacement will arrive when there is one.'): Script { yield s.heard(); s.say(text); yield s.heard(); }
const day = (id: string, weekday: string, title: string, order: string, script: (s: Shift) => Script): Day => ({ id, weekday, title, order, script });

export const DAYS: readonly Day[] = [
  day('first', 'Monday', 'First Day', 'Direct a car. If it goes well, direct another.', function* (s) { yield* lesson(s); s.say('It is getting busy. Four cars. Do not panic. Panic is on Thursdays.', 5); yield* cars(s, [[3, 4], [1, 4], [0, 4], [3, 3]], {}, new Coach(s, 3)); yield* off(s); }),
  day('rush', 'Tuesday', 'Rush Hour', 'Direct all eleven cars. If there are twelve, report the twelfth.', function* (s) { const c = new Coach(s, 2.5); s.say('Citizens, it is rush hour. We expect as many as eleven cars.', 6); yield s.sec(2); yield* cars(s, [[0, 3], [1, 2.8], [3, 3.2], [2, 2.8], [3, 2.8], [1, 3], [0, 2.4], [2, 2.6], [3, 2.6], [0, 2.4], [1, 2]], { 2: () => c.show('If two cars are about to meet, one arm straight up freezes everybody: {up}'), 4: () => { c.show(); s.buzz(); } }, c); yield* off(s); }),
  day('silence', 'Wednesday', 'A Minute of Silence', 'A goldfish has died. Grieve upright.', function* (s) { s.say('Good morning. It is Wednesday, by decree.'); yield* cars(s, [[3, 2.8], [1, 2.6], [0, 2.8]]); yield* silence(s); yield* off(s); }),
  day('press', 'Thursday', 'The Foreign Press', 'Make three cars look like a traffic jam.', function* (s) { yield* press(s); yield* off(s, 'The shift is over. The journalist has been given a turnip.'); }),
  day('crossing', 'Friday', 'The Pedestrian', 'Get him across. He is the only one we have.', function* (s) { yield* crossing(s); yield* off(s); }),
  day('fog', 'Saturday', 'No Fog', 'There is no fog. Do not hit anything in it.', function* (s) { yield* fog(s); yield* off(s, 'The shift is over. If you can hear this, you are facing the right way.'); }),
  day('gym', 'Sunday', 'Compulsory Rest', 'Rest vigorously, and only when told.', function* (s) { yield* gymnastics(s); yield* off(s, 'Sunday is over. It was brought forward.'); }),
  day('motorcade', 'Monday, again', 'The Motorcade', 'Salute with one arm, wave with the other. Do not mix them up.', function* (s) { s.say('Something important is on its way. First, some things that are not.'); yield* cars(s, [[0, 2.4], [2, 2], [1, 2.4], [3, 2.2], [0, 2], [1, 2.2]]); yield* motorcade(s, ['limo', 'limo', 'tank', 'limo', 'marshal', 'limo']); yield* off(s); }),
  day('blackout', 'Tuesday, again', 'Festival of Electricity', 'Work in the dark. It is festive.', function* (s) { yield* blackout(s); yield* off(s); }),
  day('maintenance', 'Wednesday, again', 'Head Maintenance', 'The statue’s head is off for polishing. Act watched anyway.', function* (s) { yield* maintenance(s); yield* off(s); }),
  day('endless', 'Thursday, again', 'Endless Rush Hour', 'Direct an endless tide of fourteen vehicles. One of them is a turnip.', function* (s) { yield* endless(s); yield* off(s, 'The shift is over. The banners will be folded until next year.'); }),
  day('roundabout', 'Friday, again', 'The Roundabout of Progress', 'Turn clockwise with the traffic and mind the State Omnibus.', function* (s) { yield* roundabout(s); yield* off(s); }),
  day('drought', 'Saturday, again', 'The Official Drought', 'Direct traffic through heavy non-existent rain.', function* (s) { yield* drought(s); yield* off(s, 'The shift is over. Towels are discouraged.'); }),
  day('exchange', 'Sunday, again', 'The Exchange Program', `A conductor from ${NAMES.neighbor} is visiting. Do not embarrass the Ministry.`, function* (s) { yield* exchange(s); yield* off(s, `The shift is over. ${NAMES.neighbor} has been sent a polite invoice.`); }),
  day('parade', 'Monday, a third time', 'The Grand Parade', `Keep the red carpet spotless for ${NAMES.short} and the Turnip.`, function* (s) { yield* parade(s); yield* off(s); }),
  day('birthday', 'Tuesday, a third time', 'His Birthday', 'Be a candelabrum. Then be a conductor. Then be grateful.', function* (s) { yield* birthday(s); s.say('The guests are arriving. Both of them, several times.'); yield* cars(s, [[3, 2.2], [0, 2.2], [1, 2], [2, 2], [3, 2], [0, 1.9], [1, 1.9], [2, 1.9]], { 3: () => s.walk(0, 2.4) }); yield* motorcade(s, ['tank', 'limo', 'tank', 'limo', 'tank', 'marshal', 'tank'], 'And now the cake. It is coming by tank.', 2); yield* off(s, 'He has noticed you. Please remain where you are.'); }),
];
export const level = (i: number) => i / (DAYS.length - 1);
