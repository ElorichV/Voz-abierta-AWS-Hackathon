import { validateSample, type LandmarkSample } from './landmarks';

export const SAMPLE_STORAGE_KEY = 'voz-abierta-studio.samples.v1';

export function loadLocalSamples(storage?: Pick<Storage, 'getItem'>): LandmarkSample[] {
  try {
    const value: unknown = JSON.parse((storage ?? window.localStorage).getItem(SAMPLE_STORAGE_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter(validateSample) : [];
  } catch {
    return [];
  }
}

export function saveLocalSample(sample: LandmarkSample, storage?: Pick<Storage, 'getItem' | 'setItem'>): void {
  if (!validateSample(sample)) throw new Error('Muestra inválida');
  const target = storage ?? window.localStorage;
  target.setItem(SAMPLE_STORAGE_KEY, JSON.stringify([...loadLocalSamples(target), sample]));
}
