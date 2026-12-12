import { expect, it } from 'vitest';
import { makeQrToken, readQrToken } from '../../src/shared/qrToken';

const t0 = 1_800_000_000_000;

it('is accepted for 20 seconds and then rejected', async () => {
  const token = await makeQrToken(7, t0, 's');
  expect(await readQrToken(token, t0 + 19_000, 's')).toBe(7);
  expect(await readQrToken(token, t0 + 21_000, 's')).toBeNull();
});

it('changes every 10 seconds', async () => {
  expect(await makeQrToken(7, t0, 's')).toBe(await makeQrToken(7, t0 + 9_999, 's'));
  expect(await makeQrToken(7, t0, 's')).not.toBe(await makeQrToken(7, t0 + 10_000, 's'));
});

it('rejects altered or foreign tokens', async () => {
  const token = await makeQrToken(7, t0, 's');
  expect(await readQrToken(token.replace(/^7/, '8'), t0, 's')).toBeNull();
  expect(await readQrToken(token, t0, 'other')).toBeNull();
  expect(await readQrToken('rubbish', t0, 's')).toBeNull();
});
