# Voz Abierta Studio

> **Contenido experimental y no certificado.** Las señas no han sido validadas ni certificadas por intérpretes, asociaciones ni autoridades de LSM. No sustituye a un intérprete certificado.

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
imágenes ni video. Las coordenadas describen movimientos de personas: pide su
autorización antes de grabar y evita incluir datos identificatorios.

## Funcionalidades

1. **Modo Aula (bidireccional)**
   - Maestro → Alumna: texto o dictado (Web Speech API `es-MX`) → glosas por
     coincidencias en el léxico → avatar Three.js. Para una palabra sin pose,
     el avatar deletrea. No es traducción libre ni IA generativa.
   - Alumna → Maestro: cámara + MediaPipe (2 manos) → clasificador heurístico
     (palma abierta = `HOLA`, puño = `GRACIAS`) → `speechSynthesis es-MX`.
   - **Modo Demo (1 clic):** simula ambos flujos sin cámara ni micrófono.
2. **Abecedario y frases**
   - 29 letras con Ñ, LL y RR; «Hola», «¿Cómo estás?» y «Soy [nombre]».
   - Poses, movimientos y rig de manos adaptados de la tesis. Algunas formas de
     la biblioteca de origen parten de configuraciones ASL; son aproximaciones
     pendientes de revisión en LSM. Ver `src/lexicon/LICENSE-Voz-abierta.txt`.
3. **Portal de intérpretes · señas guardadas**
   - Consulta de entradas del léxico, el abecedario y metadatos de muestras
     asociadas. Todos los ejemplos de la demo se presentan como borradores.
   - No muestra reseñas. El estudio de captura se abre por separado desde el inicio.
4. **Estudio Comunitario LSM**
   - Review de ~30 s: Correcta / Ajustar mano / Ajustar cara / Variante regional
     + organización y región.
   - Grabador de muestras: 3 s de landmarks JSON → `landmarks/{signId}/…json` en S3.
   - **Exportar corpus (.json)** para entrenamiento offline en Python de la tesis.
   - Solo el grupo Cognito `Validadores` puede escribir en AWS. El catálogo
     y las muestras en AWS tienen lectura pública en la configuración existente.

## Correr en local

```bash
npm install
npm run dev        # Vite dev server
npm test           # Vitest: mapeo de glosas + esquema de landmarks
npm run build      # tsc + vite build → dist/
```

Sin `amplify_outputs.json` el catálogo, el avatar y la exportación funcionan en
modo local. Las muestras capturadas sin sincronización se conservan en
`localStorage` tras recargar, dentro del mismo navegador y dirección del sitio.
Exporta el JSON antes de borrar los datos del sitio. Las reseñas locales siguen
siendo temporales. Para backend local:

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
normalizado en JSON para integrarlo con la tesis. El catálogo define la seña;
las muestras son observaciones asociadas a esa entrada, no una validación
automática. Para un corpus nacional, conservar variantes por región, documentar
el consentimiento y hacer que intérpretes y comunidades revisen el material antes
de publicarlo. Para entrenar un reconocedor, separar participantes y sesiones
entre entrenamiento y evaluación.

## Evidencia del Agent Toolkit

Ver `docs/AGENT_TOOLKIT_PROOF.md` — skill `aws-amplify` instalada con
`aws agent-toolkit add-skill` y usada para esta arquitectura Gen 2.
