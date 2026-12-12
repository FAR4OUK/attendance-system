import { expect, it } from 'vitest';
import { normaliseId } from '../../src/shared/ids';

it('converts Arabic and Persian digits and trims', () => {
  expect(normaliseId(' ١٢٣٤ ')).toBe('1234');
  expect(normaliseId('۱۲۳')).toBe('123');
});

it('rejects anything that is not only digits', () => {
  for (const bad of ['', '12a4', '-5', '1 2', '1'.repeat(21)]) expect(normaliseId(bad)).toBeNull();
});
