// Esquema de muestras de landmarks de mano (MediaPipe: 21 puntos x,y,z).
// Privacidad por diseño: solo se persiste este JSON normalizado,
// nunca cuadros de video ni imagenes.

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export interface LandmarkFrame {
  t: number; // ms desde el inicio de la muestra
  hands: LandmarkPoint[][]; // una entrada por mano detectada (21 puntos c/u)
}

export interface LandmarkSample {
  schemaVersion: 1;
  signId: string;
  handedness: 'izquierda' | 'derecha' | 'ambas';
  region?: string;
  frameCount: number;
  durationMs: number;
  frames: LandmarkFrame[];
  createdAt: string; // ISO 8601
}

const inRange = (n: number, min: number, max: number) =>
  typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;

// Normaliza cada mano contra su muñeca (punto 0) y escala por la
// distancia muñeca->MCP medio (punto 9) para invariancia de posicion/tamano.
export function normalizeHand(points: LandmarkPoint[]): LandmarkPoint[] {
  if (points.length !== 21) throw new Error('Una mano tiene 21 landmarks');
  const wrist = points[0];
  const ref = points[9];
  const scale =
    Math.hypot(ref.x - wrist.x, ref.y - wrist.y, ref.z - wrist.z) || 1;
  return points.map((p) => ({
    x: (p.x - wrist.x) / scale,
    y: (p.y - wrist.y) / scale,
    z: (p.z - wrist.z) / scale,
  }));
}

export function validateSample(s: unknown): s is LandmarkSample {
  if (typeof s !== 'object' || s === null) return false;
  const v = s as LandmarkSample;
  if (v.schemaVersion !== 1) return false;
  if (typeof v.signId !== 'string' || !v.signId) return false;
  if (typeof v.createdAt !== 'string' || !Number.isFinite(Date.parse(v.createdAt))) return false;
  if (v.region !== undefined && typeof v.region !== 'string') return false;
  if (!inRange(v.durationMs, 0, Number.MAX_SAFE_INTEGER)) return false;
  if (!['izquierda', 'derecha', 'ambas'].includes(v.handedness)) return false;
  if (!Number.isInteger(v.frameCount) || v.frameCount < 1) return false;
  if (!Array.isArray(v.frames) || v.frames.length !== v.frameCount) return false;
  return v.frames.every(
    (f) =>
      !!f && inRange(f.t, 0, Number.MAX_SAFE_INTEGER) &&
      Array.isArray(f.hands) &&
      f.hands.length > 0 && f.hands.length <= 2 &&
      f.hands.every(
        (h) =>
          Array.isArray(h) && h.length === 21 &&
          h.every((p) => !!p && inRange(p.x, -1e3, 1e3) && inRange(p.y, -1e3, 1e3) && inRange(p.z, -1e3, 1e3)),
      ),
  );
}

export function buildSample(
  signId: string,
  frames: LandmarkFrame[],
  handedness: LandmarkSample['handedness'],
  region?: string,
): LandmarkSample {
  const normalized: LandmarkFrame[] = frames.map((f) => ({
    t: f.t,
    hands: f.hands.map(normalizeHand),
  }));
  return {
    schemaVersion: 1,
    signId,
    handedness,
    region,
    frameCount: normalized.length,
    durationMs: normalized.length ? normalized[normalized.length - 1].t : 0,
    frames: normalized,
    createdAt: new Date().toISOString(),
  };
}
