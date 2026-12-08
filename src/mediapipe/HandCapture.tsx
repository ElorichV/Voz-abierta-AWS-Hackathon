import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { LandmarkFrame, LandmarkPoint } from '../lib/landmarks';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export interface HandCaptureHandle {
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  canvasRef: React.MutableRefObject<HTMLCanvasElement | null>;
  running: boolean;
  status: string;
  start: () => Promise<void>;
  stop: () => void;
  /** Graba `ms` milisegundos de frames de landmarks y los devuelve. */
  record: (ms: number) => Promise<LandmarkFrame[]>;
}

// Clasificador heuristico minimo Alumno->Maestro: palma abierta vs puno.
// Sirve para el demo en vivo mientras el corpus LSM crece.
export function classifySimple(hands: LandmarkPoint[][]): string | null {
  if (!hands.length) return null;
  const h = hands[0];
  const wrist = h[0];
  const tipIdx = [8, 12, 16, 20];
  const pipIdx = [6, 10, 14, 18];
  let extended = 0;
  tipIdx.forEach((tip, i) => {
    const dTip = Math.hypot(h[tip].x - wrist.x, h[tip].y - wrist.y);
    const dPip = Math.hypot(h[pipIdx[i]].x - wrist.x, h[pipIdx[i]].y - wrist.y);
    if (dTip > dPip * 1.15) extended++;
  });
  if (extended >= 4) return 'HOLA';
  if (extended === 0) return 'GRACIAS';
  return null;
}

export function useHandLandmarker(onFrame?: (hands: LandmarkPoint[][]) => void): HandCaptureHandle {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const recordingRef = useRef<{ t0: number; frames: LandmarkFrame[] } | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('Cámara detenida');

  const draw = useCallback((hands: LandmarkPoint[][]) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    ctx.drawImage(video, 0, 0);
    ctx.fillStyle = '#22d3ee';
    for (const hand of hands)
      for (const p of hand)
        ctx.fillRect(p.x * canvas.width - 2, p.y * canvas.height - 2, 4, 4);
  }, []);

  const loop = useCallback(() => {
    const lm = landmarkerRef.current;
    const video = videoRef.current;
    if (!lm || !video || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(loop);
      return;
    }
    const res = lm.detectForVideo(video, performance.now());
    const hands: LandmarkPoint[][] = (res.landmarks ?? []).map((h) =>
      h.map((p) => ({ x: p.x, y: p.y, z: p.z })),
    );
    draw(hands);
    onFrame?.(hands);
    if (recordingRef.current && hands.length) {
      recordingRef.current.frames.push({
        t: Math.round(performance.now() - recordingRef.current.t0),
        hands,
      });
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [draw, onFrame]);

  const start = useCallback(async () => {
    if (running) return;
    setStatus('Cargando modelo MediaPipe…');
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
      numHands: 2,
      runningMode: 'VIDEO',
    });
    setStatus('Solicitando cámara…');
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 640, height: 480 },
      audio: false,
    });
    streamRef.current = stream;
    videoRef.current!.srcObject = stream;
    await videoRef.current!.play();
    setRunning(true);
    setStatus('Detectando manos en vivo (los cuadros nunca salen del navegador)');
    rafRef.current = requestAnimationFrame(loop);
  }, [running, loop]);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    setRunning(false);
    setStatus('Cámara detenida');
  }, []);

  const record = useCallback(
    (ms: number) =>
      new Promise<LandmarkFrame[]>((resolve) => {
        recordingRef.current = { t0: performance.now(), frames: [] };
        setTimeout(() => {
          const out = recordingRef.current?.frames ?? [];
          recordingRef.current = null;
          resolve(out);
        }, ms);
      }),
    [],
  );

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    landmarkerRef.current?.close();
  }, []);

  return { videoRef, canvasRef, running, status, start, stop, record };
}
