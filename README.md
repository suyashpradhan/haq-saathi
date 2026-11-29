# Haq Saathi (हक़ साथी)

**Accident ke baad, aapka haq.** A voice-first guide for the first hours after a road accident in India, so a family does not lose the money and protection the law already gives them.

After a road accident, a family may be owed money under up to seven different rules, each paid by a different office. Almost nobody tells them, and the deadlines start within hours. Haq Saathi listens to what happened, in Hindi, Hinglish or English, and answers three things:

1. **What to do right now**, with a live countdown (for example: file the FIR today, or get the police to confirm free treatment in time).
2. **What the family may be owed**: each entitlement with its amount and status (Confirmed, Possible, Not for this case).
3. **What to say** at the police station or hospital desk, full screen in big text, with a play button.

> Information, not legal advice. Free legal aid: **15100**. Haq Saathi is an independent tool, not a government website.

## Run it

You need Docker. No API keys and no `.env` file are needed.

```bash
docker-compose up --build
```

Open http://localhost:3000.

- **Try an example story** sends a real example (Ramesh, hit by a truck that did not stop) through the whole flow in one click.
- **Start, just speak** lets you tell your own story: type it, dictate it with Wispr Flow, or use the microphone.

<img src="docs/screenshots/landing.png" alt="Landing page: Road accident? See what the family is owed. One button to start, one to try the example">

<img src="docs/screenshots/case.png" alt="The case on a laptop: the conversation and next question on the left; the most urgent step with a Say this button and what the family may be owed on the right">

<p>
  <img src="docs/screenshots/phone.png" width="240" alt="The same case on a phone: the urgent step on top, the talk, and the microphone at the bottom">
  <img src="docs/screenshots/speak.png" width="240" alt="Say this: the exact words for the police station, in big text, with a play button">
</p>

## One flow

1. **Tell.** The family says what happened, in any mix of languages. Each turn the app asks the one question that changes the most money or the most urgent deadline, with big Yes / No buttons.
2. **See what is owed.** A deterministic rules engine turns the facts into entitlements, amounts and deadlines. The AI never decides money, eligibility or deadlines.
3. **Say it.** The most urgent step has a **Say this** button with the exact lines for the desk, built from the case.

The red **Help** button is always one click away: 112, free legal aid 15100, Tele-MANAS 14416.

## With and without keys

| Mode | Understanding what was said | Voice |
|---|---|---|
| No keys (default) | A built-in word matcher for common phrases ("truck bhaag gaya", "taang toot gayi", "raat 9:40 baje", "KA 05"). Rough, but it never guesses | Recorded Sarvam clips for the example, otherwise the browser's voice |
| `SARVAM_API_KEY` | Sarvam's own model (`sarvam-105b`) for free speech in Indian languages | Sarvam speech-to-text and a natural Indian voice |
| `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` | Claude or OpenAI for understanding and replies | Browser voice unless Sarvam is also set |

To add keys:

```bash
cp .env.example .env
```

| Variable | What it turns on |
|---|---|
| `LLM_PROVIDER` | `anthropic`, `openai`, `sarvam` or `fixture` (keyless). With none chosen, the first key set wins (Anthropic, OpenAI, Sarvam) |
| `SARVAM_API_KEY` | Sarvam speech-to-text, voice and, with no other model key, Sarvam's model |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` | Claude or OpenAI for understanding and replies |
| `ANTHROPIC_MODEL`, `OPENAI_MODEL`, `SARVAM_MODEL` | Model overrides (defaults: `claude-opus-5-5`, `gpt-5-mini`, `sarvam-105b`) |
| `VOICE_RECORD` | `1` saves every Sarvam clip to `public/voice/`, so keyless mode plays the same human voice |

A missing key never crashes the app: it falls back and the header shows a small "Demo voice" chip. Case data is stored in SQLite at `/data/haq.db` in a Docker volume.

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

`npm run check` runs the typecheck and lint. This is a prototype, so there is no test suite: verify by running the app.

## How it works

- **The AI only extracts facts and phrases replies.** Money, eligibility and deadlines come only from the rules engine in `src/rules`, where every amount and deadline has its source.
- **Every fact keeps the exact words it came from** and a confidence score. Low-confidence facts that change money are confirmed with Yes / No first.
- **Every turn is an event** in an append-only log; the case is derived from it.
- Aadhaar, bank account and card numbers are masked before anything reaches a model.

```
words (typed, Wispr Flow, or mic) -> facts (AI or word matcher) -> event log
 -> rules engine -> entitlements, clocks, urgent step -> one next question -> reply + voice
```

## API

All inputs and outputs are validated with Zod.

| Route | What it does |
|---|---|
| `POST /api/cases` | Start a case. Returns the greeting and its voice |
| `GET /api/cases/:id` | Case state, entitlements, clocks and the next question |
| `POST /api/turn` | One turn: text (JSON) or audio (multipart) → facts, rules, next question, reply, voice. Send `Accept: application/x-ndjson` for progress lines first |
| `POST /api/confirm` | A Yes / No tap on a fact |
| `POST /api/transcribe` | Audio → transcript only |
| `POST /api/tts`, `GET /api/tts?id=` | Text → voice (audio, or a marker to use the browser's voice) |
| `GET /api/status` | Which providers are active |
| `GET /api/health` | Liveness check for Docker |

## Docs

- [CLAUDE.md](CLAUDE.md): product, users, entitlement rules, engineering rules
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): system design
- [docs/PROMPTS.md](docs/PROMPTS.md): every runtime AI prompt and its output schema

Built for the Scaler x Wispr Flow hackathon, Round 2.
