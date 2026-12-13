import { useEffect, useMemo, useRef, useState } from 'react';
import SignerViewer from '../three/SignerViewer';
import { useHandLandmarker, classifySimple } from '../mediapipe/HandCapture';
import { toGlossSequence } from '../lib/gloss';
import { createRecognizer, speak } from '../lib/speech';
import type { LandmarkPoint } from '../lib/landmarks';
import { usePlayback } from '../lib/usePlayback';
import { QUICK_PHRASES } from './Alphabet';

const GLOSS_ES: Record<string, string> = {
  HOLA: 'hola',
  ADIOS: 'adiós',
  GRACIAS: 'gracias',
};

export default function Classroom({ autoDemo = false }: { autoDemo?: boolean }) {
  const [input, setInput] = useState('');
  const { glosses, step, activeGloss, stepKey, play } = usePlayback();
  const [listening, setListening] = useState(false);
  const [detected, setDetected] = useState<string | null>(null);
  const [demoMsg, setDemoMsg] = useState('');
  const lastSpoken = useRef(0);
  const recognizerRef = useRef<ReturnType<typeof createRecognizer>>(null);
  const demoTimer = useRef<number>();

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

  const translate = (text: string) => {
    window.clearTimeout(demoTimer.current);
    setDemoMsg('');
    play(toGlossSequence(text));
  };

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

  function runDemo() {
    window.clearTimeout(demoTimer.current);
    setDemoMsg('Demo sin cámara ni micrófono: el maestro se presenta con «Soy Axel».');
    play(toGlossSequence('Soy Axel'));
    setDetected(null);
    demoTimer.current = window.setTimeout(() => {
      setDemoMsg('Respuesta simulada de la alumna: «Hola».');
      setDetected('HOLA');
      speak('hola');
    }, 4000);
  }

  const demo = useRef(runDemo);
  useEffect(() => {
    if (autoDemo) demo.current();
    return () => {
      window.clearTimeout(demoTimer.current);
      recognizerRef.current?.stop();
    };
  }, [autoDemo]);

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
          <div className="flex flex-wrap gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && translate(input)}
              placeholder="Escribe o dicta una frase, ej. «hola maestro»"
              className="min-w-0 flex-1 basis-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white sm:basis-32"
              aria-label="Texto del maestro"
            />
            <button
              onClick={toggleMic}
              className={`px-3 py-2 rounded-lg font-semibold ${listening ? 'bg-red-600' : 'bg-sky-600'} text-white`}
              aria-pressed={listening}
              aria-label={listening ? 'Detener dictado' : 'Dictar texto'}
            >
              {listening ? '◼' : '🎙'}
            </button>
            <button
              onClick={() => translate(input)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              Mostrar señas
            </button>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Frases de ejemplo">
            {QUICK_PHRASES.map((phrase) => (
              <button key={phrase} type="button" className="rounded-lg border border-slate-600 px-3 py-2 text-sm hover:bg-slate-700"
                onClick={() => { setInput(phrase); translate(phrase); }}>{phrase}</button>
            ))}
          </div>
          {glosses.length > 0 && (
            <p className="text-sm text-slate-300">
              Glosas: {glosses.map((g, i) => (
                <span key={i} className={i === step ? 'text-amber-300 font-bold' : ''}> {g}</span>
              ))}
            </p>
          )}
          <SignerViewer activeGloss={activeGloss} stepKey={stepKey} />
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
