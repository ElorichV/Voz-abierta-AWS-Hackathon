import { describe, expect, it } from 'vitest';
import { LEXICON, textToGloss, toGlossSequence } from './gloss';

describe('textToGloss', () => {
  it('tiene léxico escolar de >=20 señas', () => {
    expect(LEXICON.length).toBeGreaterThanOrEqual(20);
  });

  it('mapea frases directas y aliases', () => {
    expect(textToGloss('hola')).toEqual(['HOLA']);
    expect(textToGloss('¿Cómo estás?')).toEqual(['COMO_ESTAS']);
    expect(textToGloss('me duele')).toEqual(['DOLOR']);
  });

  it('ignora acentos, mayúsculas y puntuación', () => {
    expect(textToGloss('¡GRACIAS!')).toEqual(['GRACIAS']);
    expect(textToGloss('Adiós.')).toEqual(['ADIOS']);
  });

  it('mapea multi-palabra y deletrea lo desconocido', () => {
    expect(textToGloss('hola maestro')).toEqual(['HOLA', 'MAESTRO']);
    const seq = textToGloss('hola zyzzyva');
    expect(seq[0]).toBe('HOLA');
    expect(seq.slice(1).every((g) => g.startsWith('LETRA_'))).toBe(true);
  });

  it('toGlossSequence deduplica consecutivas', () => {
    expect(toGlossSequence('si si maestro')).toEqual(['SI', 'MAESTRO']);
  });

  it('texto vacío regresa []', () => {
    expect(textToGloss('   ')).toEqual([]);
  });
});
