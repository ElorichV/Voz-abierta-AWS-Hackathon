import signs from '../lexicon/signs.json';
import alphabet from '../lexicon/alphabet_lsm.json';

export interface SignEntry {
  id: string;
  gloss: string;
  spanishText: string;
  category: 'saludo' | 'aula' | 'emergencia';
  aliases?: string[];
}

export const LEXICON: SignEntry[] = signs as SignEntry[];
export const ALPHABET = Object.keys(alphabet.letras).filter((letter) => !letter.startsWith('NUM_')).sort((a, b) => a.localeCompare(b, 'es'));
const letters = new Set(ALPHABET);

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFC')
    .replace(/ñ/g, '\uE000')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\uE000/g, 'ñ')
    .replace(/[^a-zñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const normalizeText = norm;

const aliasIndex = new Map<string, SignEntry>();
for (const sign of LEXICON) {
  aliasIndex.set(norm(sign.spanishText), sign);
  for (const alias of sign.aliases ?? []) aliasIndex.set(norm(alias), sign);
}

export function fingerspell(input: string): string[] {
  return (norm(input).toUpperCase().match(/LL|RR|[A-ZÑ]/g) ?? [])
    .filter((letter) => letters.has(letter))
    .map((letter) => `LETRA_${letter}`);
}

export function textToGloss(input: string): string[] {
  const cleaned = norm(input);
  if (!cleaned) return [];
  if (cleaned.startsWith('soy ')) return ['YO', ...fingerspell(cleaned.slice(4))];

  const direct = aliasIndex.get(cleaned);
  if (direct) return [direct.gloss];

  const glosses: string[] = [];
  const words = cleaned.split(' ');
  const maxWords = Math.max(...Array.from(aliasIndex.keys(), (alias) => alias.split(' ').length));
  for (let i = 0; i < words.length;) {
    let size = Math.min(maxWords, words.length - i);
    while (size > 1 && !aliasIndex.has(words.slice(i, i + size).join(' '))) size--;
    const hit = aliasIndex.get(words.slice(i, i + size).join(' '));
    glosses.push(...(hit ? [hit.gloss] : fingerspell(words[i])));
    i += size;
  }
  return glosses;
}

// Dedup de glosas consecutivas para que el visor no repita.
export function toGlossSequence(input: string): string[] {
  const seq = textToGloss(input);
  return seq.filter((g, i) => g.startsWith('LETRA_') || i === 0 || g !== seq[i - 1]);
}
