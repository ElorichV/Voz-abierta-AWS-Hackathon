export function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'es-MX';
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

type SpeechResultCallback = (text: string, isFinal: boolean) => void;

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void;
  onend: () => void;
  onerror: (e: { error: string }) => void;
  start: () => void;
  stop: () => void;
}

export function createRecognizer(
  onResult: SpeechResultCallback,
  onError?: (err: string) => void,
): { start: () => void; stop: () => void } | null {
  const Ctor =
    (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ??
    (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = 'es-MX';
  rec.interimResults = true;
  rec.continuous = false;
  rec.onresult = (e) => {
    const last = e.results[e.results.length - 1];
    onResult(last[0].transcript, last.isFinal);
  };
  rec.onerror = (e) => onError?.(e.error);
  rec.onend = () => {};
  return { start: () => rec.start(), stop: () => rec.stop() };
}
