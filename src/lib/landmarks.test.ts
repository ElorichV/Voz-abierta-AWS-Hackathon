import { describe, expect, it } from 'vitest';
import { buildSample, normalizeHand, validateSample, type LandmarkPoint } from './landmarks';
import { loadLocalSamples, saveLocalSample, SAMPLE_STORAGE_KEY } from './localSamples';

const hand = (dx = 0): LandmarkPoint[] =>
  Array.from({ length: 21 }, (_, i) => ({ x: dx + i * 0.01, y: i * 0.02, z: 0 }));

describe('normalizeHand', () => {
  it('deja la muñeca en el origen y es invariante a traslación', () => {
    const a = normalizeHand(hand(0));
    const b = normalizeHand(hand(5));
    expect(a[0]).toEqual({ x: 0, y: 0, z: 0 });
    expect(b[9].x).toBeCloseTo(a[9].x, 6);
    expect(b[9].y).toBeCloseTo(a[9].y, 6);
  });

  it('rechaza manos que no tienen 21 puntos', () => {
    expect(() => normalizeHand(hand(0).slice(0, 20))).toThrow();
  });
});

describe('buildSample + validateSample', () => {
  it('produce una muestra válida del esquema v1', () => {
    const sample = buildSample('s01', [{ t: 0, hands: [hand()] }, { t: 33, hands: [hand()] }], 'derecha', 'CDMX');
    expect(validateSample(sample)).toBe(true);
    expect(sample.frameCount).toBe(2);
    expect(sample.durationMs).toBe(33);
  });

  it('rechaza esquemas corruptos', () => {
    expect(validateSample(null)).toBe(false);
    expect(validateSample({ schemaVersion: 2 })).toBe(false);
    const s = buildSample('s01', [{ t: 0, hands: [hand()] }], 'derecha');
    expect(validateSample({ ...s, frameCount: 9 })).toBe(false);
    expect(validateSample({ ...s, handedness: 'pies' })).toBe(false);
    expect(validateSample({ ...s, frames: [{ t: 0, hands: [null] }] })).toBe(false);
    expect(validateSample({ ...s, frames: [{ t: 0, hands: [] }] })).toBe(false);
  });

  it('restaura las muestras después de recargar y descarta registros inválidos', () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    const sample = buildSample('s01', [{ t: 0, hands: [hand()] }], 'derecha');
    storage.setItem(SAMPLE_STORAGE_KEY, '[{"schemaVersion":2}]');
    saveLocalSample(sample, storage);
    expect(loadLocalSamples({ getItem: storage.getItem })).toEqual([sample]);
  });
});
