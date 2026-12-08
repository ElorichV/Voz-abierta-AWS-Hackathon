import { useMemo, useRef, useState } from 'react';
import SignerViewer from '../three/SignerViewer';
import { useHandLandmarker, classifySimple } from '../mediapipe/HandCapture';
import { toGlossSequence } from '../lib/gloss';
import { createRecognizer, speak } from '../lib/speech';
import type { LandmarkPoint } from '../lib/landmarks';

const GLOSS_ES: Record<string, string> = {
  HOLA: 'hola',
  ADIOS: 'adiós',
  GRACIAS: 'gracias',
};

export default function Classroom() {
  const [input, setInput] = useState('');
  const [glosses, setGlosses] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [listening, setListening] = useState(false);
  const [detected, setDetected] = useState<string | null>(null);
  const [demoMsg, setDemoMsg] = useState('');
  const lastSpoken = useRef(0);
  const recognizerRef = useRef<ReturnType<typeof createRecognizer>>(null);

  const onFrame = useMemo(
    () => (hands: LandmarkPoint[][]) => {
      const g = classifySimple(hands);
      if (g && Date.now() - lastSpoken.current > 2500) {
        lastSpoken.current = Date.now();
        setDetected(g);
        speak(GLOSS_ES[g] ?? g.toLowerCase());
      }
    },
    [],
  );
  const cam = useHandLandmarker(onFrame);

  const playGlosses = (seq: string[]) => {
    setGlosses(seq);
    setStep(0);
    if (!seq.length) return;
    let i = 0;
    const timer = setInterval(() => {
      i++;
      if (i >= seq.length) {
        clearInterval(timer);
        return;
      }
      setStep(i);
    }, 1400);
  };

  const translate = (text: string) => playGlosses(toGlossSequence(text));

  const toggleMic = () => {
    if (listening) {
      recognizerRef.current?.stop();
      recognizerRef.current = null;
      setListening(false);
      return;
    }
    const rec = createRecognizer(
      (text, isFinal) => {
        setInput(text);
        if (isFinal) {
          translate(text);
          setListening(false);
        }
      },
      () => setListening(false),
    );
    if (!rec) {
      setDemoMsg('Este navegador no soporta Web Speech API — usa el Modo Demo.');
      return;
    }
    recognizerRef.current = rec;
    rec.start();
    setListening(true);
  };

  const runDemo = async () => {
    setDemoMsg('Demo: el maestro dice «Hola, gracias por venir a la escuela»…');
    const seq = toGlossSequence('hola gracias escuela');
    playGlosses(seq);
    setDetected(null);
    await new Promise((r) => setTimeout(r, 4500));
    setDemoMsg('Demo: la alumna responde con palma abierta → detectado HOLA en voz alta.');
    setDetected('HOLA');
    speak('hola');
  };

  const activeGloss = glosses[step] ?? null;

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-xl font-bold text-white">Modo Aula — bidireccional</h2>
        <button
          onClick={runDemo}
          className="px-4 py-2 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-semibold"
        >
          ▶ Modo Demo (1 clic)
        </button>
      </div>
      {demoMsg && <p className="text-sm text-fuchsia-300">{demoMsg}</p>}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3 rounded-xl bg-slate-800/60 p-4">
          <h3 className="font-semibold text-sky-300">Maestro → Alumna (voz/texto a seña)</h3>
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && translate(input)}
              placeholder="Escribe o dicta una frase, ej. «hola maestro»"
              className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white"
              aria-label="Texto del maestro"
            />
            <button
              onClick={toggleMic}
              className={`px-3 py-2 rounded-lg font-semibold ${listening ? 'bg-red-600' : 'bg-sky-600'} text-white`}
              aria-pressed={listening}
            >
              {listening ? '◼' : '🎙'}
            </button>
            <button
              onClick={() => translate(input)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              Traducir
            </button>
          </div>
          {glosses.length > 0 && (
            <p className="text-sm text-slate-300">
              Glosas: {glosses.map((g, i) => (
                <span key={i} className={i === step ? 'text-amber-300 font-bold' : ''}> {g}</span>
              ))}
            </p>
          )}
          <SignerViewer activeGloss={activeGloss} />
        </div>

        <div className="space-y-3 rounded-xl bg-slate-800/60 p-4">
          <h3 className="font-semibold text-cyan-300">Alumna → Maestro (cámara, 100% local)</h3>
          <div className="relative">
            <video ref={cam.videoRef} className="hidden" playsInline muted />
            <canvas ref={cam.canvasRef} className="w-full rounded-xl bg-slate-900" />
          </div>
          <p className="text-xs text-slate-400">{cam.status}</p>
          <div className="flex items-center gap-3">
            {!cam.running ? (
              <button onClick={() => void cam.start()} className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold">
                Activar cámara
              </button>
            ) : (
              <button onClick={cam.stop} className="px-4 py-2 rounded-lg bg-slate-600 text-white font-semibold">
                Detener
              </button>
            )}
            {detected && (
              <p className="text-lg">
                Detectado: <strong className="text-amber-300">{detected}</strong>{' '}
                <span className="text-slate-400 text-sm">(leído en voz alta)</span>
              </p>
            )}
          </div>
          <p className="text-xs text-slate-500">
            MediaPipe procesa landmarks en el navegador; jamás se envía video ni imagen al servidor.
          </p>
        </div>
      </div>
    </section>
  );
}
