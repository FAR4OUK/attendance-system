import { expect, it } from 'vitest';
import { toCsv } from '../../src/shared/csv';
import { cellFor, noticeFor, weekColumns } from '../../src/shared/status';

const base = { override: null, attended: false, weekOver: true, section: 2, sectionsHeld: [2] };

it('decides each cell', () => {
  expect(cellFor(base)).toBe('absent');
  expect(cellFor({ ...base, sectionsHeld: [3] })).toBe('blank');
  expect(cellFor({ ...base, section: null, sectionsHeld: [3] })).toBe('absent');
  expect(cellFor({ ...base, weekOver: false })).toBe('blank');
  expect(cellFor({ ...base, attended: true, sectionsHeld: [3] })).toBe('present');
  expect(cellFor({ ...base, override: 'excused' })).toBe('excused');
});

it('gives notices by absences, unless exempt', () => {
  expect([2, 3, 4, 5].map((n) => noticeFor(n, false))).toEqual(['none', 'first', 'second', 'suspended']);
  expect(noticeFor(5, true)).toBe('exempt');
});

it('makes one column per week that had a session, at most 12, from the term start', () => {
  const at = (date: string) => Date.parse(`${date}T10:00:00Z`);
  const starts = ['2026-09-01', '2026-09-27', '2026-09-28', '2026-10-11'].map(at);
  expect(weekColumns(starts, '2026-09-26', 'Africa/Cairo', 6)).toEqual(['2026-09-26', '2026-10-10']);
  const many = Array.from({ length: 15 }, (_, i) => at('2026-09-27') + i * 7 * 86_400_000);
  expect(weekColumns(many, '2026-09-26', 'Africa/Cairo', 6)).toHaveLength(12);
});

it('writes a spreadsheet file that cannot run formulas', () => {
  expect(toCsv([['=1+1', 'a,b']])).toBe('﻿\'=1+1,"a,b"\r\n');
  expect(toCsv([['+2', '-3', '@x', 'say "hi"']])).toBe('﻿\'+2,\'-3,\'@x,"say ""hi"""\r\n');
});

it('keeps a typed name in one cell where the list separator is a semicolon', () => {
  expect(toCsv([['x;=1+1']])).toBe('﻿"x;=1+1"\r\n');
});
