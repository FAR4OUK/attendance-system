import { describe, expect, it } from 'vitest';
import { decideLocation, distanceM } from '../../src/shared/location';

describe('decideLocation with a 250 m radius', () => {
  it.each([
    [100, 50, 'accept'], [250, 200, 'accept'], [100, 201, 'accept_flag'], [100, 3000, 'accept_flag'],
    [400, 200, 'accept_flag'], [700, 500, 'accept_flag'], [700, 501, 'reject'], [400, 100, 'reject'],
  ])('distance %i accuracy %i is %s', (d, a, want) => {
    expect(decideLocation(d, a, 250)).toBe(want);
  });
});

it('measures one degree of latitude', () => {
  expect(distanceM({ lat: 30, lon: 31 }, { lat: 31, lon: 31 })).toBeCloseTo(111195, -2);
});
