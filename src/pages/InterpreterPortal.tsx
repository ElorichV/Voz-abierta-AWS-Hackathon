import { useEffect, useRef, useState } from 'react';
import { dataClient, ensureAmplify } from '../lib/amplifyClient';
import { ALPHABET, LEXICON, toGlossSequence } from '../lib/gloss';
import { loadLocalSamples } from '../lib/localSamples';
import { usePlayback } from '../lib/usePlayback';
import SignerViewer from '../three/SignerViewer';
import { signs as animatedSigns } from '../three/motion';

const categories = { saludo: 'Saludo', aula: 'Aula', emergencia: 'Emergencia', abecedario: 'Abecedario' };
const LOCAL_SIGNS = [
  ...LEXICON,
  ...ALPHABET.map((letter) => ({ id: `LETRA_${letter}`, gloss: `LETRA_${letter}`, spanishText: letter, category: 'abecedario' as const })),
];
type CatalogSign = Pick<(typeof LOCAL_SIGNS)[number], 'id' | 'gloss' | 'spanishText' | 'category'>;
type Sample = { id: string; signId: string; frameCount?: number | null; createdAt?: string | null; region?: string | null; source: 'Este navegador' | 'Corpus AWS' };

export default function InterpreterPortal() {
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<CatalogSign | null>(null);
  const [remoteSigns, setRemoteSigns] = useState<CatalogSign[]>([]);
  const [remoteSamples, setRemoteSamples] = useState<Sample[]>([]);
  const [localSamples] = useState(() => loadLocalSamples().map((sample, i): Sample => ({
    ...sample, id: `local-${i}`, source: 'Este navegador',
  })));
  const [sync, setSync] = useState('Consultando el corpus…');
  const preview = useRef<HTMLDivElement>(null);
  const playback = usePlayback();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!await ensureAmplify()) {
          if (active) setSync('Modo local: catálogo integrado y muestras guardadas en este navegador.');
          return;
        }
        const { models } = dataClient();
        const catalog: CatalogSign[] = [];
        const samples: Sample[] = [];
        let token: string | null | undefined;
        do {
          const page: Awaited<ReturnType<typeof models.SignEntry.list>> = await models.SignEntry.list({ nextToken: token });
          if (page.errors?.length) throw new Error('No se pudo leer el catálogo');
          for (const { id, gloss, spanishText, category: kind } of page.data) {
            catalog.push({ id, gloss, spanishText, category: kind ?? 'aula' });
          }
          token = page.nextToken;
        } while (token && active);
        token = undefined;
        do {
          const page: Awaited<ReturnType<typeof models.LandmarkSample.list>> = await models.LandmarkSample.list({ nextToken: token });
          if (page.errors?.length) throw new Error('No se pudieron leer las muestras');
          for (const { id, signId, frameCount, createdAt, region } of page.data) {
            samples.push({ id, signId, frameCount, createdAt, region, source: 'Corpus AWS' });
          }
          token = page.nextToken;
        } while (token && active);
        if (active) {
          setRemoteSigns(catalog);
          setRemoteSamples(samples);
          setSync('Catálogo y muestras de AWS y del navegador.');
        }
      } catch {
        if (active) setSync('No se pudo consultar AWS. Se muestran los datos locales.');
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const catalog = new Map([...LOCAL_SIGNS, ...remoteSigns].map((sign) => [sign.id, sign]));
  const signs = [...catalog.values()].filter((sign) => (!category || sign.category === category) && (!status || status === 'borrador'));
  const samples = [...localSamples, ...remoteSamples].filter((sample) => sample.signId === selected?.id);
  const control = 'rounded-lg border border-slate-600 bg-slate-900 px-3 py-2';
  return (
    <section className="space-y-4" aria-labelledby="interpreter-title">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">Consulta comunitaria</p>
        <h2 id="interpreter-title" className="text-2xl font-bold">Portal de intérpretes · señas guardadas</h2>
        <p className="mt-1 text-slate-300">Consulta el catálogo, reproduce una seña y ve sus muestras asociadas.</p>
        <p aria-live="polite" className="mt-1 text-sm text-slate-400">{sync}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:w-fit sm:gap-4">
        <label className="flex flex-col gap-1 text-sm">Categoría
          <select className={control} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(categories).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">Estado
          <select className={control} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todos</option><option value="borrador">Borrador</option>
            <option value="validada">Validada</option>
          </select>
        </label>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div ref={preview} tabIndex={-1} aria-label="Vista previa de la seña"
          className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-3">
          <SignerViewer activeGloss={playback.activeGloss} stepKey={playback.stepKey} />
          {selected && (
            <>
              {selected.category !== 'abecedario' && !animatedSigns[selected.gloss] &&
                <p className="text-sm text-slate-300">Vista en deletreo: esta entrada no tiene una pose archivada en el avatar.</p>}
              <h3 className="font-semibold">Muestras de «{selected.spanishText}»</h3>
              {samples.length ? <ul className="space-y-1 text-sm text-slate-300">{samples.map((sample) => (
                <li key={sample.id}>{sample.source} · {sample.frameCount ?? '—'} cuadros{sample.region && ` · ${sample.region}`}</li>
              ))}</ul> : <p className="text-sm text-slate-400">No hay muestras guardadas para esta entrada.</p>}
            </>
          )}
        </div>
        {signs.length ? (
          <ul className="grid grid-cols-2 gap-2" aria-label="Señas guardadas">
            {signs.map((sign) => (
              <li key={sign.id}>
                <button aria-pressed={selected?.id === sign.id} type="button"
                  className="h-full w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-left hover:border-cyan-300 aria-pressed:border-cyan-300"
                  onClick={() => {
                    setSelected(sign);
                    playback.play(sign.category === 'abecedario' || animatedSigns[sign.gloss] ? [sign.gloss] : toGlossSequence(sign.spanishText));
                    preview.current?.focus();
                  }}>
                  <span className="block font-semibold">{sign.spanishText}</span>
                  <span className="block text-xs text-slate-400">{categories[sign.category]}</span>
                  <span className="mt-1 inline-block rounded bg-amber-950 px-1.5 py-0.5 text-xs text-amber-200">Borrador / sin validar</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-slate-300">No hay señas con esos filtros.</p>}
      </div>
    </section>
  );
}
