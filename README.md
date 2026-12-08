# Voz Abierta Studio

Puente bidireccional entre español y **Lengua de Señas Mexicana (LSM)** para el aula,
más un estudio comunitario de validación en campo con asociaciones de personas sordas.

- **Hackathon:** AWS "Amplify Your Ideas" — track `#social-good`
- **Tesis:** módulo de validación en campo de *Voz-abierta* (corpus LSM + reviews de intérpretes)
- **Demo en vivo:** https://main.d3xi4aytnusug.amplifyapp.com

## Arquitectura

```mermaid
flowchart LR
    subgraph Browser["Navegador (100% local)"]
        Mic["Web Speech API<br/>es-MX"] --> Gloss["Mapeador<br/>español → glosa LSM"]
        Cam["Cámara"] --> MP["MediaPipe HandLandmarker<br/>WASM client-side"]
        MP --> Clf["Clasificador<br/>heurístico"]
        Clf --> TTS["speechSynthesis<br/>es-MX"]
        Gloss --> Rig["Visor 3D Three.js<br/>(rig manos/torso)"]
    end

    subgraph Amplify["AWS Amplify Gen 2 (us-east-1)"]
        Cognito["Cognito<br/>Validadores LSM"]
        AppSync["AppSync GraphQL"]
        DDB["DynamoDB<br/>SignEntry · ValidationReview · LandmarkSample"]
        S3["S3 landmarkCorpus<br/>solo JSON de landmarks"]
    end

    Browser -->|HTTPS| AppSync --> DDB
    Browser -->|JSON normalizado| S3
    Browser -->|email+password| Cognito
```

**Privacidad por diseño:** el video nunca sale del navegador. MediaPipe extrae 21
landmarks por mano en WASM local; a S3 solo suben vectores normalizados
(relativos a la muñeca, escalados por distancia muñeca→MCP medio). No se almacenan
imágenes, video ni datos biométricos de personas.

## Funcionalidades

1. **Modo Aula (bidireccional)**
   - Maestro → Alumna: texto o dictado (Web Speech API `es-MX`) → glosas LSM
     (léxico de 24 señas escolares, aliases + dactilología `LETRA_*`) → avatar
     Three.js con poses por glosa listo para keyframes reales.
   - Alumna → Maestro: cámara + MediaPipe (2 manos) → clasificador heurístico
     (palma abierta = `HOLA`, puño = `GRACIAS`) → `speechSynthesis es-MX`.
   - **Modo Demo (1 clic):** simula ambos flujos sin cámara ni micrófono.
2. **Estudio Comunitario LSM**
   - Catálogo de 24 señas (`saludo`, `aula`, `emergencia`).
   - Review de ~30 s: Correcta / Ajustar mano / Ajustar cara / Variante regional
     + organización y región.
   - Grabador de muestras: 3 s de landmarks JSON → `landmarks/{signId}/…json` en S3.
   - **Exportar corpus (.json)** para entrenamiento offline en Python de la tesis.
   - Login por correo para el rol *Validador LSM*; lectura pública de catálogo.

## Correr en local

```bash
npm install
npm run dev        # Vite dev server
npm test           # Vitest: mapeo de glosas + esquema de landmarks
npm run build      # tsc + vite build → dist/
```

Sin `amplify_outputs.json` la app corre en modo local/demo (catálogo y exportación
funcionan; reviews y uploads quedan en buffer exportable). Para backend local:

```bash
npx ampx sandbox    # despliega sandbox personal y escribe amplify_outputs.json
```

## Deploy

Backend desplegado con `npx ampx sandbox --once` (stack
`amplify-vozabiertastudio-Lenovo-sandbox-*`). Hosting: Amplify app
`d3xi4aytnusug`, branch `main`, deploy manual por ZIP. Para CI conecta el repo
Git y `amplify.yml` ya trae `npx ampx pipeline-deploy` en la fase backend.

## Costos estimados (Free Tier, MVP = $0)

| Servicio | Uso estimado MVP | Costo |
|---|---|---|
| Amplify Hosting | <1 GB almacenado, <15 GB servidos/mes | $0 |
| Cognito | <50 k MAU | $0 |
| AppSync | <250 k queries/mes (12 meses) | $0 |
| DynamoDB | <25 GB + RCU/WCU on-demand bajo | $0 |
| S3 | <5 GB, JSONs de ~50–200 KB | $0 |
| CloudFront (Amplify) | incluido en hosting | $0 |

## Vínculo con la tesis Voz-abierta

El `ValidationReview` captura el juicio de intérpretes/asociaciones por seña
(correcta, ajustes, variantes regionales) y `LandmarkSample` produce un corpus
normalizado de LSM mexicana en JSON. Ambos exportables a `.json` para alimentar
el pipeline de entrenamiento (Python) documentado en la tesis.

## Evidencia del Agent Toolkit

Ver `docs/AGENT_TOOLKIT_PROOF.md` — skill `aws-amplify` instalada con
`aws agent-toolkit add-skill` y usada para esta arquitectura Gen 2.
