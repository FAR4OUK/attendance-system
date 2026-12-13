import { expect, it } from 'vitest';
import { STATUS, statusText } from '../../src/client/lib/marks';
import { readTheme } from '../../src/client/lib/theme';

it('follows the device unless the person chose light or dark', () => {
  expect(readTheme(null)).toBe('device');
  expect(readTheme('dark')).toBe('dark');
  expect(readTheme('light')).toBe('light');
  expect(readTheme('purple')).toBe('device');
});

it('tells the four marks apart without colour', () => {
  const all = Object.values(STATUS);
  expect(all).toHaveLength(4);
  expect(new Set(all.map((s) => s.letter)).size).toBe(4);
  expect(new Set(all.map((s) => s.label)).size).toBe(4);
  expect(statusText(['present', 'absent', 'excused', 'blank'])).toBe('P A E –');
});
