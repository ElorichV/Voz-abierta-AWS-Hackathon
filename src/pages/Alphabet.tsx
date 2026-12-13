import { useState } from 'react';
import { ALPHABET, fingerspell, toGlossSequence } from '../lib/gloss';
import { usePlayback } from '../lib/usePlayback';
import SignerViewer from '../three/SignerViewer';

export const QUICK_PHRASES = ['Hola', '¿Cómo estás?', 'Soy Axel'];

export default function Alphabet() {
  const [word, setWord] = useState('');
  const playback = usePlayback();
  const chip = 'rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 font-semibold hover:bg-slate-700';
  return (
    <section className="space-y-4" aria-labelledby="alphabet-title">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">Práctica guiada</p>
        <h2 id="alphabet-title" className="text-2xl font-bold">Abecedario y frases</h2>
        <p className="mt-1 text-slate-300">Elige una letra para ver la postura o escribe un nombre para deletrearlo.</p>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <SignerViewer activeGloss={playback.activeGloss} stepKey={playback.stepKey} />
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2" aria-label="Frases de ejemplo">
            {QUICK_PHRASES.map((phrase) => (
              <button key={phrase} type="button" className={chip} onClick={() => playback.play(toGlossSequence(phrase))}>{phrase}</button>
            ))}
          </div>
          <form className="space-y-1" onSubmit={(event) => { event.preventDefault(); playback.play(fingerspell(word)); }}>
            <label htmlFor="spell-name" className="block text-sm font-semibold">Nombre o palabra</label>
            <div className="flex flex-wrap gap-2">
              <input id="spell-name" value={word} maxLength={80} onChange={(e) => setWord(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2" placeholder="Ej. Axel" />
              <button className={chip} disabled={fingerspell(word).length === 0}>Deletrear</button>
            </div>
          </form>
          <div className="grid grid-cols-6 gap-2" aria-label="Abecedario manual">
            {ALPHABET.map((letter) => (
              <button key={letter} type="button" onClick={() => playback.play([`LETRA_${letter}`])}
                aria-pressed={playback.activeGloss === `LETRA_${letter}`}
                className="min-h-11 rounded-lg border border-slate-600 bg-slate-800 font-bold hover:bg-slate-700 aria-pressed:border-cyan-300 aria-pressed:bg-cyan-950">{letter}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
