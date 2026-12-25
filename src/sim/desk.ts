// The last job in the game. One light, two directions, forms to stamp, and a button that does nothing. It cannot be lost.
import { Traffic } from './traffic';

export interface DeskReport { say(t: string, secs?: number): void; hint(t: string): void; sound(n: string, a?: number): void; bump(s: number, w: number, ms: number): void; crash(x: number, z: number): void; bee(on: boolean): void }
export interface DeskForm { title: string; stamped: boolean; age: number }

const FORMS = ['PERMIT TO STAND', 'DENIAL OF FOG', 'TURNIP REQUISITION', 'SECOND CHAIR REQUEST', 'BEE TRANSFER ORDER', 'QUIET APPLAUSE'] as const;
const NOTHING_LINES: Record<number, string> = {
  1: 'That button does nothing. Thank you for checking.',
  3: 'Still nothing. You are very thorough.',
  6: 'The Ministry of Nothing has noted your enthusiasm.',
  10: 'It has been connected to nothing since 1974. Please carry on.',
};

export class Desk {
  readonly traffic: Traffic; t = 0; /** Which road is green: 0 is front and back, 1 is the sides, null is between. */ go: number | null = 0;
  bee: 'none' | 'on' | 'gone' = 'none'; presses = 0; stamped = 0; nothings = 0; through = 0; stung = false; watched = false; over = false;
  form: DeskForm | null = { title: FORMS[0], stamped: false, age: 0 };
  private change = 0; private next = 0; private beeAt = 0; private cue = 0; private spawn = 1.5; private nextForm = 1; private formWait = 0;
  constructor(private out: DeskReport, private random: () => number = Math.random) { this.traffic = new Traffic(random); this.traffic.patience = 7; }

  press() {
    this.presses++; this.out.sound('click'); this.out.bump(0.25, 0.4, 90);
    if (this.bee === 'on') { this.bee = 'gone'; this.stung = true; this.out.bee(false); this.out.sound('sting'); this.out.bump(1, 1, 700); this.out.say('The bee has been promoted above you.', 5); this.t = Math.max(this.t, 52); }
    if (this.change > 0) return; this.next = this.go === 0 ? 1 : 0; this.go = null; this.change = 1.1;
  }

  stamp() {
    this.out.sound('stamp');
    if (this.form && !this.form.stamped) {
      this.form.stamped = true; this.form.age = 0; this.stamped++; this.out.bump(0.45, 0.25, 110);
      if (this.stamped === 1) this.out.say('Approved. Nobody will read it, which is the point.', 4.5);
    } else this.out.bump(0.18, 0.12, 60);
  }

  nothing() {
    this.nothings++; this.out.sound('click'); this.out.bump(0.18, 0.28, 70);
    const line = NOTHING_LINES[this.nothings];
    if (line && this.bee !== 'on') this.out.say(line, 4.5);
  }

  update(dt: number) {
    this.t += dt; if (this.change > 0 && (this.change -= dt) <= 0) { this.go = this.next; this.out.sound('good'); }
    if (this.form) {
      this.form.age += dt;
      if (this.form.stamped && this.form.age > 1.5) { this.form = null; this.formWait = 4.5; }
    } else if (this.t < 54 && (this.formWait -= dt) <= 0) {
      this.form = { title: FORMS[this.nextForm++ % FORMS.length]!, stamped: false, age: 0 };
      this.out.sound('click');
    }
    const cues: [number, () => void][] = [
      [0.4, () => this.out.say('Congratulations. You are the operator of the nation’s traffic light. It has two opinions.', 7)],
      [5, () => this.out.hint('Press {light} for the light, {stamp} to stamp forms, {nothing} for nothing')],
      [15, () => { this.out.hint(''); this.out.say('You may sit. Sitting is a privilege. Please do it quietly.', 5); }],
      [26, () => this.out.say('Your old post has been filled by a cone. The cone sends its regards.', 5)],
      [34, () => { this.bee = 'on'; this.beeAt = 0; this.out.bee(true); this.out.hint('There is a bee on the button. You know what to do'); }],
      [55, () => { this.watched = true; this.out.hint(''); this.out.sound('gong'); this.out.say('He would like to know how you are settling in.', 6); }],
      [66, () => { this.over = true; }],
    ];
    while (this.cue < cues.length && this.t >= cues[this.cue]![0]) cues[this.cue++]![1]();
    if (this.bee === 'on' && (this.beeAt += dt) > 13) { this.bee = 'gone'; this.out.bee(false); this.out.say('The bee has left of its own accord. It was the best meeting you have ever had.', 6); }
    if ((this.spawn -= dt) <= 0 && this.traffic.cars.length < 7) { this.spawn = 2.4 + this.random() * 2.4; this.traffic.spawn(Math.floor(this.random() * 4), 'car', 80); }
    const open = [0, 1, 2, 3].map(i => i % 2 === this.go);
    this.traffic.update(dt, open, false, false, { through: () => { this.through++; }, honk: c => this.out.sound('horn', c.id), crash: (x, z) => { this.out.sound('crash'); this.out.crash(x, z); this.out.say('The light was right. The cars were early.', 4); } });
  }
}
