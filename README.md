# Haq Saathi (हक़ साथी)

**Accident ke baad, aapka haq.** A voice-first guide for the first 72 hours after a road accident in India, so a family does not lose the money and protection the law already gives them.

A relative speaks in Hindi, Hinglish, Kannada or English. Haq Saathi listens, works out which of seven legal entitlements apply (free treatment, hit-and-run compensation, tribunal claims, insurance covers), shows the deadlines that are already running, and tells them exactly what to say at the hospital desk and the police station.

> Jaankari hai, kanooni salah nahi. Muft kanooni madad (free legal aid): **15100**.

## Run it

You need Docker. No API keys are needed.

```bash
docker-compose up --build
```

Then open http://localhost:3000.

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
| `SARVAM_API_KEY` | Sarvam AI speech-to-text and text-to-speech for Indian languages |

`docker-compose` reads `.env` automatically. A missing key never crashes the app; it falls back and shows a small "Demo voice" chip.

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

## Docs

- [CLAUDE.md](CLAUDE.md): product, users, entitlement rules, engineering rules, UI principles, demo case
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): system design and key decisions
- [docs/PROMPTS.md](docs/PROMPTS.md): every runtime LLM prompt and its output schema

Built for the Scaler x Wispr Flow hackathon, Round 2.
