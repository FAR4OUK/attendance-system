import { describe, expect, it } from 'vitest';
import { matches, oneAtATime, screenStep, unlockThenLocate } from '../../src/client/lib/flow';

describe('scan button', () => {
  it('runs once when tapped twice', async () => {
    let runs = 0;
    let finish = () => {};
    const record = oneAtATime(async () => {
      runs++;
      await new Promise<void>((done) => (finish = done));
    });
    const first = record();
    const second = record();
    finish();
    await Promise.all([first, second]);
    expect(runs).toBe(1);
    const third = record();
    finish();
    await third;
    expect(runs).toBe(2);
  });

  it('asks for the unlock straight from the tap, without waiting for the location', async () => {
    let asked = false;
    let found = (_: string) => {};
    const where = new Promise<string>((done) => (found = done));
    const both = unlockThenLocate(async () => { asked = true; return 'proof'; }, where);
    expect(asked).toBe(true);
    found('here');
    expect(await both).toEqual(['proof', 'here']);
  });
});

describe('lab screen', () => {
  const minute = 60_000;
  it('renews its code for half an hour, then stops asking the server', () => {
    expect(screenStep(null, 0)).toBe('new');
    expect(screenStep({ at: 1, since: 1 }, 5 * minute)).toBe('keep');
    expect(screenStep({ at: 1, since: 1 }, 10 * minute)).toBe('new');
    expect(screenStep({ at: 25 * minute, since: 1 }, 31 * minute)).toBe('stop');
    expect(screenStep({ at: 0, since: 1 }, 90 * minute)).toBe('keep');
  });
});

describe('table search', () => {
  it('finds an ID typed with Arabic digits', () => {
    const row = { name: 'Mona', collegeId: '900123' };
    expect(matches(row, '٩٠٠١٢٣')).toBe(true);
    expect(matches(row, 'mon')).toBe(true);
    expect(matches(row, '555')).toBe(false);
  });
});
