import { describe, expect, it } from 'vitest';
import { ALPHABET, LEXICON, fingerspell, textToGloss, toGlossSequence } from './gloss';
import source from '../lexicon/alphabet_lsm.json';
import rig from '../lexicon/hand-rig.json';
import { letterOf, playableGlosses, signs, stepTime } from '../three/motion';

describe('textToGloss', () => {
  it('conserva Ñ y reconoce los dígrafos sin cruzar palabras', () => {
    expect(fingerspell('Lluvia, perro y n\u0303; l l')).toEqual(
      'LL U V I A P E RR O Y Ñ L L'.split(' ').map((l) => `LETRA_${l}`),
    );
    expect(toGlossSequence('zz')).toEqual(['LETRA_Z', 'LETRA_Z']);
  });

  it('separa la seña YO del deletreo de nombres, aunque sean palabras del catálogo', () => {
    expect(textToGloss('Soy Axel')).toEqual(['YO', 'LETRA_A', 'LETRA_X', 'LETRA_E', 'LETRA_L']);
    expect(textToGloss('Soy Mar')).toEqual(['YO', 'LETRA_M', 'LETRA_A', 'LETRA_R']);
  });

  it('puede emitir las 29 letras de la fuente, sin números', () => {
    const expected = 'A B C D E F G H I J K L LL M N Ñ O P Q R RR S T U V W X Y Z'.split(' ');
    expect(new Set(ALPHABET)).toEqual(new Set(expected));
    expect(new Set(Object.keys(source.letras).filter((key) => !key.startsWith('NUM_')))).toEqual(new Set(expected));
    expect(fingerspell(ALPHABET.join(' '))).toEqual(ALPHABET.map((l) => `LETRA_${l}`));
    for (const letter of ALPHABET) {
      const gloss = `LETRA_${letter}`;
      expect(rig.shapes).toHaveProperty(letterOf(gloss)!.shape);
      expect(stepTime(gloss)).toBe(700);
    }
  });

  it('reproduce las frases de demo y deletrea entradas sin pose disponible', () => {
    expect(playableGlosses(textToGloss('Hola, ¿cómo estás?'))).toEqual(['HOLA', 'COMO_ESTAS']);
    expect(signs).toHaveProperty('YO');
    expect(playableGlosses(['TAREA'])).toEqual(fingerspell('tarea'));
  });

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
