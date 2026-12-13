import alphabetData from '../lexicon/alphabet_lsm.json';
import signData from '../lexicon/sign-poses.json';
import { fingerspell, LEXICON } from '../lib/gloss';

export type Movement = { tipo: string; puntos?: number[][]; eje?: number[] };
export type HandPose = { shape: string; loc?: string; palma: string; dedos: string; offset?: number[]; mov?: Movement };
type LetterPose = HandPose & { usar_orientacion_entrenada: boolean };
export type Frame = { t: number; R: HandPose; L?: HandPose };

export const alphabet = alphabetData.letras as Record<string, LetterPose>;
export const signs = signData as Record<string, Frame[]>;
export const letterOf = (gloss: string) => gloss.startsWith('LETRA_') ? alphabet[gloss.slice(6)] : undefined;
export function stepTime(gloss: string) {
  if (letterOf(gloss)) return 700;
  const frames = signs[gloss];
  return Math.max(1050, ((frames?.[frames.length - 1]?.t ?? 0) + 0.32) * 1000);
}

const catalog = new Map(LEXICON.map((sign) => [sign.gloss, sign.spanishText]));
export function playableGlosses(glosses: string[]): string[] {
  return glosses.flatMap((gloss) => {
    if (signs[gloss] || letterOf(gloss)) return [gloss];
    return fingerspell(catalog.get(gloss) ?? gloss.replace(/_/g, ' '));
  });
}
