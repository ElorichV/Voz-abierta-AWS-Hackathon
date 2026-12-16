# Voz Abierta Studio

[English](README.en.md) · [Demo en AWS Amplify](https://main.d3xi4aytnusug.amplifyapp.com/)

Voz Abierta Studio es un prototipo educativo de Lengua de Señas Mexicana (LSM) para practicar con un avatar y reunir muestras que puedan revisar comunidades sordas e intérpretes.

> **Contenido experimental y no certificado.** Las señas no han sido validadas ni certificadas por intérpretes, asociaciones ni autoridades de LSM. No sustituye a un intérprete certificado.

> **Ecosistema Voz Abierta:** Este repositorio corresponde a **Voz Abierta Studio** (plataforma educativa y de validación comunitaria sobre **AWS Amplify Gen 2**). ¿Buscas el prototipo local de traducción bidireccional en tiempo real? Visita el proyecto hermano: [**Voz Abierta (AI Hackathon × Clara)**](https://github.com/ElorichV/Voz-abierta).

## Qué puedes probar

| Modo | Qué hace |
| --- | --- |
| Aula | Escribe o dicta en español y el avatar reproduce glosas y deletreo. Con cámara y permiso, reconoce unos pocos gestos de demostración. |
| Abecedario y frases | Practica 29 letras, incluidas LL, Ñ y RR. Prueba «Hola», «¿Cómo estás?» o «Soy [nombre]». |
| Portal de señas guardadas | Filtra el catálogo, reproduce una entrada en el avatar y consulta sus muestras asociadas. El portal no muestra reseñas. |
| Demo de 1 clic | Simula ambos sentidos de la interacción sin pedir cámara ni micrófono. |

El avatar tiene dedos articulados y tres encuadres: **Plano medio**, **Ver manos** y **Perfil 3/4**. El Estudio, separado del portal, permite capturar muestras, exportar el corpus en JSON y registrar observaciones de validación.

## Cómo funciona

```mermaid
flowchart TD
    Text["Texto o dictado"] --> Gloss["Léxico de glosas y deletreo"]
    Gloss --> Avatar["Avatar Three.js"]
    Camera["Cámara"] --> Hands["MediaPipe en el navegador"]
    Hands --> Voice["Reglas de gestos y speechSynthesis"]
    Hands --> Studio["Estudio: muestra con consentimiento"]
    Studio --> Local["localStorage y exportación JSON"]
    Studio --> Cloud["Amplify Gen 2 y Cognito: Validadores"]
    Cloud --> S3["S3: coordenadas JSON"]
    Cloud --> Data["AppSync y DynamoDB: catálogo y metadatos"]
```

1. **Español a avatar.** [El mapeador de glosas](src/lib/gloss.ts) normaliza el texto y lo compara con un léxico; [la reproducción](src/three/motion.ts) anima las poses disponibles o recurre al deletreo. «Soy [nombre]» reproduce `YO` y deletrea el nombre. No usa IA generativa ni traduce libremente LSM.
2. **Cámara a voz.** [MediaPipe](src/mediapipe/HandCapture.tsx) sí usa aprendizaje automático: detecta puntos de las manos en el navegador. Unas reglas asignan unos pocos gestos de demostración y el navegador los lee con `speechSynthesis`. No reconoce conversaciones.
3. **Corpus.** [El Estudio](src/pages/Studio.tsx) normaliza los puntos respecto de la muñeca y a la escala de la mano. Con Amplify configurado, escribe el JSON en S3 y registra sus metadatos mediante AppSync en DynamoDB. Solo el grupo Cognito `Validadores` tiene permisos de escritura en AWS; la configuración permite lectura pública. Sin sincronización, las muestras quedan en `localStorage` del mismo navegador y sitio y se pueden exportar a JSON.

### Privacidad

No se suben ni se almacenan imágenes o video. La cámara se procesa en el navegador; la primera activación descarga el modelo y el WASM. El dictado es opcional y su tratamiento de audio depende del navegador. Guarda muestras solo con consentimiento explícito para el uso previsto. Como el backend permite lectura pública, no subas muestras privadas ni pongas nombres reales u otros datos identificatorios en las reseñas de la demo.

## Arranque local

Usa Node.js 24 y npm con soporte para el lockfile. Esta copia se verificó con Node.js `24.22.2` y npm `10.8.3`; el proyecto no fija versiones en `engines`. El entorno Windows documentado en la [evidencia de Agent Toolkit](docs/AGENT_TOOLKIT_PROOF.md) usó npm 11.

```bash
npm ci
npm test
npm run dev
```

Abre la URL que imprime Vite. No hace falta una cuenta AWS para probar el catálogo, el avatar o la captura y exportación locales. Vitest cubre glosas y deletreo, validación y persistencia de muestras, y el ritmo del saludo. Para compilar y probar la salida de producción:

```bash
npm run build
npm run preview
```

## Despliegue en Amplify

La demo pública se aloja en Amplify Hosting en `us-east-1` mediante un ZIP manual. El alojamiento del frontend y el backend son independientes:

1. Si necesitas el backend, configura un perfil AWS autorizado y ejecuta `npx ampx sandbox`. El sandbox crea recursos facturables. Para desarrollo con Vite, coloca el archivo de salidas generado en `public/amplify_outputs.json`. No lo subas a Git.
2. Ejecuta `npm run build`. Sin salidas de Amplify, el resultado inicia en modo local. Para activar el backend en el despliegue, comprueba que el archivo de salidas del entorno correcto esté en la raíz de `dist/`.
3. Comprime **el contenido** de `dist/`, con `index.html` y `assets/` en la raíz y rutas de archivo con `/`. En la consola de Amplify Hosting sube el ZIP a la rama correspondiente. Alternativamente, [`amplify.yml`](amplify.yml) contiene los comandos de compilación y `pipeline-deploy` para una conexión con Git. Comprueba en incógnito que el sitio y el avatar cargan sin iniciar sesión.

Consulta el [despliegue manual de Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html). Para una demo pequeña, el objetivo es **US$0 dentro de las franquicias o créditos aplicables**, no una factura comprobada ni una garantía. Revisa [los precios de Amplify](https://aws.amazon.com/amplify/pricing/) y [las condiciones de AWS Free Tier](https://aws.amazon.com/free/); Cognito, AppSync, DynamoDB y S3 pueden generar cargos según la cuenta, el plan y el uso. El modo local no requiere recursos de AWS.

## Código, tesis y próximos pasos

- [`src/pages/`](src/pages/): pantallas de Aula, Abecedario, Portal y Estudio.
- [`src/lib/`](src/lib/) y [`src/mediapipe/`](src/mediapipe/): glosas, voz, captura y persistencia.
- [`src/three/`](src/three/) y [`src/lexicon/`](src/lexicon/): visor, movimiento y datos de señas.
- [`amplify/`](amplify/): autenticación, datos y almacenamiento.

Studio adapta el léxico y el rig de manos de la [tesis Voz-abierta](https://github.com/ElorichV/Voz-abierta). Algunas configuraciones de origen son aproximaciones basadas en ASL; no equivalen a una validación en LSM. Para construir un corpus nacional, la prioridad es acordar consentimiento y usos con las comunidades, conservar variantes regionales, documentar procedencia y revisión con intérpretes, y separar por participante y sesión los datos de entrenamiento y evaluación.

## Hackathon

Proyecto para [AWS Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas), categoría `#social-good`. Consulta la [evidencia de instalación y uso de la skill de Amplify](docs/AGENT_TOOLKIT_PROOF.md), el [benchmark](docs/HACKATHON_BENCHMARK.md) y la [guía de entrega](docs/BUILDER_CENTER_SUBMISSION.md).

Código bajo [licencia MIT](LICENSE). Se conserva el [aviso de la tesis](src/lexicon/LICENSE-Voz-abierta.txt) para los datos y el rig reutilizados. La licencia del software no concede permiso para publicar muestras de participantes.
