import { useEffect, useState } from 'react';
import { playableGlosses, stepTime } from '../three/motion';

export function usePlayback() {
  const [glosses, setGlosses] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const gloss = glosses[step];
    if (!gloss || step === glosses.length - 1) return;
    const timer = window.setTimeout(() => setStep(step + 1), stepTime(gloss));
    return () => window.clearTimeout(timer);
  }, [glosses, step, run]);
  return {
    glosses, step, activeGloss: glosses[step] ?? null, stepKey: run * 100000 + step,
    play(sequence: string[]) {
      setGlosses(playableGlosses(sequence));
      setStep(0);
      setRun((n) => n + 1);
    },
  };
}
