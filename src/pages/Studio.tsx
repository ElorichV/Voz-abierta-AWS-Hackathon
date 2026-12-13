import { useEffect, useState } from 'react';
import { getCurrentUser, signIn, signOut, signUp, confirmSignUp } from 'aws-amplify/auth';
import { uploadData } from 'aws-amplify/storage';
import { LEXICON } from '../lib/gloss';
import { buildSample, validateSample, type LandmarkSample } from '../lib/landmarks';
import { ensureAmplify, dataClient } from '../lib/amplifyClient';
import { useHandLandmarker } from '../mediapipe/HandCapture';
import { loadLocalSamples, saveLocalSample } from '../lib/localSamples';

const VERDICTS = [
  { id: 'correcta', label: 'Correcta' },
  { id: 'ajustar_mano', label: 'Ajustar mano' },
  { id: 'ajustar_cara', label: 'Ajustar expresión facial' },
  { id: 'variante_regional', label: 'Variante regional' },
] as const;

interface PendingReview {
  signId: string;
  verdict: string;
  comments: string;
  validatorName: string;
  organization: string;
  region: string;
  createdAt: string;
}

export default function Studio() {
  const [backend, setBackend] = useState<boolean | null>(null);
  const [user, setUser] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [authMsg, setAuthMsg] = useState('');

  const [signId, setSignId] = useState(LEXICON[0].id);
  const [verdict, setVerdict] = useState<string>('correcta');
  const [validator, setValidator] = useState('');
  const [org, setOrg] = useState('');
  const [region, setRegion] = useState('');
  const [comments, setComments] = useState('');
  const [log, setLog] = useState<string[]>([]);

  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  const [pendingSamples, setPendingSamples] = useState<LandmarkSample[]>(loadLocalSamples);
  const [consent, setConsent] = useState(false);
  const [recording, setRecording] = useState(false);
  const cam = useHandLandmarker();

  useEffect(() => {
    void ensureAmplify().then(async (ok) => {
      setBackend(ok);
      if (ok) {
        try {
          const u = await getCurrentUser();
          setUser(u.signInDetails?.loginId ?? u.username);
        } catch {
          /* invitado */
        }
      }
    });
  }, []);

  const say = (m: string) => setLog((l) => [m, ...l].slice(0, 8));

  const handleSignUp = async () => {
    try {
      await signUp({ username: email, password });
      setNeedsConfirm(true);
      setAuthMsg('Código enviado a tu correo.');
    } catch (e) {
      setAuthMsg(`Registro: ${(e as Error).message}`);
    }
  };
  const handleConfirm = async () => {
    try {
      await confirmSignUp({ username: email, confirmationCode: code });
      await signIn({ username: email, password });
      setUser(email);
      setNeedsConfirm(false);
      setAuthMsg('Sesión iniciada como Validador LSM.');
    } catch (e) {
      setAuthMsg(`Confirmación: ${(e as Error).message}`);
    }
  };
  const handleSignIn = async () => {
    try {
      await signIn({ username: email, password });
      setUser(email);
      setAuthMsg('Sesión iniciada.');
    } catch (e) {
      setAuthMsg(`Login: ${(e as Error).message}`);
    }
  };

  const submitReview = async () => {
    const review: PendingReview = {
      signId,
      verdict,
      comments,
      validatorName: validator,
      organization: org,
      region,
      createdAt: new Date().toISOString(),
    };
    if (backend && user) {
      try {
        await dataClient().models.ValidationReview.create({
          signId,
          verdict: verdict as 'correcta',
          comments,
          validatorName: validator,
          organization: org,
          region,
          createdAt: review.createdAt,
        });
        say(`Revisión de ${signId} enviada a AppSync.`);
      } catch (e) {
        setPendingReviews((p) => [...p, review]);
        say(`No se pudo enviar (¿tu cuenta está en el grupo Validadores?); guardada local para exportar (${(e as Error).message}).`);
      }
    } else {
      setPendingReviews((p) => [...p, review]);
      say('Sin backend/login: revisión guardada local para el corpus exportable.');
    }
    setComments('');
  };

  const recordSample = async () => {
    if (!consent || recording) return;
    setRecording(true);
    try {
      await captureSample();
    } catch {
      say('No se pudo grabar la muestra. Revisa el permiso de cámara.');
      cam.stop();
    } finally {
      setRecording(false);
    }
  };

  const captureSample = async () => {
    if (!cam.running) {
      await cam.start();
    }
    say('Grabando 3s de landmarks (solo vectores, sin video)…');
    const frames = await cam.record(3000);
    const sample = buildSample(signId, frames, 'ambas', region || undefined);
    if (!validateSample(sample)) {
      say('Muestra inválida: no se detectaron manos suficientes.');
      return;
    }
    const key = `landmarks/${signId}/${Date.now()}.json`;
    if (backend && user) {
      try {
        await uploadData({
          path: key,
          data: new Blob([JSON.stringify(sample)], { type: 'application/json' }),
        }).result;
        const result = await dataClient().models.LandmarkSample.create({
          signId,
          s3Key: key,
          frameCount: sample.frameCount,
          handedness: 'ambas',
          region,
          createdAt: sample.createdAt,
        }, { authMode: 'userPool' });
        if (result.errors?.length || !result.data) throw new Error('No se pudo registrar la muestra');
        say(`Muestra subida a S3: ${key} (${sample.frameCount} frames).`);
        return;
      } catch {
        say('No se pudo sincronizar la muestra. Verifica tu acceso como Validador.');
      }
    }
    setPendingSamples((p) => [...p, sample]);
    try {
      saveLocalSample(sample);
      say(`Muestra guardada en este navegador (${sample.frameCount} cuadros).`);
    } catch {
      say('No se pudo guardar en el navegador. Exporta el corpus antes de recargar.');
    }
  };

  const exportCorpus = () => {
    const corpus = {
      exportedAt: new Date().toISOString(),
      lexicon: LEXICON,
      reviews: pendingReviews,
      samples: pendingSamples,
    };
    const blob = new Blob([JSON.stringify(corpus, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voz-abierta-corpus-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6">
      <h2 className="text-xl font-bold text-white">Estudio Comunitario LSM — validación en campo</h2>

      <div className="rounded-xl bg-slate-800/60 p-4 space-y-2">
        <h3 className="font-semibold text-emerald-300">Acceso Validador LSM</h3>
        <p className="text-sm text-slate-300">Solo los miembros del grupo Validadores pueden enviar reseñas y muestras a AWS.</p>
        {backend === false && (
          <p className="text-sm text-amber-300">
            Backend no configurado en este entorno. El catálogo y la exportación de corpus
            funcionan en local; conecta `amplify_outputs.json` para sincronizar con AWS.
          </p>
        )}
        {user ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-300">Sesión: <strong className="text-white">{user}</strong></span>
            <button onClick={() => void signOut().then(() => setUser(null))} className="px-3 py-1 rounded bg-slate-600 text-white">Salir</button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 items-center">
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="correo@asociacion.mx" type="email"
              className="rounded bg-slate-900 border border-slate-700 px-3 py-2 text-white text-sm" />
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="contraseña" type="password"
              className="rounded bg-slate-900 border border-slate-700 px-3 py-2 text-white text-sm" />
            <button onClick={handleSignIn} className="px-3 py-2 rounded bg-emerald-600 text-white text-sm font-semibold">Entrar</button>
            <button onClick={handleSignUp} className="px-3 py-2 rounded bg-slate-600 text-white text-sm">Registrarme</button>
            {needsConfirm && (
              <>
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="código" inputMode="numeric"
                  className="w-28 rounded bg-slate-900 border border-slate-700 px-3 py-2 text-white text-sm" />
                <button onClick={handleConfirm} className="px-3 py-2 rounded bg-sky-600 text-white text-sm">Confirmar</button>
              </>
            )}
          </div>
        )}
        {authMsg && <p className="text-xs text-slate-400">{authMsg}</p>}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl bg-slate-800/60 p-4 space-y-3">
          <h3 className="font-semibold text-sky-300">Catálogo — {LEXICON.length} señas escolares</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
            {LEXICON.map((s) => (
              <button
                key={s.id}
                onClick={() => setSignId(s.id)}
                className={`rounded-lg px-2 py-2 text-left text-sm border ${signId === s.id ? 'border-amber-400 bg-amber-400/10' : 'border-slate-700 bg-slate-900'}`}
              >
                <span className="block font-bold text-white">{s.gloss}</span>
                <span className="text-slate-400">{s.spanishText}</span>
              </button>
            ))}
          </div>

          <h3 className="font-semibold text-sky-300 pt-2">Revisión rápida (≈30 s)</h3>
          <div className="flex flex-wrap gap-2">
            {VERDICTS.map((v) => (
              <button
                key={v.id}
                onClick={() => setVerdict(v.id)}
                className={`px-3 py-1.5 rounded-full text-sm ${verdict === v.id ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-200'}`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input value={validator} onChange={(e) => setValidator(e.target.value)} placeholder="Tu nombre *"
              className="rounded bg-slate-900 border border-slate-700 px-3 py-2 text-white text-sm" />
            <input value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Organización"
              className="rounded bg-slate-900 border border-slate-700 px-3 py-2 text-white text-sm" />
            <input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Región (ej. Yucatán)"
              className="rounded bg-slate-900 border border-slate-700 px-3 py-2 text-white text-sm" />
          </div>
          <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={2}
            placeholder="Comentarios (configuración de mano, orientación, variante)…"
            className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-white text-sm" />
          <button
            onClick={submitReview}
            disabled={!validator.trim()}
            className="px-4 py-2 rounded-lg bg-emerald-600 disabled:opacity-40 text-white font-semibold"
          >
            Enviar revisión
          </button>
        </div>

        <div className="rounded-xl bg-slate-800/60 p-4 space-y-3">
          <h3 className="font-semibold text-cyan-300">Grabador de landmarks (3 s, sin video)</h3>
          <video ref={cam.videoRef} className="hidden" playsInline muted />
          <canvas ref={cam.canvasRef} className="w-full rounded-xl bg-slate-900" />
          <p className="text-xs text-slate-400">{cam.status}</p>
          <label className="flex items-start gap-2 text-sm text-slate-200">
            <input className="mt-1" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            Tengo autorización de la persona participante para guardar las coordenadas de sus manos. Si se envían al corpus público, las coordenadas serán accesibles a otras personas.
          </label>
          <div className="flex flex-wrap gap-2">
            <button disabled={!consent || recording} onClick={() => void recordSample()} className="px-4 py-2 rounded-lg bg-cyan-700 hover:bg-cyan-600 disabled:opacity-50 text-white font-semibold">
              ● Grabar muestra de «{LEXICON.find((s) => s.id === signId)?.gloss}»
            </button>
            {cam.running && (
              <button onClick={cam.stop} className="px-3 py-2 rounded-lg bg-slate-600 text-white">Detener cámara</button>
            )}
            <button onClick={exportCorpus} className="px-4 py-2 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-semibold">
              ⬇ Exportar corpus (.json)
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Se suben únicamente vectores normalizados (21 puntos/mano, relativos a la muñeca).
            El corpus exportado alimenta el entrenamiento offline en Python de la tesis Voz-abierta.
          </p>
          {log.length > 0 && (
            <ul className="text-xs text-slate-300 space-y-1 border-t border-slate-700 pt-2">
              {log.map((m, i) => <li key={i}>• {m}</li>)}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
