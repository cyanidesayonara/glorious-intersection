import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAYS, known } from '../src/data/days';
import { BRIEFS, briefs, LEADS } from '../src/data/front';
import { FORM, TAKEN } from '../src/data/people';
import { STORIES, story, WEATHER } from '../src/data/stories';

const page = readFileSync('index.html', 'utf8'), part = (id: string) => page.slice(page.indexOf(`id="${id}"`), page.indexOf('</section>', page.indexOf(`id="${id}"`)));

describe('what the player reads', () => {
  it('keeps the bee a secret until there is one', () => {
    for (const id of ['load', 'title', 'form']) expect(part(id), id).not.toMatch(/\bbees?\b|swat|whistle|smile/i); expect(page.match(/<meta name="description"[^>]*>/)![0]).not.toMatch(/\bbees?\b/i);
    expect(known(0)).toEqual([]); expect(known(1)).toEqual([]); expect(known(2)).toEqual(['swat']); expect(known(DAYS.length).sort()).toEqual(['smile', 'swat', 'whistle']);
  });
  it('only refuses a mustache in the row about shaving', () => {
    expect(FORM.filter(r => r.options.some(o => o.value === TAKEN)).map(r => r.key)).toEqual(['shave']);
  });
  it('has weather for every shift, and another story when the same thing happens the next day', () => {
    for (const [i, d] of DAYS.entries()) { expect(WEATHER[d.id], d.id).toBeTruthy(); for (const k of Object.keys(STORIES) as (keyof typeof STORIES)[]) expect(story(k, i)).not.toBe(story(k, i + 1)); }
  });
  it('prints a front page for every shift, without repeating itself or mentioning the bee', () => {
    const seen = DAYS.flatMap((d, i) => { expect(LEADS[d.id], d.id).toBeTruthy(); return briefs(i).map(b => b[1]); }); expect(new Set(seen).size).toBe(DAYS.length * 3);
    expect(JSON.stringify([LEADS, BRIEFS])).not.toMatch(/\bbees?\b/i);
  });
});
