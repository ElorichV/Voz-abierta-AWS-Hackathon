import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

let configured = false;
let available: boolean | null = null;

// Carga amplify_outputs.json en runtime. Si el backend aun no esta
// desplegado (desarrollo local sin sandbox), la app sigue funcionando
// en modo local/demo sin tirar errores de configuracion.
export async function ensureAmplify(): Promise<boolean> {
  if (available !== null) return available;
  try {
    const res = await fetch('/amplify_outputs.json');
    if (!res.ok) throw new Error(`outputs ${res.status}`);
    Amplify.configure(await res.json());
    configured = true;
    available = true;
  } catch {
    available = false;
  }
  return available;
}

export function dataClient() {
  if (!configured) throw new Error('Backend Amplify no configurado');
  return generateClient<Schema>();
}
