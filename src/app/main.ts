// Screens, days and the loop. The rules are in sim/, the pictures in view/, the jokes in data/.
import '@fontsource/bowlby-one'; import '@fontsource-variable/archivo'; import './style.css';
import { Sound } from '../audio/audio.js';
import { commendations, freshCareer, recordDesk, recordShift } from '../data/career';
import { DAYS, known, level } from '../data/days';
import { NAMES } from '../data/names';
import { reels } from '../data/film';
import { consequence, dossier, family, FORM, grade, MEDALS, randomName, randomPerson, reactions, TAKEN, type Person, type Verdict } from '../data/people';
import { PRIZES, thanks } from '../data/prizes';
import { briefs, LEADS } from '../data/front';
import { story, WEATHER } from '../data/stories';
import { Desk } from '../sim/desk';
import { Shift, type Hands, type Reporter } from '../sim/shift';
import type { Quality } from '../view/stage';
import { awake } from './awake';
import { feelOf } from './feel';
import { review } from './review';
import { $, Hud } from './hud';
import { Input } from './input.js';
import { askForMotion, listen, Motion, type MotionMode } from './motion';
import { paintPrize } from './prize';
import { NOTHING } from './rumble';
import { load, newFamily, store } from './save';
import { World } from './world';

type Mode = 'load' | 'title' | 'form' | 'week' | 'dossier' | 'play' | 'news' | 'letter' | 'office' | 'film';
const save = load(), input = new Input(), sound = new Sound(), hud = new Hud(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let world: World, mode: Mode = 'load', shift: Shift | null = null, desk: Desk | null = null, day = 0, paused = false, coneT = 0, t = 0, since = 0, after: () => void = () => {};
/** The car on the loading screen gets there when the capital does. */
const bar = (k: number) => $('loadbar').style.setProperty('--k', String(k));
const el = (tag: string, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const call = (n: string, a?: number, b?: number) => (sound as unknown as Record<string, ((a?: number, b?: number) => void) | undefined>)[n]?.(a, b);

function go(m: Mode) {
  mode = m; since = 0; void awake(m === 'play' || m === 'office' || m === 'film'); document.body.dataset.mode = m === 'office' ? 'play' : m; document.body.classList.toggle('desk', m === 'office'); for (const id of ['title', 'form', 'week', 'dossier', 'news', 'letter', 'film']) $(id).hidden = id !== m; input.clear(); if (m !== 'play' && m !== 'office') { hud.say(''); hud.hint(''); sound.hush(); document.body.classList.remove('split'); }
  const f = $(m)?.querySelector<HTMLElement>('.next, .main'); if (input.device !== 'touch') f?.focus();
}
/** Has there been a bee? Until then nothing on paper may mention one. */
const met = () => known(save.unlocked).includes('swat') || document.body.classList.contains('knows-swat');
/** The first thing anybody reads. Whoever comes back is told what is next instead. */
function opening() {
  const p = save.person, b = el('b', p ? `${p.name}, Traffic Conductor No.\u00a07. The statue has been asking about you.` : `You are Traffic Conductor No.\u00a07 in the State of ${NAMES.country}. Please do not ask about the first six.`), done = (save.best.birthday ?? 0) > 1, d = DAYS[save.unlocked]!;
  return [b, p ? done ? 'Your desk is waiting, and so is your chair.' : `Your next shift is “${d.title}”.` : 'All you have to do is point at cars and stand up straight. What could go wrong?'];
}
function title() { shift = desk = null; world.sit(false); world.reset(); $('intro').replaceChildren(...opening()); $('renew').hidden = !save.person; go('title'); }

// ---------- Form 7-B ----------
let draft: Person = save.person ?? randomPerson(), pending = 0;
function rows() {
  $('rows').replaceChildren(...FORM.filter(r => r.key !== (draft.madam ? 'shave' : 'bun')).map(r => {
    const d = el('div'), o = el('output'), step = (k: number) => { const n = r.options.length, v = (draft[r.key] + k + n) % n; if (r.options[v]!.value === TAKEN) { deny(o); return; } draft = { ...draft, [r.key]: v }; paint(); preview(); if (r.key === 'madam' || r.key === 'build') world.cams.whole = 3; if (r.key === 'madam') { rows(); $('rows').children[1]!.querySelectorAll('button')[k > 0 ? 1 : 0]!.focus(); } }, paint = () => { const q = r.options[draft[r.key]]!; o.replaceChildren(); if (r.swatch) { const i = el('i'); i.style.background = `#${q.value.toString(16).padStart(6, '0')}`; o.append(i); } o.append(q.label); };
    const b = (s: string, k: number, name: string) => { const x = el('button', s) as HTMLButtonElement; x.type = 'button'; x.setAttribute('aria-label', `${name} ${r.label.toLowerCase()}`); x.onclick = () => step(k); return x; }; paint(); d.append(el('span', r.label), b('‹', -1, 'Previous'), o, b('›', 1, 'Next')); return d;
  }));
}
/** The moustache belongs to somebody. */
let denied = 0; function deny(o: HTMLElement) { clearTimeout(denied); o.replaceChildren('Moustache'); const s = $('stamp'); s.hidden = false; s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; call('stamp'); call('tut'); input.bump('deny'); $('file').replaceChildren(line('Moustache', `Refused. Reserved for ${NAMES.leader}.`)); denied = window.setTimeout(() => { s.hidden = true; if (mode === 'form') { const all = () => [...$('rows').querySelectorAll('button')], at = all().indexOf(document.activeElement as HTMLButtonElement); rows(); all()[at]?.focus(); preview(); } }, 1700); }
const line = (a: string, b: string) => { const d = el('div'); d.append(el('dt', a), el('dd', b)); return d; };
function preview() { clearTimeout(pending); pending = window.setTimeout(() => world.person(draft), 60); $('file').replaceChildren(...dossier(draft).map(([a, b]) => line(a, b)), line('Family', family(draft).map(r => r.role.toLowerCase()).join(', ') + '. Noted.')); }
function form(fresh: boolean) { $('formnote').textContent = save.person ? `Form 7-B. Once you sign this, ${save.person.name} never existed, and neither did their family, prizes and shifts.` : 'Form 7-B. You already have the job. We just need to know who to blame.'; if (fresh) draft = randomPerson(); ($('name') as HTMLInputElement).value = draft.name; rows(); preview(); go('form'); }
function submit() {
  const name = ($('name') as HTMLInputElement).value.trim() || randomName(); save.person = { ...draft, name }; save.family = newFamily(); fromHome = null; save.unlocked = 0; save.best = {}; save.prizes = []; save.career = freshCareer(); store(save); clearTimeout(pending); world.person(save.person); call('stamp'); const rel = family(save.person);
  letter({ kind: 'none', who: -1, heading: 'Congratulations on your new job', text: `Dear ${name}, you never applied for this job. We think that is very modest of you. We found this photograph of your family and hung it in our office, where we can see it. ${rel[0]!.name}, who ${rel[0]!.habit}, looks well. Let us keep it that way.` }, () => film(() => play(0)));
}

// ---------- The film about you ----------
let showing = -1, onFilm: () => void = () => {};
function film(next: () => void) { shift = desk = null; onFilm = next; showing = -1; world.sit(false); world.reset(); world.screen(true); go('film'); sound.music.restart('anthem'); project(); }
/** The picture that belongs to this moment. After the last one the film is over. */
function project() { const all = reels(save.person!); let left = since, i = 0; while (i < all.length && left >= all[i]!.secs) left -= all[i++]!.secs; if (i === all.length) { endFilm(); return; } const reel = all[i]!; world.film = { reel, k: left / reel.secs }; if (i !== showing) { showing = i; $('caption').textContent = reel.text; call('babble', Math.min(26, Math.round(reel.text.length / 3.2))); } sound.music.heat = 0.1; sound.music.level = 0.45; sound.music.play('anthem'); }
function endFilm() { world.screen(false); world.reset(); sound.music.play(null); onFilm(); }

// ---------- The week ----------
/** One sitting at a time: a second press on a button must not open the next screen twice. */
let sitting = false;
async function portraits(then: () => void) { if (sitting) return; sitting = true; const p = save.person!, rel = family(p); $('load').classList.remove('gone'); $('loadtext').textContent = 'Asking your family to sit still'; bar(0); await world.album.shoot(p, rel, i => { bar((i + 1) / 5); }).finally(() => { sitting = false; }); $('load').classList.add('gone'); then(); }
function week() {
  void portraits(() => {
    const p = save.person!, rel = family(p), done = save.best.birthday && save.best.birthday > 1, fc = DAYS.filter(d => (save.best[d.id] ?? 0) >= 4).length;
    $('weekwho').textContent = `${p.name}, Traffic Conductor No. 7${fc ? ` · ${fc}/${DAYS.length} First Class` : ''}`; world.album.draw($('wall') as HTMLCanvasElement, rel, save.family); const away = save.family.filter(m => m.status === 'away').length, rev = save.family.filter(m => m.status === 'review').length;
    $('wallcap').textContent = away ? `${['', 'One', 'Two', 'Three', 'Four', 'All five'][away]} of your loved ones never existed. Finish a shift first class to get one back.` : rev ? 'The Ministry is thinking about one of them. Finish a shift first class and it will forget.' : `Everybody is home. Keep ${NAMES.short} happy and they will stay there.`; $('notes').hidden = !fromHome; if (fromHome) $('notes').replaceChildren(el('b', `${fromHome.who}: `), `“${fromHome.line}”`); $('wall').setAttribute('aria-label', `Family portrait: ${rel.map((r, i) => `${r.role} ${r.name}, ${save.family[i]!.status}`).join('; ')}`);
    const names = ['', 'Cone', 'Third class', 'Second class', 'First class'], items = DAYS.map((d, i) => { const li = el('li'), b = el('button') as HTMLButtonElement, open = i <= save.unlocked, best = save.best[d.id] ?? 0; b.disabled = !open; if (i === save.unlocked && !done) b.className = 'next'; const l = el('span'), r = el('span', open ? (best ? names[best] : 'New') : 'Later', 'r'); if (save.prizes.includes(d.id)) r.append(el('small', PRIZES[d.id]!.name, 'pin')); l.append(el('b', open ? d.title : '. . .'), el('small', open ? `${d.weekday}. ${d.order}` : 'You do not need to know this yet')); b.append(l, r); b.onclick = () => play(i); li.append(b); return li; });
    if (done) { const li = el('li'), b = el('button', '', 'next') as HTMLButtonElement, l = el('span'); l.append(el('b', 'The Desk'), el('small', 'Your office. Your chair. Your light.')); b.append(l, el('span', 'Promoted', 'r')); b.onclick = office; li.append(b); items.unshift(li); } const shown = items.slice(0, Math.min(items.length, save.unlocked + (done ? 2 : 2))); if (shown.length < items.length) { const n = items.length - shown.length; shown.push(el('li', `and ${n} more ${n === 1 ? 'shift' : 'shifts'} you do not need to know about`, 'more')); } $('days').replaceChildren(...shown); go('week'); $('days').querySelector('.next')?.scrollIntoView({ block: 'nearest' });
  });
}
function openFile() {
  const p = save.person!, c = save.career, fc = DAYS.filter(d => (save.best[d.id] ?? 0) >= 4).length, list = commendations(c, save.best, save.family, save.prizes);
  $('dossub').textContent = `${p.name} · Traffic Conductor No. 7 · ${list.filter(x => x.earned).length}/${list.length} commendations`;
  $('dosstats').replaceChildren(...([
    ['Shifts worked', c.shifts], ['First-class shifts', `${fc} / ${DAYS.length}`], ['Vehicles directed', c.through], ['Collisions', c.crashes],
    ...(met() ? [['Bee stings', c.stings]] : []), ['Longest pose', `${c.bestStill} s`], ['Cones issued', c.cones], ...(c.promoted ? [['Forms approved', c.stamped], ['Nothing checked', c.nothings]] : []), ['Prizes', `${save.prizes.length} / ${DAYS.length}`],
  ] as [string, string | number][]).map(([a, b]) => line(a, String(b))));
  $('dosmedals').replaceChildren(...list.map(m => { const li = el('li', '', m.earned ? 'on' : ''), secret = !m.earned && (m.id === 'apiary' ? !met() : (m.id === 'stamp' || m.id === 'nothing') && !c.promoted); li.append(el('b', m.earned ? `${m.title}: awarded` : secret ? 'Secret' : m.title), el('small', secret ? 'You do not need to know about this yet.' : m.detail)); return li; }));
  go('dossier');
}

// ---------- A shift ----------
const report: Reporter = {
  say(text, secs = 5) { hud.say(text, secs); call('babble', Math.min(26, Math.round(text.length / 3.2))); }, hint: r => hud.hint(r), pop: (x, bad) => hud.pop(x, bad), sound: (n, a, side) => { call(n, a, side); if (n === 'sting') { sound.music.play(null); sound.music.collapse(); world.cams.shake = 0.7; } }, bump: (kind, side) => input.bump(kind, side),
  photo: (k, s, d, at) => world.snapshot(k, s, d, at), honk: r => hud.honk(r), tip: i => world.city.tip(i), crash(x, z) { world.traffic.puff(x, 0.8, z); world.cams.shake = 1; }, restart: n => sound.music.restart(n), folded(x, z) { world.traffic.puff(x, 0.5, z, 5, 0.5); },
};
const motion = new Motion(a => { (input.pressed as Record<string, boolean>)[a] = true; }), motionOn = () => input.device === 'touch' && motion.works && motion.mode !== 'off' && !shift?.gym;
const hands: Hands = { get sticks() { return input.sticks; }, get speed() { const m = motionOn() ? motion.shake(performance.now() / 1000) : 0; return m ? [Math.max(input.speed[0]!, m), input.speed[1]!] : input.speed; }, take: a => input.take(a), get drift() { return input.device === 'keys' ? 0.5 : 0.85; }, get smile() { return input.smile; } };
function play(i: number) { actLabel('swat', 'Swat'); actLabel('whistle', 'Whistle'); hud.learn(known(save.unlocked)); day = i; desk = null; world.sit(false); world.reset(); sound.start(); sound.music.restart('king'); sound.music.restart('bee'); shift = new Shift(DAYS[i]!.script, world, report, Math.random, level(i)); coneT = 0; go('play'); (document.activeElement as HTMLElement | null)?.blur(); }
function finish() {
  const s = shift!, g = grade(s.dignity, s.cone), rel = family(save.person!), photo = world.flush(), rank = { cone: 1, poor: 2, fair: 3, good: 4 }[g], d = DAYS[day]!, first = !(save.best[d.id]! > 1); const [h, sub] = story(photo.kind, day), v = consequence(g, save.family, rel);
  const clean = !s.cone && !s.stats.marks, prize = PRIZES[d.id]!, won = clean && !save.prizes.includes(d.id); if (won) { save.prizes.push(d.id); world.wear(save.prizes); }
  const record = save.career.bestStill; recordShift(save.career, s); save.best[d.id] = Math.max(save.best[d.id] ?? 0, rank); if (!s.cone) save.unlocked = Math.max(save.unlocked, Math.min(DAYS.length - 1, day + 1)); store(save); $('mast').textContent = NAMES.paper; $('folio').textContent = `${NAMES.paper}, ${d.weekday}`; $('lead').textContent = LEADS[d.id]![0]; $('leadtext').textContent = LEADS[d.id]![1]; $('picture').replaceChildren(world.postcard(day)); $('briefs').replaceChildren(...briefs(day).map(([a, b]) => { const e = el('div'); e.append(el('b', a), el('p', b)); return e; })); $('ears').textContent = `${d.weekday} · Price: compulsory · Weather: ${WEATHER[d.id]}`; $('head').textContent = s.cone ? 'Traffic cone gets new job' : h; $('sub').textContent = s.cone ? `It has replaced Conductor No. 7, and has not scratched itself once. Also inside: “${h}.”` : sub;
  photo.canvas.setAttribute('role', 'img'); photo.canvas.setAttribute('aria-label', 'Press photograph of the shift'); $('photo').replaceChildren(photo.canvas); review(s, g, day, clean ? `${MEDALS[g]}, and ${prize.name.toLowerCase()}` : MEDALS[g], record, met());
  const r = reactions(g, save.family, rel, day); fromHome = r.length ? r[day % r.length]! : null;
  const promoted = d.id === 'birthday' && !s.cone; const home = (next: () => void) => won ? () => reward(day, next) : next;
  $('newsok').textContent = promoted ? 'Open the envelope' : 'Open your mail'; after = promoted ? () => (first ? letter({ kind: 'none', who: -1, heading: 'You have been promoted', text: `Dear ${save.person!.name}, ${NAMES.leader} has noticed that you are still there. From now on you will run the national traffic light. You will do it indoors, in a chair. Please thank your arms and put them down.` }, () => afterwards(v, home(office))) : afterwards(v, home(week))) : () => afterwards(v, home(week)); sound.music.play(null); turn(false); go('news'); call('snap'); verdict = g === 'cone' ? 'tut' : 'good';
}
let verdict = 'good';
/** What somebody at home said about the last shift. It is read out under their photograph. */
let fromHome: { who: string; line: string } | null = null;
/** The front page first, then page 9. The button that turned the page must not be pressed again while it is in the air. */
function turn(over: boolean) { const f = $('front'), b = $('turnpage') as HTMLButtonElement; $('review').hidden = !over; b.disabled = over; f.classList.toggle('turned', over); f.hidden = false; f.inert = over; if (over) { $('news').scrollTop = 0; $('newsok').focus({ preventScroll: true }); } }
const afterwards = (v: Verdict, next: () => void) => { if (v.kind === 'none') next(); else letter(v, next, v.kind === 'last' ? ' That was everybody. Your home will be much easier to keep tidy.' : ''); };
let onLetter: () => void = () => {};
/** A perfect shift is rewarded in proportion to the budget. */
function reward(i: number, next: () => void) { const id = DAYS[i]!.id, p = PRIZES[id]!, c = $('letterpic') as HTMLCanvasElement; onLetter = next; paintPrize(c, id); c.setAttribute('aria-label', `${p.name}, on a very large cushion`); $('letterfrom').textContent = 'Ministry of Gratitude'; $('letterhead').textContent = 'You have won a prize'; $('lettertext').textContent = `Dear ${save.person!.name}, nothing went wrong today. We checked twice. Please accept ${p.name[0]!.toLowerCase()}${p.name.slice(1)}. ${p.text} ${thanks(i)}`; $('letterok').textContent = 'Be grateful'; go('letter'); call('pin'); input.bump('puff'); }
function letter(v: Verdict, next: () => void, extra = '') { void portraits(() => { onLetter = next; $('letterfrom').textContent = 'Ministry of Family Continuity'; $('letterok').textContent = 'Thank the Ministry'; $('letterhead').textContent = v.heading; $('lettertext').textContent = v.text + extra; const c = $('letterpic') as HTMLCanvasElement; world.album.draw(c, family(save.person!), save.family, v.who); c.setAttribute('aria-label', 'Your family portrait'); go('letter'); if (v.kind === 'taken' || v.kind === 'last') call('stamp'); }); }

// ---------- The promotion ----------
const actLabel = (a: string, x: string) => { document.querySelector(`#acts [data-act=${a}]`)!.textContent = x; };
function office() {
  void portraits(() => {
    shift = null; world.reset(); const c = document.createElement('canvas'); c.width = 1200; c.height = 860; world.album.draw(c, family(save.person!), save.family); world.office.portrait(c); world.sit(true); world.rehearse('office'); world.cams.snap(); sound.start(); actLabel('swat', 'Light'); actLabel('whistle', 'Stamp');
    desk = new Desk({ say: report.say, hint: r => hud.hint(r), sound: n => report.sound(n), bump: report.bump, crash: report.crash, bee: on => { if (on) sound.music.restart('bee'); } }); go('office'); (document.activeElement as HTMLElement | null)?.blur();
  });
}
function retire() {
  const home = save.family.filter(m => m.status !== 'away').length, n = desk!.through, st = desk!.stamped, no = desk!.nothings; recordDesk(save.career, desk!, save.family); store(save); world.sit(false); desk = null; world.reset();
  const extra = `${st ? `, stamped ${st} ${st === 1 ? 'form' : 'forms'}` : ''}${no ? `, and pressed the button that does nothing ${no} ${no === 1 ? 'time' : 'times'}` : ''}`;
  letter({ kind: 'none', who: -1, heading: 'Employee of the month', text: `You let ${n} ${n === 1 ? 'car' : 'cars'} through, sitting down${extra}. ${home === 5 ? 'Your whole family came and waved at your window. You waved back. We allowed it.' : home ? `The ${home === 1 ? 'one relative' : `${home} relatives`} you still have came and waved at your window. The others send turnips.` : 'On your desk is a photograph of five very healthy plants.'} Thank you for standing.` }, title);
}

// ---------- Settings ----------
const label = () => { $('mute').textContent = `Sound: ${save.settings.sound ? 'on' : 'off'}`; $('music').textContent = `Orchestra: ${save.settings.music ? 'on' : 'sent home'}`; $('rumble').textContent = `Rumble: ${save.settings.rumble ? 'on' : 'off'}`; $('motion').textContent = `Turning the phone: ${({ off: 'off', sitting: 'on, for sitting', standing: 'on, for standing' } as const)[save.settings.motion]}`; $('quality').textContent = `Picture: ${save.settings.quality ?? 'automatic'}`; };
function apply() { sound.mute(!save.settings.sound); sound.music.on = save.settings.music; input.rumbleOn = save.settings.rumble; motion.mode = save.settings.motion; device(); label(); store(save); }
let picked: Quality; function quality() { const o = [null, 'low', 'medium', 'high'] as const, q = o[(o.indexOf(save.settings.quality) + 1) % 4]!; save.settings.quality = q; world.stage.setQuality(q ?? picked); apply(); }
function pause(on: boolean) { paused = on; input.clear(); const playing = mode === 'play' || mode === 'office'; void awake(playing && !on); $('pause').hidden = !on; $('pausehead').textContent = playing ? 'Paused' : 'Settings'; $('resume').textContent = playing ? 'Keep standing' : 'Done'; $('quit').hidden = !playing; $('rules').hidden = mode !== 'play'; hud.rules(); if (on) { sound.hush(); $('resume').focus(); } else { if (playing) (document.activeElement as HTMLElement | null)?.blur(); } }
function device() { const d = input.device as string, ps = (input as unknown as { padStyle: string }).padStyle; document.body.dataset.device = d; document.body.dataset.pad = ps; document.body.dataset.motion = motionOn() ? 'on' : 'off'; $('motion').hidden = !(d === 'touch' && motion.works); hud.letters = input.letters; hud.rename(d, ps, motionOn()); for (const k of document.querySelectorAll<HTMLElement>('[data-keys]')) k.textContent = k.dataset.keys!.split(' ').map(c => (input.letters as Record<string, string>)[c] ?? c[3]).join(''); $('padstate').textContent = input.pad ? (input.canRumble ? 'Controller connected, with rumble.' : 'Controller connected. This browser gives no rumble; Chrome and Edge do.') : input.blocked ? 'This page may not use controllers.' : d === 'touch' ? 'Best with a controller. On a phone, turn it sideways.' : 'Press a button on your controller to use it.'; }

// ---------- Moving about the menus with a controller ----------
let nav = 0;
function menus(dt: number) {
  const root = paused ? $('pause') : mode === 'title' || mode === 'form' || mode === 'week' || mode === 'dossier' || mode === 'news' || mode === 'letter' || mode === 'film' ? $(mode) : null; if (!root) return; const pad = input.device === 'pad'; if (input.take('back') || (pad && (paused || since > 0.4) && input.take('nothing'))) { if (paused) pause(false); else $(({ form: 'formback', week: 'weekback', dossier: 'dosback', film: 'filmskip' } as Record<string, string>)[mode] ?? '')?.click(); return; } if (!pad && input.take('start') && paused) { pause(false); return; }
  const s = pad ? input.sticks[0]! : { x: 0, y: 0 }, dir = input.take('up') ? [0, -1] : input.take('down') ? [0, 1] : input.take('left') ? [-1, 0] : input.take('right') ? [1, 0] : null; nav -= dt; let d = dir; if (!d && Math.hypot(s.x, s.y) > 0.6) { if (nav <= 0) { d = Math.abs(s.x) > Math.abs(s.y) ? [Math.sign(s.x), 0] : [0, -Math.sign(s.y)]; nav = 0.24; } } else if (Math.hypot(s.x, s.y) < 0.3) nav = 0; if (!pad && !d) return;
  const all = [...root.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter(b => b.offsetParent); let at = document.activeElement as HTMLElement | null; if (!at || !all.includes(at as HTMLButtonElement)) { at = root.querySelector<HTMLElement>('.next, .main') ?? all[0] ?? null; at?.focus(); }
  if (d && at) { const a = at.getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2; let best: HTMLElement | null = null, cost = 1e9; for (const b of all) { if (b === at) continue; const r = b.getBoundingClientRect(), dx = r.x + r.width / 2 - ax, dy = r.y + r.height / 2 - ay, f = dx * d[0]! + dy * d[1]!, o = Math.abs(dx * d[1]!) + Math.abs(dy * d[0]!); if (f < 6) continue; const c = f + o * 1.6; if (c < cost) { cost = c; best = b; } } if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); call('click'); } }
  if (pad && since > 0.4 && input.take('swat')) (document.activeElement as HTMLElement | null)?.click(); if (input.take('start') && paused) pause(false);
}

// ---------- The loop ----------
function noise(dt: number) {
  const s = shift, m = sound.music; if (desk) { m.heat = 0.35; m.level = 0.7; m.play(desk.bee === 'on' ? 'bee' : null); sound.bee(desk.bee === 'on' ? 0.5 : 0, 0.1, 175, t); input.rumble({ ...NOTHING, landed: desk.bee === 'on', anger: 0.1 }); return; } if (!s || s.cone || s.over) { sound.hush(); input.rumble(NOTHING); return; }
  const b = s.bee, landed = b.state === 'land', flying = b.state === 'orbit' || b.state === 'dive', heat = world.heat; m.heat = flying && !s.anthem ? 0.5 : clamp(heat + (landed ? 0.2 : 0), 0, 1); m.level = s.anthem ? 0.9 : flying ? 0.85 : 0.55 + heat * 0.45; if (s.routine) m.follow(s.routine.beat, s.routine.bpm); m.play(s.quiet > 0 ? null : s.routine ? 'rest' : s.anthem ? 'anthem' : flying ? 'bee' : s.silence !== null || landed ? 'king' : null);
  const h = world.head({ x: 0, y: 0, z: 0 }), dx = b.pos.x - h.x, dz = b.pos.z - h.z, dist = Math.hypot(dx, b.pos.y - h.y, dz), a = s.heading * Math.PI / 2, side = dx * Math.cos(a) + dz * Math.sin(a); sound.bee(b.state === 'gone' ? 0 : clamp(1.15 - dist * 0.32, 0.03, 1) * (landed ? 0.55 : 1), side / 1.6, landed ? 170 + b.anger * 160 : 225, t);
  // Engines: the loudest car of each road, on the side where it really is.
  for (let i = 0; i < 4; i++) { let loud = 0, v = 0, x = 0, z = 0; for (const c of s.traffic.cars) if (c.from === i && !c.wreck) { const l = clamp(1 - Math.abs(c.d) / 80, 0, 1) ** 1.5 * (0.3 + Math.min(1, c.v / 17) * 0.7); if (l > loud) { loud = l; v = c.v; x = c.x; z = c.z; } } sound.engine(i, loud, Math.min(1, v / 20), (x * Math.cos(a) + z * Math.sin(a)) / 18, x * Math.sin(a) - z * Math.cos(a) < -6); }
  input.rumble(feelOf(s, dist)); void dt;
}
function tick(dt: number) {
  t += dt; since += dt; motion.run(motionOn() && !paused && mode === 'play' && !!shift && !shift.cone && !shift.over, !!shift?.ceremony); input.update(dt || 0.016); menus(dt); const live = !paused && (mode === 'play' || mode === 'office'); if ((mode === 'play' || mode === 'office') && !paused && input.take('start')) pause(true);
  if (!paused) {
    if (mode === 'play' && shift) { for (let left = dt; left > 0; left -= 1 / 60) shift.step(Math.min(left, 1 / 60), hands); if (shift.cone && !coneT) { coneT = 2.4; world.becomeCone(); call('powerdown'); } if (coneT) { coneT -= dt; if (coneT <= 0) { finish(); } } else if (shift.over) finish(); }
    if (mode === 'office' && desk) { if (input.take('swat')) { desk.press(); world.office.push(); } if (input.take('stamp') || input.take('whistle')) { desk.stamp(); world.office.stamp(); } if (input.take('nothing')) { desk.nothing(); world.office.pushNothing(); } desk.update(dt); if (desk.over) retire(); }
    if (mode === 'film') project();
    world.update(dt, mode === 'film' ? 'film' : mode === 'form' ? 'form' : mode === 'office' ? 'office' : mode === 'play' ? 'play' : shift && mode === 'news' ? 'play' : 'title', shift, desk, calm); if (live) noise(dt); hud.tick(dt); sound.music.update();
  }
  const c = world.cams; if (mode !== 'play' && mode !== 'office' && mode !== 'form' && mode !== 'film' && mode !== 'title') c.faceRect = null; hud.monitor((mode === 'play' || mode === 'office') && c.faceRect ? c.faceRect : null, c.split > 0.5, desk ? 1 : Math.min(1, Math.max(c.pip, c.split) * 2)); if (mode === 'play' && shift) hud.show(shift, c.split > 0.5, dt); else for (const e of document.querySelectorAll<HTMLElement>('.chip,#clock')) e.hidden = true;
}
let last = 0; const covered = () => (mode === 'week' || mode === 'dossier' || mode === 'letter' || mode === 'news') && since > 0.5;
function frame(now: number) { const ms = now - last; last = now; tick(Math.min(0.05, ms / 1000)); if (!covered() || Math.floor(now / 100) !== Math.floor((now - ms) / 100)) world.draw(); if (!covered() && !paused) world.stage.pace(ms); }

async function boot() {
  document.body.dataset.device = input.device; world = await World.create($('view') as HTMLCanvasElement, (k, s) => { bar(k); $('loadtext').textContent = s; }); picked = world.stage.quality; if (save.settings.quality) world.stage.setQuality(save.settings.quality); if (save.person) world.person(save.person, save.prizes); apply();
  bar(0.97); $('loadtext').textContent = 'Rehearsing the spontaneity'; await new Promise(f => setTimeout(f, 30)); world.rehearse(); world.fit(!save.settings.quality); if (!save.settings.quality) picked = world.stage.quality;
  $('start').onclick = () => { void askForMotion(); sound.start(); if (save.person) week(); else form(false); }; $('renew').onclick = () => { sound.start(); form(true); }; $('dice').onclick = () => { const n = randomName(); ($('name') as HTMLInputElement).value = n; draft = { ...draft, name: n, seed: Math.floor(Math.random() * 1e9) }; preview(); }; $('name').oninput = e => { draft = { ...draft, name: (e.target as HTMLInputElement).value || draft.name }; }; $('apply').onsubmit = e => { e.preventDefault(); submit(); }; $('formback').onclick = () => { clearTimeout(pending); if (save.person) world.person(save.person); title(); };
  $('weekback').onclick = title; $('openfile').onclick = openFile; $('dosback').onclick = week; $('dosfilm').onclick = () => film(openFile); $('filmskip').onclick = endFilm; $('settings1').onclick = $('settings2').onclick = () => pause(true); $('letterok').onclick = () => onLetter(); $('newsok').onclick = () => after(); $('turnpage').onclick = () => { turn(true); call('puff'); call(verdict); setTimeout(() => { if (mode === 'news' && !$('review').hidden) { call('stamp'); input.bump('stamp'); } }, 950); }; $('pageone').onclick = () => { turn(false); call('puff'); $('turnpage').focus({ preventScroll: true }); }; $('again').onclick = () => play(day); $('pauseBtn').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('quit').onclick = () => { pause(false); shift = desk = null; world.sit(false); world.reset(); week(); };
  $('mute').onclick = () => { save.settings.sound = !save.settings.sound; apply(); }; $('music').onclick = () => { save.settings.music = !save.settings.music; apply(); }; $('rumble').onclick = () => { save.settings.rumble = !save.settings.rumble; apply(); if (save.settings.rumble) input.bump('test'); }; $('quality').onclick = quality; $('motion').onclick = () => { const o: MotionMode[] = ['off', 'sitting', 'standing']; save.settings.motion = o[(o.indexOf(save.settings.motion) + 1) % 3]!; apply(); };
  input.bindTouch([$('zoneL'), $('zoneR')], [...document.querySelectorAll<HTMLElement>('#acts button')]); Object.assign(input, { onDevice: device, onBuzz: (s: number) => motion.buzz(performance.now() / 1000, s) }); listen(motion, device); device(); $('view').addEventListener('webglcontextlost', () => { if (!paused && (mode === 'play' || mode === 'office')) pause(true); }); $('view').addEventListener('webglcontextrestored', () => world.light()); addEventListener('gamepadconnected', device); addEventListener('gamepaddisconnected', () => { device(); if (input.device as string === 'pad' && !paused && (mode === 'play' || mode === 'office')) pause(true); }); addEventListener('resize', () => { world.stage.resize(); world.cams.snap(); }); document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); if (document.hidden && (mode === 'play' || mode === 'office')) pause(true); });
  title(); world.update(0.016, 'title', null, null, calm); world.draw(); $('load').classList.add('gone'); if (import.meta.env.DEV || location.hash === '#debug') Object.assign(window, { game: { motion, sound, title, world, save, input, hud, play, office, week, openFile, tick, form, film, get shift() { return shift; }, get desk() { return desk; }, get mode() { return mode; }, set stop(v: boolean) { stopped = v; } } }); (window as unknown as { ready: boolean }).ready = true; last = performance.now(); requestAnimationFrame(n => { last = n; loop(n); });
}
let stopped = false; function loop(n: number) { requestAnimationFrame(loop); if (!stopped) frame(n); }
boot().catch((e: unknown) => { console.error(e); $('loadtext').textContent = `The capital could not be built. ${e instanceof Error ? e.message.replace(/\.?$/, '.') : ''} Reload the page, or try Chrome or Edge.`; });
