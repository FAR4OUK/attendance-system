import { expect, it } from 'vitest';
import { weekKey } from '../../src/shared/weeks';

it('starts a new week at Saturday midnight in Cairo', () => {
  expect(weekKey(Date.parse('2026-12-11T21:59:00Z'), 'Africa/Cairo', 6)).toBe('2026-12-05');
  expect(weekKey(Date.parse('2026-12-11T22:00:00Z'), 'Africa/Cairo', 6)).toBe('2026-12-12');
});

it('follows the chosen first day', () => {
  expect(weekKey(Date.parse('2026-12-12T12:00:00Z'), 'Africa/Cairo', 1)).toBe('2026-12-07');
});
