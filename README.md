# Haq Saathi (हक़ साथी)

**Accident ke baad, aapka haq.** A voice-first guide for the first 72 hours after a road accident in India, so a family does not lose the money and protection the law already gives them.

A relative speaks in Hindi, Hinglish, Kannada or English. Haq Saathi listens, works out which of seven legal entitlements apply (free treatment, hit-and-run compensation, tribunal claims, insurance covers), shows the deadlines that are already running, and tells them exactly what to say at the hospital desk and the police station.

> Jaankari hai, kanooni salah nahi. Muft kanooni madad (free legal aid): **15100**.

## Run it

You need Docker. No API keys are needed.

```bash
docker-compose up --build
```

Then open http://localhost:3000 and tap **"Demo case dekhein"** (See the demo case).

<p>
  <img src="docs/screenshots/home.png" width="200" alt="Home: one big mic button">
  <img src="docs/screenshots/now.png" width="200" alt="Now tab: the urgent action with a countdown, the conversation and the next question">
  <img src="docs/screenshots/haq.png" width="200" alt="Money tab: entitlements with status, amount and paying office">
  <img src="docs/screenshots/speak.png" width="200" alt="Speak-for-me: the exact words to say at the police station, in huge text">
</p>
<p>
  <img src="docs/screenshots/gawah.png" width="200" alt="Witness tab: the tea-stall owner's account with vehicle details and a SHA-256 fingerprint">
  <img src="docs/screenshots/papers.png" width="200" alt="Claim papers: pre-filled hit-and-run Form I">
  <img src="docs/screenshots/help.png" width="200" alt="Help sheet: 112, free legal aid 15100, Tele-MANAS 14416">
</p>

### The demo

The demo plays the Ramesh Kumar case (Bengaluru, hit-and-run by a white truck, wife Sunita speaking Hinglish) on its own:

1. Six turns of Sunita's story: each transcript types in, the reply is spoken, the cards and clocks update.
2. The tea-stall witness is recorded, translated and hashed.
3. Two spoken diary notes become dated timeline entries.
4. The claim pack is made and a spoken summary is read back.

The bar at the bottom shows the step, an **Auto play** switch and a **Next** button, so you can pace it for a walkthrough. "Watch again" starts a fresh copy.

The red **Help** button in the header is always one tap away: 112, free legal aid 15100 and Tele-MANAS 14416.

With no keys set, the app runs in keyless demo mode: a fixture LLM and the browser's own voice. Case data is stored in SQLite at `/data/haq.db` inside a named Docker volume (`haq-data`), so it survives restarts.

## Optional keys

Copy the example file and fill in only what you have:

```bash
cp .env.example .env
```

| Variable | What it turns on |
|---|---|
| `LLM_PROVIDER` | `anthropic`, `openai` or `fixture`. Defaults to `fixture` when no key is set |
| `ANTHROPIC_API_KEY` | Live fact extraction and replies with Claude |
| `OPENAI_API_KEY` | Live fact extraction and replies with OpenAI |
| `ANTHROPIC_MODEL`, `OPENAI_MODEL` | Optional model overrides (defaults: `claude-opus-5-5`, `gpt-5-mini`) |
| `SARVAM_API_KEY` | Sarvam AI speech-to-text and text-to-speech for Indian languages |

`docker-compose` reads `.env` automatically. A missing key never crashes the app; it falls back and shows a small "Demo voice" chip. If a live provider fails during a session, the backup path runs and the header shows "Backup on".

Live turns aim for under 4 seconds: the transcript streams to the screen as soon as speech-to-text returns, and the reply LLM gets only the time left in that budget before a templated reply is used. Each live turn logs its stage timings.

## Develop locally

Node 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run check
```

`npm run check` runs the typecheck, lint and tests. `npm run format` applies Prettier.

## How it works

- The LLM only extracts facts from speech and phrases replies. **Money, eligibility and deadlines come only from the deterministic rules engine** in `src/rules`.
- Every fact keeps the exact words it came from and a confidence score. Low-confidence facts that change money are confirmed by voice (Haan / Nahi).
- Every turn is an event in an append-only log; the case state is derived from it.
- The demo case runs on its own story clock (02:40 IST, about three hours after the accident), so the countdowns read the same whenever it is opened.

## API

All inputs and outputs are validated with Zod.

| Route | What it does |
|---|---|
| `POST /api/cases` | Start a case (`{"demo": true}` for the Ramesh demo). Returns the greeting and its voice |
| `GET /api/cases/:id` | Case state, entitlements, clocks and the next question |
| `POST /api/turn` | One turn: text (JSON) or audio (multipart) → facts, rules, next question, reply, voice. Send `Accept: application/x-ndjson` to get progress lines (`heard`, `understood`) before the result |
| `POST /api/confirm` | A Haan / Nahi tap on a fact |
| `POST /api/transcribe` | Audio → transcript only |
| `POST /api/witness` | Witness audio → transcript, English translation, vehicle details, SHA-256 of the audio |
| `POST /api/diary` | A spoken diary note → dated timeline entry and fact changes |
| `POST /api/documents` | Claim pack: Form I, PMSBY checklist, owner-driver cover letter, legal aid summary |
| `POST /api/summary` | The case read back in the family's language |
| `POST /api/tts`, `GET /api/tts?id=` | Text → voice (audio, or a marker to use the browser's voice) |
| `GET /api/status` | Which providers are active, for the "Demo voice" / "Live voice" chip |
| `GET /api/health` | Liveness check for Docker |

## Docs

- [CLAUDE.md](CLAUDE.md): product, users, entitlement rules, engineering rules, UI principles, demo case
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): system design and key decisions
- [docs/PROMPTS.md](docs/PROMPTS.md): every runtime LLM prompt and its output schema

Built for the Scaler x Wispr Flow hackathon, Round 2.
