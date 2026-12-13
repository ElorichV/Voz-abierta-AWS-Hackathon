import { useEffect, useRef, useState } from 'react';
import Alphabet from './pages/Alphabet';
import Classroom from './pages/Classroom';
import InterpreterPortal from './pages/InterpreterPortal';
import Studio from './pages/Studio';

const MENU = [
  { id: 'aula', index: '01', title: 'Modo Aula', description: 'Muestra señas a partir de un texto o explora la detección de gestos con cámara.' },
  { id: 'abecedario', index: '02', title: 'Abecedario y frases', description: 'Practica las 29 letras, prueba un saludo o deletrea tu nombre.' },
  { id: 'portal', index: '03', title: 'Portal de intérpretes · señas guardadas', description: 'Consulta el catálogo, las posturas del avatar y las muestras registradas.' },
  { id: 'demo', index: '04', title: 'Demo 1 clic', description: 'Ve una presentación breve sin activar la cámara ni el micrófono.' },
] as const;

type Screen = 'inicio' | 'captura' | (typeof MENU)[number]['id'];

export default function App() {
  const [screen, setScreen] = useState<Screen>('inicio');
  const main = useRef<HTMLElement>(null);
  const navigated = useRef(false);
  useEffect(() => {
    if (navigated.current) main.current?.focus();
  }, [screen]);
  function navigate(page: Screen) {
    navigated.current = true;
    setScreen(page);
  }
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950 px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold">Voz Abierta Studio</h1>
            <p className="text-xs text-cyan-200">Laboratorio comunitario de LSM</p>
          </div>
          {screen !== 'inicio' && <button onClick={() => navigate('inicio')} className="rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold">Volver al inicio</button>}
        </div>
      </header>
      <aside aria-label="Aviso sobre validación" className="border-b border-amber-800 bg-amber-950 px-4 py-3 text-sm leading-snug text-amber-100">
        <p className="mx-auto max-w-6xl"><strong>Contenido experimental y no certificado.</strong> Las señas no han sido validadas ni certificadas por intérpretes, asociaciones ni autoridades de LSM. No sustituye a un intérprete certificado.</p>
      </aside>
      <main ref={main} tabIndex={-1} className="mx-auto max-w-6xl px-4 py-5">
        {screen === 'inicio' && (
          <>
            <div className="mb-5">
              <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">Lengua de Señas Mexicana</p>
              <h2 className="mt-1 text-3xl font-extrabold">Explora el catálogo de LSM</h2>
              <p className="mt-2 max-w-xl text-slate-300">Prueba el avatar y consulta el trabajo del corpus comunitario.</p>
            </div>
            <nav aria-label="Menú de inicio">
              <ul className="grid gap-3 sm:grid-cols-2">
                {MENU.map((item) => (
                  <li key={item.id}>
                    <button onClick={() => navigate(item.id)} type="button" className="h-full w-full rounded-xl border border-slate-700 bg-slate-900 p-4 text-left hover:border-cyan-400">
                      <span className="text-xs font-bold tracking-widest text-cyan-300">{item.index}</span>
                      <span className="block text-lg font-bold">{item.title}</span>
                      <span className="mt-1 block text-sm text-slate-300">{item.description}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            <button onClick={() => navigate('captura')} type="button" className="mt-4 rounded px-1 py-2 text-sm font-semibold text-cyan-200 underline">Abrir estudio de captura de muestras</button>
          </>
        )}
        {screen === 'aula' && <Classroom />}
        {screen === 'demo' && <Classroom autoDemo />}
        {screen === 'abecedario' && <Alphabet />}
        {screen === 'portal' && <InterpreterPortal />}
        {screen === 'captura' && <Studio />}
      </main>
      <footer className="border-t border-slate-800 px-4 py-3 text-center text-xs text-slate-400">
        El video de la cámara no sale del navegador. Solo se guardan coordenadas de la mano cuando autorizas una captura.
      </footer>
    </div>
  );
}
