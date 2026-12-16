import alphabetData from '../lexicon/alphabet_lsm.json';
import signData from '../lexicon/sign-poses.json';
import { fingerspell, LEXICON } from '../lib/gloss';

export type Movement = { tipo: string; puntos?: number[][]; eje?: number[] };
export type HandPose = { shape: string; loc?: string; palma: string; dedos: string; offset?: number[]; mov?: Movement };
type LetterPose = HandPose & { usar_orientacion_entrenada: boolean };
export type Frame = { t: number; R: HandPose; L?: HandPose };

export const alphabet = alphabetData.letras as Record<string, LetterPose>;
export const signs = signData as Record<string, Frame[]>;

export function greetingOffset(t: number): number[] {
  const [start, middle, end] = signs.HOLA;
  const origin = start.R.offset ?? [0, 0, 0];
  const through = middle.R.offset ?? origin;
  const finish = end.R.offset ?? through;
  const entering = t < middle.t;
  const a = entering ? start : middle;
  const b = entering ? middle : end;
  const duration = b.t - a.t;
  const u = Math.max(0, Math.min(1, (t - a.t) / duration));
  const blend = u * u * (3 - 2 * u);
  const from = entering ? origin : through;
  const to = entering ? through : finish;
  return from.map((value, axis) => {
    const incoming = (through[axis] - origin[axis]) / (middle.t - start.t);
    const outgoing = (finish[axis] - through[axis]) / (end.t - middle.t);
    const velocity = incoming * outgoing > 0
      ? Math.sign(incoming) * Math.min(Math.abs(incoming), Math.abs(outgoing))
      : 0;
    const tangent = entering ? u * u * (u - 1) : u * (1 - u) ** 2;
    return (1 - blend) * value + blend * to[axis] + tangent * duration * velocity;
  });
}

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
