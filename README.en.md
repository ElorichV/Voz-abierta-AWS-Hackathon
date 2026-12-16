# Voz Abierta Studio

[Español](README.md) · [Live demo on AWS Amplify](https://main.d3xi4aytnusug.amplifyapp.com/)

Voz Abierta Studio is a Mexican Sign Language (LSM) learning prototype for practicing with an avatar and collecting samples for review by Deaf communities and interpreters.

> **Experimental and uncertified content.** The signs have not been validated or certified by LSM interpreters, associations, or authorities. This app is not a substitute for a certified interpreter.

## What to try

| Mode | What it does |
| --- | --- |
| Classroom | Type or dictate in Spanish to play glosses and fingerspelling on the avatar. With camera permission, try recognition of a few demo gestures. |
| Alphabet and phrases | Practice 29 letters, including LL, Ñ, and RR. Try “Hola,” “¿Cómo estás?” or “Soy [name].” |
| Saved signs portal | Filter the catalog, preview a sign, and see its associated samples. Reviews are not shown in the portal. |
| One-click demo | Simulate both directions without a camera or microphone. |

The avatar has articulated fingers and three views: medium, hands, and three-quarter. A separate Studio screen captures samples, exports a JSON corpus, and records review notes.

## How it works

```mermaid
flowchart TD
    Text["Text or dictation"] --> Gloss["Gloss lexicon and fingerspelling"]
    Gloss --> Avatar["Three.js avatar"]
    Camera["Camera"] --> Hands["MediaPipe in the browser"]
    Hands --> Voice["Gesture rules and speechSynthesis"]
    Hands --> Studio["Studio: consented sample"]
    Studio --> Local["localStorage and JSON export"]
    Studio --> Cloud["Amplify Gen 2 and Cognito: Validadores"]
    Cloud --> S3["S3: JSON coordinates"]
    Cloud --> Data["AppSync and DynamoDB: catalog and metadata"]
```

- **Spanish to avatar:** [The gloss mapper](src/lib/gloss.ts) matches normalized text against a lexicon. [Playback](src/three/motion.ts) uses available poses or falls back to fingerspelling. “Soy [name]” plays `YO` and spells the name. This is rule-based playback, not generative AI or open-ended LSM translation.
- **Camera to speech:** [MediaPipe](src/mediapipe/HandCapture.tsx) uses machine learning to locate hand landmarks in the browser. A small set of rules labels demo gestures and the browser speaks the result through `speechSynthesis`. It does not recognize conversations.
- **Sample storage:** [Studio](src/pages/Studio.tsx) normalizes the coordinates relative to the wrist and hand size. With Amplify configured, sample JSON goes to S3 and its metadata goes through AppSync to DynamoDB. Only members of the Cognito `Validadores` group have AWS write permissions; the current schema grants public read access. Unsynced samples stay in this browser's `localStorage` and can be exported as JSON.

Images and video are not uploaded or stored. Camera processing stays in the browser; first use downloads the model and WASM. Dictation is optional and audio handling depends on the browser. Get explicit consent for the intended use, and do not send private samples or identifying review details to the public backend.

## Run locally

Use Node.js 24 and npm with lockfile support. This checkout was verified with Node.js `24.22.2` and npm `10.8.3`. The Windows environment recorded in the [Agent Toolkit evidence](docs/AGENT_TOOLKIT_PROOF.md) used npm 11; `package.json` does not set `engines`.

```bash
npm ci
npm test
npm run dev
```

Open the URL printed by Vite. The catalog, avatar, local capture, and export work without an AWS account. Vitest covers gloss mapping and fingerspelling, sample validation and persistence, and greeting motion. Run `npm run build` to create `dist/` and `npm run preview` to check the production build.

## Deploy and estimate cost

The live site uses a manual ZIP deployment on Amplify Hosting in `us-east-1`. To use a development backend, run `npx ampx sandbox` with an authorized AWS profile and place the generated outputs in `public/amplify_outputs.json`; keep that file out of Git. For hosting, build and zip the **contents** of `dist/` with `index.html` at the ZIP root and forward slashes in entry paths. Without the outputs file the frontend runs locally; for a connected deployment verify that the correct environment's file is at the root of `dist/`. Upload the archive to Amplify Hosting and verify that it opens in a private window. [`amplify.yml`](amplify.yml) also defines the build and `pipeline-deploy` commands for connected hosting. See [Amplify's manual deployment guide](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html).

A small demo targets **US$0 with applicable free allowances or credits**. That is an estimate, not verified billing. [Amplify pricing](https://aws.amazon.com/amplify/pricing/) and [AWS Free Tier terms](https://aws.amazon.com/free/) depend on the account, plan, and usage; Cognito, AppSync, DynamoDB, and S3 may incur separate charges. Local mode needs no AWS resources.

## Code, thesis and hackathon

- [`src/pages/`](src/pages/) contains the screens; [`src/lib/`](src/lib/) and [`src/mediapipe/`](src/mediapipe/) handle glosses, speech, capture, and persistence.
- [`src/three/`](src/three/) and [`src/lexicon/`](src/lexicon/) contain the viewer and sign data; [`amplify/`](amplify/) defines authentication, data, and storage.

Studio adapts the lexicon and hand rig from the [Voz-abierta thesis project](https://github.com/ElorichV/Voz-abierta). Some source handshapes are ASL-derived approximations, not validated LSM. A national community corpus needs documented consent, room for regional variants, accountable review by Deaf communities and interpreters, and evaluation split by participant and session.

Prepared for [AWS Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas) in `#social-good). See the [Agent Toolkit evidence](docs/AGENT_TOOLKIT_PROOF.md), [benchmark](docs/HACKATHON_BENCHMARK.md), and [submission guide in Spanish](docs/BUILDER_CENTER_SUBMISSION.md).

The code is [MIT licensed](LICENSE). The reused lexicon and rig retain the [thesis copyright notice](src/lexicon/LICENSE-Voz-abierta.txt). The software license does not grant permission to publish participant samples.
