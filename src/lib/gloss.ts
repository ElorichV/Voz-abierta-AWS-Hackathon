import signs from '../lexicon/signs.json';

export interface SignEntry {
  id: string;
  gloss: string;
  spanishText: string;
  category: 'saludo' | 'aula' | 'emergencia';
  aliases?: string[];
}

export const LEXICON: SignEntry[] = signs as SignEntry[];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!.,;:"]/g, '')
    .trim();

export const normalizeText = norm;

const aliasIndex = new Map<string, SignEntry>();
for (const sign of LEXICON) {
  aliasIndex.set(norm(sign.spanishText), sign);
  for (const alias of sign.aliases ?? []) aliasIndex.set(norm(alias), sign);
}

// Español -> secuencia de glosas LSM. Palabras sin seña se deletrean
// (dactilología) marcándolas con el prefijo "LETRA_".
export function textToGloss(input: string): string[] {
  const cleaned = norm(input);
  if (!cleaned) return [];

  const direct = aliasIndex.get(cleaned);
  if (direct) return [direct.gloss];

  const glosses: string[] = [];
  for (const word of cleaned.split(/\s+/)) {
    const hit = aliasIndex.get(word);
    if (hit) glosses.push(hit.gloss);
    else for (const ch of word) glosses.push(`LETRA_${ch.toUpperCase()}`);
  }
  return glosses;
}

// Dedup de glosas consecutivas para que el visor no repita.
export function toGlossSequence(input: string): string[] {
  const seq = textToGloss(input);
  return seq.filter((g, i) => i === 0 || g !== seq[i - 1]);
}
