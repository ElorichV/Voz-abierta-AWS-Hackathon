import { useState } from 'react';
import Classroom from './pages/Classroom';
import Studio from './pages/Studio';

type Tab = 'aula' | 'estudio';

export default function App() {
  const [tab, setTab] = useState<Tab>('aula');
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 px-4 py-3 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight">Voz Abierta Studio</h1>
          <p className="text-xs text-slate-400">
            Español ⇄ Lengua de Señas Mexicana · hackathon AWS #social-good · tesis Voz-abierta
          </p>
        </div>
        <nav className="flex gap-2" role="tablist">
          {(['aula', 'estudio'] as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg font-semibold text-sm ${tab === t ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'}`}
            >
              {t === 'aula' ? 'Modo Aula' : 'Estudio Comunitario'}
            </button>
          ))}
        </nav>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        {tab === 'aula' ? <Classroom /> : <Studio />}
      </main>
      <footer className="border-t border-slate-800 px-4 py-3 text-center text-xs text-slate-500">
        Privacidad por diseño: el video nunca sale del navegador; solo se guardan vectores de landmarks en JSON.
      </footer>
    </div>
  );
}
