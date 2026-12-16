import { expect, it } from 'vitest';
import { greetingOffset, signs } from './motion';

it('conserva las poses y deja que la mano pase por el punto intermedio de HOLA sin detenerse', () => {
  const [start, middle, end] = signs.HOLA;
  const before = greetingOffset(middle.t - 0.001)[0];
  const at = greetingOffset(middle.t)[0];
  const after = greetingOffset(middle.t + 0.001)[0];
  expect(greetingOffset(start.t)).toEqual([0, 0, 0]);
  expect(greetingOffset(middle.t)).toEqual(middle.R.offset);
  expect(before - at).toBeGreaterThan(0.00004);
  expect(at - after).toBeGreaterThan(0.00004);
  expect(before - at).toBeCloseTo(at - after, 5);
  expect(greetingOffset(end.t)).toEqual(end.R.offset);
  expect(greetingOffset(end.t + 0.1)).toEqual(end.R.offset);
});
