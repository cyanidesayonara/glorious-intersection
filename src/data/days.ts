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
  s.say(`Good morning, ${NAMES.country}! It is six o’clock. There is no traffic. Well done, everybody.`, 6); yield s.heard();
  s.say('Correction. There is one car.'); const first = s.spawn(3); c.show('A car is coming from your left. It stops at the line by itself, and then it waits for you'); yield c.mind(s.until(() => first.stuck || first.out, 14));
  c.show('It is waiting on your left. Point at it, and keep pointing until it has passed: {outL}', ['out', null]); yield gone();
  c.show('Off it goes. Now let go. An arm that is down makes the next car wait', ['down', null]); yield s.sec(2); yield s.until(down(0), 20);
  s.say('Magnificent. Here comes another one, from the right. It is a different car.'); s.spawn(1); yield s.sec(2.5); c.show('The same on your right. Arm out means go: {outR}', [null, 'out']); yield gone();
  c.show('Arm out: go. Arm down: wait. That is most of the job', [null, 'down']); yield s.sec(2.5); yield s.until(down(1), 20);
  s.say('In an emergency, raise one arm. Everybody will stop, even people with plans.', 6); s.spawn(3); yield s.sec(1.5); c.show('One arm straight up freezes everybody, even in the middle. Try it: {up}', ['up', 'down']); yield c.hush(s.until(up, 40));
  c.show('Nobody moves while it is up'); yield s.sec(2.6); c.show('Let go to carry on'); yield c.hush(s.until(() => !up(), 40)); c.show('Now send the car on your left through, as before', ['out', null]); yield gone(); c.show();
  s.say('There is a car behind you. It has been there for a while.'); s.spawn(2, 'car', 50); yield s.sec(1.5); c.show('You can only point to the sides. Turn with {turnL} or {turnR} until the car is beside you, then point at it'); yield gone();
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
  s.say(`Sad news. ${NAMES.fish} has died. He was the closest adviser to ${NAMES.short}, and a goldfish.`, 6); s.out.sound('gong'); yield s.heard();
  s.say('There will now be a minute of silence, with music. Face the statue and salute.', 7); yield* attention(s, ['down', 'salute'], 'Face the statue. Right arm: up and inward to salute. Left arm down');
  s.mood = 'grave'; s.silence = 32; s.beeTold = false; yield s.sec(2.5); s.hint('Your arm gets tired and drifts. Steer the dot back into the pink'); yield s.sec(5); s.hint('When the statue looks away, drop your arm and rest'); s.buzz(); yield s.sec(6); s.hint();
  yield s.until(() => s.silence! < 14); s.out.tip(2); s.out.sound('slap'); yield s.until(() => s.silence! < 3);
  s.silence! += 24; s.say('The minute is going so well that we have made it longer. Please hold the fish.', 6); s.out.sound('gong'); s.prop = 'fish'; s.call(['out', 'salute'], 3); s.hint('Left arm out to the side as well'); yield s.sec(5); s.hint(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.mood = null; s.out.sound('gong'); s.say('Thank you. That was our loudest silence yet.'); yield s.sec(1.2); s.prop = null; s.end(); s.hush(); s.score(10); yield s.sec(4);
}
function* press(s: Shift): Script {
  s.say('A foreign journalist is visiting today. We have said that our streets are full of cars.', 6); yield s.heard(); s.say('We have three cars. They will keep driving around the block. Please make it look like more.', 6); yield s.sec(3);
  const loop: { from: number; at: number }[] = [{ from: 3, at: 0 }, { from: 1, at: 1.5 }, { from: 0, at: 6 }]; let t = 0, step = 0; s.busy = 60; /* The first car needs a while to get here. */ s.emptyT = -4; s.hint('Keep something moving. Never let the intersection look empty');
  yield dt => {
    t += dt; for (const c of s.traffic.cars) if (!c.vip && (c.out && c.d < -30 || c.wreck > 2.9)) { c.gone = true; loop.push({ from: Math.floor(s.random() * 4), at: t + 0.4 + s.random() * 1.6 }); }
    for (const l of [...loop]) if (l.at <= t) { loop.splice(loop.indexOf(l), 1); s.spawn(l.from, 'car', 92); }
    if (t > 7 && step < 1) { step = 1; s.say(`The journalist has noticed that nobody smiles here. ${NAMES.leader} would like you to fix that.`, 6); s.hint('Smile while he looks at you: hold {smile}. When he looks away, let go and rest your cheeks'); }
    if (t > 12.5 && step < 2) { step = 2; s.mood = 'smile'; } if (t > 21 && step < 3) { step = 3; s.hint(); } if (t > 26 && step < 4) { step = 4; s.buzz(); }
    if (t > 36 && step < 5) { step = 5; s.say('The journalist asks why all the cars look the same. We said it was a popular car.', 6); } return s.busy! <= 0;
  };
  s.busy = null; s.mood = null; s.hush(); s.say('The article is out. It says: “There were cars.” We are delighted.', 6); s.score(6); yield s.sec(5);
}
function* crossing(s: Shift): Script {
  s.say('Today we have a pedestrian. He is made of cardboard, and he is very brave.', 6); yield s.sec(4); const gone = () => s.walkers.every(w => w.fallen); s.walk(0, 2.1); s.hint('He is crossing ahead. Keep that road closed: nothing from the front or from behind'); s.spawn(0, 'car', 80); yield s.until(gone, 30); s.hint(); yield s.until(cleared(s), 40);
  s.say('He loved it. He wants to go again, from every side.', 5); const at: Record<number, () => void> = { 0: () => { s.walk(3, 2.1); s.hint('Drivers who wait too long honk, and that costs you. Press {whistle} and they forgive you'); }, 2: () => s.hint(), 3: () => s.walk(0, 2.2), 4: () => s.buzz(), 6: () => s.walk(1, 2.2), 8: () => s.walk(2, 2.4) };
  yield* cars(s, [[3, 3], [0, 3], [1, 3], [0, 3.4], [2, 3], [3, 3], [1, 3.2], [0, 3], [2, 3.2], [1, 3]], at); yield s.until(gone, 20); s.say('The pedestrian is back in his closet. He cannot stop talking about it.', 5); yield s.sec(3);
}
function* fog(s: Shift): Script {
  s.fog = 1; s.say('There is no fog today. If you see fog, please report yourself.', 6); yield s.sec(4.5); s.hint('You cannot see far. Listen for engines and horns'); s.spawn(3); yield s.sec(3); s.spawn(1); yield s.sec(4); s.hint(); s.itch.start(5, 14);
  yield* cars(s, [[0, 3], [2, 2.8], [3, 2.6], [1, 2.8], [0, 2.6], [2, 2.4], [3, 2.4], [0, 2.4], [1, 2.4], [3, 2]], { 2: () => s.buzz(), 5: () => s.walk(1, 2.3), 7: () => s.out.sound('ship'), 8: () => s.say('You may have heard a ship. We do not have a sea. Please ignore the ship.', 5) }); s.itch.stop(); s.say('The fog that was never here is gone.', 4); yield s.sec(3); s.fog = 0;
}
/** The exercise routine: what is said, how fast, and the cards (see `Routine.plan`). */
const DRILL: readonly { say: string; hint: string; bpm: number; cards: string }[] = [
  { say: 'We start with the arms. You should have two.', hint: 'Put your arms the way the card shows, by the time it reaches the frame', bpm: 92, cards: 'oo . . uu . . oo . . ds . . uu . dd . oo . . .' },
  { say: 'Now the legs. You should have two of those as well.', hint: 'Legs: {turnL} for the left, {turnR} for the right, on the beat', bpm: 98, cards: 'L . R . L . R . L R L R . uu . L . oo . R . . . .' },
  { say: 'Now squat. You may go down, but you have to come back up.', hint: 'Squat: {swat}', bpm: 104, cards: 'S . . S . . oo . S . uu . L R S . . . .' },
  { say: `Careful now. Some of these cards are fakes. Only do what ${NAMES.short} ordered.`, hint: 'Gray cards are fakes. Let them pass', bpm: 106, cards: 'L . !R . * . !S . R . * . !uu . S . !oo . L . . . .' },
  { say: 'Now enjoy yourself. We can tell if you do not.', hint: 'Grin: hold {smile}. Whistle: {whistle}', bpm: 110, cards: 'G+oo . . . G+uu . . W . . G . L . R . W . . . .' },
  { say: 'Faster! The whole country is doing this with you. Please do not check.', hint: '', bpm: 124, cards: '* . L R * . S . * . !S . uu+L . uu+R . * . !W . L R L R S . * . W . G+oo . . . .' },
];
function* gymnastics(s: Shift): Script {
  s.say('It is Sunday, our day of rest. Everybody has to rest. Follow the music.', 6); yield s.heard(); while (s.heading) s.turn(s.heading === 3 ? 1 : -1); s.setpiece = 'rest'; const r = s.exercise(); s.out.restart('rest');
  for (const [i, d] of DRILL.entries()) { s.say(d.say, 5); s.hint(d.hint); r.plan(d.cards, d.bpm, i ? 8 : 10); yield s.until(() => r.end - r.beat < 6); }
  yield s.until(() => r.over); s.routine = null; s.hint(); s.score(6); s.say('Excellent. That is enough rest until next Sunday.', 6); yield s.sec(4.5);
}
function* motorcade(s: Shift, list: readonly ('limo' | 'tank' | 'marshal' | 'float')[], text = `Attention! ${NAMES.leader} is on his way. Keep him moving. His driver was never taught how to stop.`, bees = 1): Script {
  s.say(text, 6); for (const c of s.traffic.cars) if (!c.out) c.gone = true; s.motorcade = true; s.anthem = true; s.out.restart('anthem'); while (s.heading) s.turn(s.heading === 3 ? 1 : -1); s.begin(['out', 'salute']); s.hint('Keep saluting, and wave him through with your left arm'); s.spawn(0); yield s.sec(2.5);
  // He rides in the pink car, and looks out of it.
  let seen = false; const he = (within: number) => s.traffic.cars.some(c => c.type === 'marshal' && !c.wreck && c.d < within && c.d > -9), eyes = (w: Wait): Wait => dt => { if (!seen && he(75)) { seen = true; s.hint('Here he comes, in the pink car. Smile at him: {smile}'); } if (s.mood && !he(38)) s.hint(); s.mood = he(38) ? 'smile' : null; return w(dt); };
  for (const [i, type] of list.entries()) { s.spawn(3, type); yield eyes(s.sec(1.7)); if (i === 2) { s.hint(); s.buzz(bees); } } if (!seen) s.hint();
  yield eyes(s.until(() => s.traffic.cars.filter(c => c.vip).every(c => c.out || c.wreck > 0), 50)); s.mood = null; s.anthem = false; s.motorcade = false; s.end(); s.hush(); s.say('He is gone. You may blink.', 4); yield s.sec(4.5);
}
function* blackout(s: Shift): Script {
  s.say('Tonight we celebrate electricity by giving it the night off.', 6); yield s.sec(3); s.night = 1; s.out.sound('powerdown'); s.itch.start(9, 13); yield s.sec(3.5); s.hint('Watch for headlights. The statue’s eyes help too, when they point your way');
  yield* cars(s, [[0, 3], [3, 3], [1, 2.8], [2, 2.8], [0, 2.4], [3, 2.4], [1, 2.2], [0, 2.2], [2, 2.2], [3, 2.2], [1, 2], [0, 2]], { 2: () => s.hint(), 4: () => s.buzz(), 6: () => s.walk(3, 2.3) });
  s.itch.stop(); s.say('The power is back. Please act surprised.', 5); s.night = 0; s.out.sound('gong'); yield s.sec(4);
}
function* maintenance(s: Shift): Script {
  s.setpiece = 'maintenance';
  s.say('Good news. The statue’s head is off for polishing. Until it is back, please be afraid of the neck.', 6.5); yield s.sec(4.5);
  yield* cars(s, [[3, 2.5], [1, 2.4], [0, 2.4], [2, 2.4], [3, 2.2], [1, 2.2], [0, 2.2]], { 2: () => s.buzz(), 4: () => s.walk(3, 2.3) });
  s.say('Here comes the head, on a crane. Please salute it as it goes by.', 6.5);
  yield* attention(s, ['down', 'salute'], 'Face the arch. Salute with your right arm while the head swings past');
  s.silence = 18; s.beeTold = true; yield s.sec(2.5); s.buzz(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.end(); s.hush(); s.out.sound('gong'); s.score(8); s.say('Look at that shine. We will have it back on before anybody notices.', 5); yield s.sec(3.5);
}
function* endless(s: Shift): Script {
  s.setpiece = 'festival'; s.quota = 14;
  s.say('Citizens, this is the Endless Rush Hour. Every car in the country is out today. That is fourteen.', 6.5); yield s.sec(4);
  s.hint('Get all fourteen through, including the turnip'); s.itch.start(10, 12);
  const waves: readonly (readonly [number, number, 'car' | 'float'])[] = [
    [3, 2.2, 'car'], [1, 2.1, 'car'], [0, 2.1, 'car'], [2, 2.1, 'car'], [3, 2.0, 'car'], [1, 2.0, 'car'], [3, 2.5, 'float'],
    [0, 2.0, 'car'], [2, 2.0, 'car'], [1, 1.9, 'car'], [3, 1.9, 'car'], [0, 1.9, 'car'], [2, 1.9, 'car'], [1, 1.8, 'car'],
  ];
  for (const [i, [from, gap, type]] of waves.entries()) {
    if (i === 2) s.hint();
    if (i === 5) s.buzz();
    if (i === 6) s.say('Make way for the Prize Turnip. It is the one from the supermarket window, on wheels.', 5.5);
    if (i === 9) s.walk(0, 2.3);
    s.spawn(from, type); yield s.sec(gap * rush(s));
  }
  yield s.until(cleared(s), 38); s.hush(); s.quota = null; s.itch.stop(); s.score(6);
  s.say('That was all fourteen. The Endless Rush Hour has ended.', 5.5); yield s.sec(3.5);
}
function* roundabout(s: Shift): Script {
  s.setpiece = 'roundabout';
  s.say('The Ministry has built a roundabout. There was no money left for the middle, so that is you.', 6.5); yield s.sec(4);
  s.hint('Cars come from one side after another, clockwise. Keep turning with them, and look out for the bus');
  const waves: readonly (readonly [number, number, 'car' | 'bus'])[] = [
    [0, 2.3, 'car'], [1, 2.2, 'car'], [2, 2.2, 'bus'], [3, 2.4, 'car'],
    [0, 2.1, 'car'], [1, 2.2, 'bus'], [2, 2.2, 'car'], [3, 2.1, 'car'],
  ];
  for (const [i, [from, gap, type]] of waves.entries()) {
    if (i === 2) { s.hint(); s.say('Here comes the bus. Route 1 goes from here to here.', 5.5); }
    if (i === 5) s.say('One driver has gone around three times. We think he is lost, but he keeps waving.', 5.5);
    s.spawn(from, type); yield s.sec(gap * rush(s));
  }
  yield s.until(cleared(s), 36);
  s.say('Time for the inspection. Left arm out, right arm up, and try to look like a road sign.', 6.5);
  yield* attention(s, ['out', 'up'], 'Face the statue. Left arm out, right arm straight up');
  s.silence = 18; s.beeTold = true; yield s.sec(2.5); s.buzz(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.end(); s.hush(); s.out.sound('gong'); s.score(8);
  s.say('Well done. Everybody is back where they started.', 5.5); yield s.sec(3.5);
}
function* drought(s: Shift): Script {
  s.setpiece = 'drought'; s.rain = 1; s.itch.start(9, 10);
  s.say('Good morning. It is day 412 of the Official Drought. If you feel wet, please keep it to yourself.', 6.5); yield s.sec(4.5);
  const waves: readonly (readonly [number, number, 'car' | 'bus'])[] = [
    [3, 2.4, 'car'], [1, 2.3, 'bus'], [0, 2.3, 'car'], [2, 2.3, 'car'], [3, 2.2, 'bus'], [1, 2.2, 'car'], [0, 2.1, 'car'],
  ];
  for (const [i, [from, gap, type]] of waves.entries()) {
    if (i === 1) s.say('Here comes the bus. We took the wipers off, since it never rains.', 5.5);
    if (i === 3) s.walk(0, 2.3);
    if (i === 4) { s.buzz(); s.say('Please do not step in the puddles. There are no puddles.', 5.5); }
    s.spawn(from, type); yield s.sec(gap * rush(s));
  }
  yield s.until(cleared(s), 36);
  s.say('We will now salute the sun. It is up there somewhere.', 6);
  yield* attention(s, ['down', 'salute'], 'Face the statue. Right arm in a salute, left arm at rest');
  s.silence = 18; s.beeTold = true; yield s.sec(2.5); s.buzz(); yield s.until(() => s.silence! <= 0);
  s.silence = null; s.end(); s.hush(); s.out.sound('gong'); s.score(8);
  s.itch.stop(); s.say('Thank you. The drought continues. Please swim home safely.', 5); yield s.sec(3); s.rain = 0;
}
function* exchange(s: Shift): Script {
  s.setpiece = 'exchange';
  s.say(`Please welcome our visitor, Conductor No. 1 of ${NAMES.neighbor}. He is very good, so try not to look.`, 6.5); yield s.sec(4.5);
  yield* cars(s, [[3, 2.4], [1, 2.3], [0, 2.3], [2, 2.2], [3, 2.1], [1, 2.1], [0, 2.1]], {
    1: () => s.say('They say his elbows are the best in the region. We have not looked.', 5),
    4: () => { s.buzz(); s.say('This is not a competition. He is winning.', 5.5); },
  });
  s.say('You will now salute together, side by side. Try to look expensive.', 6);
  yield* attention(s, ['out', 'salute'], 'Face the statue. Left arm out, right arm in a salute');
  s.silence = 24; s.beeTold = true; s.hint('And smile, while he looks: hold {smile}'); yield s.sec(3); s.mood = 'smile'; yield s.sec(3); s.hint(); s.buzz();
  yield s.until(() => s.silence! < 11); s.say('A bee has landed on our guest. He did not move. He said it could stay.', 6);
  yield s.until(() => s.silence! <= 0);
  s.mood = null; s.silence = null; s.end(); s.hush(); s.out.sound('gong'); s.score(8);
  s.say('Our guest is leaving early. The statue kept looking at him.', 5.5); yield s.sec(3.5);
}
function* parade(s: Shift): Script {
  s.setpiece = 'parade';
  s.say('Today is the Grand Parade. We have vacuumed the red carpet, so please get the ordinary cars off it.', 6.5); yield s.sec(4);
  yield* cars(s, [[0, 2.2], [2, 2.1], [1, 2.1], [3, 2.1], [0, 2.0], [2, 2.0], [1, 1.9]], { 3: () => s.walk(0, 2.3) });
  yield* motorcade(s, ['limo', 'tank', 'float', 'marshal', 'tank', 'limo'], `Here they come! ${NAMES.leader} and the Prize Turnip, together at last.`, 1);
  s.score(8); s.say('Wonderful. We will roll up the carpet until your next spontaneous celebration.', 5); yield s.sec(3);
}
function* birthday(s: Shift): Script {
  s.say(`Today is ${NAMES.leader}’s birthday. He is forty-nine again.`, 6); yield s.heard(); s.say('We could not find a candle holder. Both arms up, please.', 6);
  yield* attention(s, ['up', 'up'], 'Face the statue. Both arms straight up'); s.prop = 'cake'; s.silence = 24; s.beeTold = true; yield s.sec(3); s.buzz(); s.hint('When the statue looks away, drop both arms and rest'); yield s.sec(6); s.hint(); yield s.until(() => s.silence! < 2); s.silence! += 14; s.say('He is still thinking of a wish. He already has everything. Keep holding, and look happy for him.', 6); s.hint('Smile while he looks: hold {smile}'); yield s.sec(3); s.mood = 'smile'; yield s.sec(3); s.hint(); yield s.until(() => s.silence! <= 0); s.mood = null; s.silence = null; s.prop = null; s.end(); s.hush(); s.out.sound('gong'); yield s.sec(2);
}
function* off(s: Shift, text = 'Your shift is over. Somebody will take over as soon as we have somebody.'): Script { yield s.heard(); s.say(text); yield s.heard(); }
const day = (id: string, weekday: string, title: string, order: string, script: (s: Shift) => Script): Day => ({ id, weekday, title, order, script });

export const DAYS: readonly Day[] = [
  day('first', 'Monday', 'First Day', 'Direct a car. If it goes well, direct another.', function* (s) { yield* lesson(s); s.say('It is getting busy. Four cars! Please do not panic until Thursday.', 5); yield* cars(s, [[3, 4], [1, 4], [0, 4], [3, 3]], {}, new Coach(s, 3)); yield* off(s); }),
  day('rush', 'Tuesday', 'Rush Hour', 'Direct all eleven cars. If there are twelve, report the twelfth.', function* (s) { const c = new Coach(s, 2.5); s.say('Citizens, it is rush hour. There may be as many as eleven cars.', 6); yield s.sec(2); yield* cars(s, [[0, 3], [1, 2.8], [3, 3.2], [2, 2.8], [3, 2.8], [1, 3], [0, 2.4], [2, 2.6], [3, 2.6], [0, 2.4], [1, 2]], { 2: () => c.show('If two cars are about to meet, one arm straight up freezes everybody: {up}'), 4: () => { c.show(); s.buzz(); } }, c); yield* off(s); }),
  day('silence', 'Wednesday', 'A Minute of Silence', 'A goldfish has died. Stand up straight and be sad.', function* (s) { s.say('Good morning. It is Wednesday. We have voted on it.'); yield* cars(s, [[3, 2.8], [1, 2.6], [0, 2.8]]); yield* silence(s); yield* off(s); }),
  day('press', 'Thursday', 'The Foreign Press', 'Make three cars look like a traffic jam.', function* (s) { yield* press(s); yield* off(s, 'Your shift is over. The journalist went home with a turnip.'); }),
  day('crossing', 'Friday', 'The Pedestrian', 'Get him across. He is the only one we have.', function* (s) { yield* crossing(s); yield* off(s); }),
  day('fog', 'Saturday', 'No Fog', 'There is no fog. Do not hit anything in it.', function* (s) { yield* fog(s); yield* off(s, 'Your shift is over. Walk toward my voice.'); }),
  day('gym', 'Sunday', 'Compulsory Rest', 'Relax. That is an order.', function* (s) { yield* gymnastics(s); yield* off(s, 'Your shift is over, and so is the weekend.'); }),
  day('motorcade', 'Monday, again', 'The Motorcade', 'Salute with one arm, wave with the other. Do not mix them up.', function* (s) { s.say('Somebody important is coming. First, here are some people who are not.'); yield* cars(s, [[0, 2.4], [2, 2], [1, 2.4], [3, 2.2], [0, 2], [1, 2.2]]); yield* motorcade(s, ['limo', 'limo', 'tank', 'limo', 'marshal', 'limo']); yield* off(s); }),
  day('blackout', 'Tuesday, again', 'Festival of Electricity', 'Work in the dark. It is a party.', function* (s) { yield* blackout(s); yield* off(s); }),
  day('maintenance', 'Wednesday, again', 'Head Maintenance', 'The statue has no head today. Behave as if it did.', function* (s) { yield* maintenance(s); yield* off(s); }),
  day('endless', 'Thursday, again', 'Endless Rush Hour', 'Fourteen cars, one after another. One of them is a turnip.', function* (s) { yield* endless(s); yield* off(s, 'Your shift is over. Same time next year.'); }),
  day('roundabout', 'Friday, again', 'The Roundabout of Progress', 'Keep turning. You are the middle.', function* (s) { yield* roundabout(s); yield* off(s); }),
  day('drought', 'Saturday, again', 'The Official Drought', 'It has not rained for 412 days. Bring a coat.', function* (s) { yield* drought(s); yield* off(s, 'Your shift is over. Please dry off where nobody can see you.'); }),
  day('exchange', 'Sunday, again', 'The Exchange Program', 'A better conductor is visiting. Stand next to him.', function* (s) { yield* exchange(s); yield* off(s, `Your shift is over. We have sent ${NAMES.neighbor} the bill.`); }),
  day('parade', 'Monday, a third time', 'The Grand Parade', `Keep the carpet clear for ${NAMES.short} and his turnip.`, function* (s) { yield* parade(s); yield* off(s); }),
  day('birthday', 'Tuesday, a third time', 'His Birthday', 'Hold the candles, and do not set fire to anybody.', function* (s) { yield* birthday(s); s.say('Here come the guests. There are only two, so they will come several times.'); yield* cars(s, [[3, 2.2], [0, 2.2], [1, 2], [2, 2], [3, 2], [0, 1.9], [1, 1.9], [2, 1.9]], { 3: () => s.walk(0, 2.4) }); yield* motorcade(s, ['tank', 'limo', 'tank', 'limo', 'tank', 'marshal', 'tank'], 'And now the cake. It is coming by tank.', 2); yield* off(s, 'He has noticed you. Please remain where you are.'); }),
];
export const level = (i: number) => i / (DAYS.length - 1);
/** The shift that explains each button that is not there from the start. */
const TAUGHT = { swat: 'rush', smile: 'press', whistle: 'crossing' };
/** The buttons explained in the shifts that were finished before this one was opened. */
export const known = (unlocked: number) => Object.entries(TAUGHT).filter(([, id]) => DAYS.findIndex(d => d.id === id) < unlocked).map(([n]) => n);
