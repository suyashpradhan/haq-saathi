# Haq Saathi (हक़ साथी)

> "Accident ke baad, aapka haq." A voice guide for the first 72 hours after a road accident in India, so a family does not lose money and protection the law already gives them.

This file is the project context for Claude Code. Read it fully before writing any code. When something here conflicts with a quick assumption, this file wins.

---

## 1. Why this exists (the problem)

After a road accident in India, a family may be legally owed money under up to seven different rules, each paid by a different office (hospital, police, sub-divisional officer, insurer, bank, tribunal). Almost nobody tells them. The deadlines start within hours, before the family has any documents.

Key facts (use these in UI copy and the deck, never invent new ones):
- India: about 1.72 lakh road deaths and 4.62 lakh injuries in 2023 (MoRTH, Road Accidents in India 2023).
- Hit-and-run: 67,387 hit-and-run accidents in 2022, but only 205 claims under the hit-and-run scheme in FY 2022-23 (Supreme Court, S. Rajaseekaran v. Union of India, Jan 2024).
- 70% of low-income and 63% of higher-income households are unaware of compensation schemes (Crashfree India, Jan 2026, via IndiaSpend/The Wire).
- 1.05 million motor accident claims worth Rs 80,455 crore pending; average timeline 3.6 years (same source).
- PM-RAHAT cashless treatment: only 22,481 victims benefited by 31 July 2026 (Lok Sabha reply, July 2026). In Odisha, 58 cases were dropped because police did not respond in time.

The money is usually lost in the first 72 hours: the victim reaches hospital late, police confirmation is missed, witnesses leave, the FIR is filed wrongly or not at all.

## 2. Who uses it

Primary user: a stressed relative (wife, brother, son, friend) standing in a hospital corridor or police station, holding a phone. Often:
- not tech-savvy, may read Hindi better than English, or read neither well
- speaks Hindi, Hinglish, Kannada, or another Indian language, often mixed mid-sentence
- has no documents yet (no FIR copy, no discharge summary, no passbook)
- is scared, tired, and has one hand free

Also designed for: a helper sitting with the family on a laptop (hospital help-desk staff, legal aid paralegal volunteers (DLSA), NGO caseworkers). Judges and the team also open it on a laptop, so the web layout must explain the product on its own.

Design for the family first: if a feature needs reading a paragraph or filling a field, redesign it as a spoken question. On a laptop, show the helper everything at once (the talk, the money, the facts and their sources).

## 3. What the product does (six parts, all voice-first)

**Round 2 prototype scope (user decision, 30 Nov 2026):** the app ships ONE flow: tell (parts 1-2) -> what is owed (part 3) -> what to say (part 4), plus a keyless "Try an example story" button. Parts 5 (witness) and 6 (papers + diary), the side panels/tabs and the auto-playing demo replay were removed from the code; they come back in the finale build (2-12 Dec) if selected. Do not re-add them without asking.

1. **Bolo kya hua (Corridor intake)**: user presses one big mic button and tells the story in any language. Live transcript. An LLM extracts structured facts into a typed CaseState. Every fact keeps the exact sentence it came from.
2. **Agla sawaal (Next-question engine)**: the app asks, out loud, only the one missing fact that changes the most money or the most urgent deadline. Example: "Truck ka number kisi ne dekha?" Yes/no questions get big Haan/Nahi buttons as well as voice.
3. **Aapka haq (Entitlements + clocks)**: a deterministic rules engine turns CaseState into entitlements with rupee amounts, status (Pakka / Ho sakta hai / Lagu nahi), deadlines, which office pays, documents needed, and the source rule. Live countdown clocks for the urgent ones (24h to reach hospital for PM-RAHAT, 24/48h police confirmation).
4. **Ye boliye (Speak-for-me scripts)**: the exact lines to say at the hospital desk or police station, in the user's language and in simple English. Shown full-screen in huge text with a loud play button, so the user can hold the phone up to the desk person.
5. **Gawah (Witness capture)**: one tap records a bystander in their own language. Saves timestamp, transcript, English translation, extracted vehicle details (colour, type, partial plate, direction), and a SHA-256 hash of the audio. Recording only, never editing.
6. **Kagaz (Papers + diary)**: a spoken diary ("Police ne bola DAR bhej diya") becomes a dated timeline. A claim pack is generated: pre-filled hit-and-run Form I, PMSBY claim checklist, owner-driver cover claim letter, and a case summary for legal aid. Plus a spoken summary read back in the family's language.

## 4. Entitlements the rules engine knows (v1)

Encode each as data in `src/rules/entitlements.ts` with: id, plain name (Hindi + English), legal name, conditions, amount logic, deadlines, paying office, documents, source citation, `lastVerified` date. Amounts and deadlines live ONLY here.

| id | Plain name | Conditions | Amount | Deadline / trap | Office | Source |
|---|---|---|---|---|---|---|
| `pm_rahat` | Muft ilaaj (free treatment) | Road accident involving a motor vehicle, any road; first hospitalisation within 24h of accident | Cashless treatment up to Rs 1,50,000 per victim, for 7 days from accident | Not eligible if first hospitalised after 24h. Police must confirm on the digital system within 24h (non-life-threatening) or 48h (life-threatening). Designated hospitals; non-designated hospitals give stabilisation only | Hospital (via NHA system), police | MoRTH Cashless Treatment of Road Accident Victims Scheme 2025 (S.O. 2015(E), 5 May 2025), renamed PM-RAHAT, launched 13 Feb 2026 |
| `hit_and_run` | Hit-and-run muavza | Offending vehicle NOT identified | Rs 2,00,000 death; Rs 50,000 grievous hurt | Apply on Form I + Form IV to the Claims Enquiry Officer (SDM/Tehsildar/RDO) of the sub-division WHERE the accident happened. Police must inform victim and send the First Accident Report to the Claims Enquiry Officer within 1 month. Enquiry report within 30 days, sanction within 15 days. Electronic portal via GI Council (2026 amendment). Docs: FIR, injury report (or post-mortem + death certificate), bank passbook, address proof | Claims Enquiry Officer -> Claims Settlement Commissioner -> GI Council | Compensation to Victims of Hit and Run Motor Accidents Scheme 2022 (MV Act s.161) |
| `no_fault_164` | Bina galti saabit kiye muavza | Vehicle identified (and insured) | Rs 5,00,000 death; Rs 2,50,000 grievous hurt | No need to prove negligence. Filed before MACT. Mark as "verify with legal aid" for choosing between s.164 and s.166 | Motor Accident Claims Tribunal | MV Act s.164 (in force 1 Apr 2022) |
| `mact_166` | Poora muavza (tribunal) | Vehicle identified | Calculated by tribunal (income, age, injury). Do NOT compute a number; show "tribunal decides" | 6-month limit in s.166(3) currently stayed by the Supreme Court (interim, Nov 2025). Still advise filing early. Police Detailed Accident Report is treated as a claim application under s.166(4) | MACT | MV Act s.166 |
| `cpa_owner_driver` | Gaadi bima ka accident cover | Victim is the registered owner-driver of the insured vehicle, held valid driving licence, and result is death or permanent total disability | Up to Rs 15,00,000 (fixed scale) | For ordinary injury without permanent disability: "Lagu nahi abhi". Needs vehicle policy number | Victim's own motor insurer | IRDAI, Compulsory Personal Accident cover (Rs 15 lakh since 2018) |
| `pmsby` | Rs 20 wala bank bima (PMSBY) | Victim aged 18-70, enrolled through bank (Rs 20/year auto-debit, usually around May-June), and death or permanent disability | Rs 2,00,000 death or total permanent disability; Rs 1,00,000 partial permanent disability | Tell user to look for a Rs 20 debit labelled PMSBY in the passbook/SMS. Claim through the bank branch | Victim's bank / its insurer | Pradhan Mantri Suraksha Bima Yojana (jansuraksha.gov.in) |
| `interim_164a` | Turant rahat (interim relief) | Claimant seeking compensation under the MV Act | Status pending: draft reported Rs 2,00,000 death, Rs 1,00,000 grievous injury | ALWAYS status "Ho sakta hai, verify". Supreme Court (Oct 2026) ordered wide publicity and Gazette publication; operational status unclear | Insurer / tribunal | Compensation to Victims (Interim Relief) Scheme 2026 (MV Act s.164A) |

Always available help (show in a "Madad" sheet): 112 emergency, NALSA free legal aid 15100, Tele-MANAS 14416.

Status rules:
- `Pakka` (confirmed): all conditions met by confirmed facts.
- `Ho sakta hai` (possible): depends on an unknown fact, a future outcome (e.g. permanent disability), or a rule whose status is uncertain. Always say what would make it Pakka.
- `Lagu nahi` (not applicable): a confirmed fact rules it out. Always say why in one line.

## 5. Non-negotiable engineering rules

1. **The LLM never decides money, eligibility, or deadlines.** LLMs do three things only: extract facts from speech, phrase questions/replies in the user's language, translate. Everything numeric comes from `src/rules`.
2. **Facts have provenance.** Every fact in CaseState stores: value, confidence (0-1), sourceTurnId, sourceQuote (exact words), status (`heard` | `confirmed` | `conflicting`). Low-confidence facts that change money must be confirmed by the user (Haan/Nahi) before they move an entitlement to Pakka.
3. **Never invent.** If the user did not say it, it is unknown. No guessing ages, times, vehicle numbers, or injuries.
4. **Keyless mode is first-class.** With no API keys and no `.env`, `docker-compose up` must show the whole flow working. With no model key, a deterministic word matcher (`src/extraction/matcher.ts`) extracts facts with exact quotes instead of the LLM, and replies use templates. "Try an example story" sends the CLAUDE.md section 10 story as an ordinary turn through the same pipeline.
5. **Provider boundary.** Speech-to-text, LLM, and text-to-speech each sit behind an interface with at least two implementations (real + fallback/fixture). Missing keys never crash the app; they show a friendly "key not set, using the word matcher / browser voice" chip.
6. **Append-only event log.** Every turn, fact change, confirmation, recording, and generated document is an event. CaseState is derived from events. This gives an audit trail and makes replay for debugging trivial.
7. **Not legal advice.** Every entitlement card links to its source and shows "Jaankari hai, kanooni salah nahi. Muft kanooni madad: 15100". Never help fabricate or exaggerate a claim. Witness audio is hashed and timestamped, never edited.
8. **Privacy.** If Aadhaar, bank account, or card numbers are spoken, mask them in transcripts and never send them to the LLM unmasked (regex redaction before extraction).

## 6. Tech stack

- Next.js (App Router) + React + TypeScript (strict), Tailwind CSS
- Zod for every boundary (API input/output, LLM JSON, rules input)
- SQLite via Drizzle ORM + better-sqlite3 (single file at `/data/haq.db`, Docker volume)
- LLM: provider interface, implementations for Anthropic, OpenAI and Sarvam (`sarvam-105b`, same key as Sarvam voice), chosen by env `LLM_PROVIDER`; plus a keyless `fixture` provider (no model: the word matcher extracts, templates reply). Use structured JSON output validated by Zod, one retry on validation failure, then degrade gracefully.
- Speech-to-text: Sarvam AI speech-to-text (handles Indian languages and code-mixing; check current Sarvam API docs for the model name and endpoint). Fallback: browser Web Speech API (hi-IN / en-IN / kn-IN).
- Text-to-speech: Sarvam AI text-to-speech. Fallback: recorded Sarvam clips in `public/voice/` (made with `VOICE_RECORD=1`), then browser `speechSynthesis`.
- No automated tests: this is a demo prototype (user decision, 29 Nov 2026). Verify by running the app. `npm run check` = typecheck + lint.
- Single Docker service, multi-stage build, Node 22 LTS, port 3000.

Environment (all optional):
```
LLM_PROVIDER=anthropic|openai|sarvam|fixture   (default: first key set; fixture when no key)
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
SARVAM_API_KEY=
```

## 7. Folder structure

```
src/
  app/                    Next.js routes and API routes
    page.tsx              Landing: one line, "Start, just speak", "Try an example story"
    case/[id]/            The case screen: one column, one flow
    api/transcribe/       audio -> transcript (provider)
    api/turn/             transcript -> extract -> merge -> rules -> plan -> reply
    api/confirm/          a Haan/Nahi tap on a fact
    api/tts/              text -> audio (provider)
  domain/                 CaseState, Fact, Event types (Zod), event reducer
  extraction/             LLM extraction prompts + parsers + redaction + keyless word matcher
  rules/                  entitlements.ts, clocks.ts, evaluate.ts (pure functions, no I/O)
  planner/                next-question selection (value of information)
  reply/                  reply composer (LLM phrasing, templated facts)
  scripts/                speak-for-me script templates per situation
  providers/              stt/, llm/, tts/ with real + fallback implementations
  db/                     drizzle schema, event store
  i18n/                   hi, en, kn strings
  components/             UI components
docs/                     ARCHITECTURE.md, PROMPTS.md
```

## 8. The turn loop (core pipeline)

```
audio blob
 -> STT provider -> { text, language, confidence }
 -> redact sensitive numbers
 -> extraction LLM (PROMPTS.md: EXTRACTOR) -> FactPatch[] (Zod-validated)
 -> event store: append TurnEvent + FactEvents
 -> reducer -> CaseState
 -> rules.evaluate(CaseState, now) -> { entitlements[], clocks[], missingFacts[] }
 -> planner.next(missingFacts, entitlements, clocks) -> { factKey, why, urgency }
 -> reply LLM (PROMPTS.md: REPLY) with locked facts -> short reply in user language
 -> TTS provider -> audio
 -> UI updates (urgent action card, entitlements, transcript, question)
```

Planner scoring: for each missing fact, score = (max rupee amount it can unlock or rule out, normalised) x urgency weight (clock expiring soon = high) x askability (can the relative know this right now). Ask exactly one question per turn. Never ask something already answered.

Core facts the extractor targets:
accidentTime, hospitalAdmissionTime, accidentPlace (city, area, state), victimName, victimAge, victimRole (driver | pillion | passenger | pedestrian | cyclist), victimVehicleType, victimIsRegisteredOwner, victimHasValidLicence, offendingVehicleIdentified (yes | no | partial), offendingVehicleDescription, offendingVehicleNumber (partial allowed), injurySeverity (minor | grievous | life_threatening | death), permanentDisabilityKnown, hospitalName, hospitalIsDesignated, firFiled, firNumber, policeStation, policeConfirmationDone, victimHasBankAccount, pmsbyDebitSeen, victimVehicleInsured, reporterRelation, preferredLanguage.

## 9. UI/UX principles ("hot knife through butter")

The user is scared and not tech-savvy. Every screen must pass this test: a 55-year-old who has never used an app like this can do the main thing within 5 seconds without reading.

- **Landing page first.** `/` is one screen: one line about the problem, "Start, just speak" and "Try an example story".
- **Laptop (>=1024px): a two-pane web layout (user decision, 30 Nov 2026).** Left pane: the conversation and the next question, with the Wispr Flow box pinned at the bottom. Right pane: "Most urgent now" (with "Say this") and the list of what the family may be owed; before anyone speaks, a "How this works" guide with "Try an example story". Each pane scrolls on its own. Visual reference: Linear / Stripe (white surfaces, thin grey borders, little colour, compact lists).
- **Phone: one column.** The urgent card, the latest exchange and the question, then what is owed; the big mic (with "Type instead") docked at the bottom. No tabs, no side panels.
- **Wispr Flow is the main input on a laptop.** A dictation box that Flow types into: text that arrives in bulk (Flow, paste, phone dictation) sends itself after 2s still, with "Sending…" and a "Wait, let me edit" button; typed text waits for Enter. Logged as input mode `flow`. The mic stays as a smaller second option.
- **Talk, don't type.** No forms anywhere.
- **Replies can be heard.** Replies auto-play after each turn (respect browser autoplay: start after first user tap); the latest reply has one "Play reply" button and "Say this" has its own play button. No speaker icons on every card (user decision, 30 Nov 2026).
- **Plain words first, legal names second.** Card title: "Muft ilaaj Rs 1.5 lakh tak". Small grey line under it: "PM-RAHAT scheme". Never show section numbers as the headline.
- **Money in Indian format:** Rs 1,50,000 or "1.5 lakh". Use the ₹ symbol.
- **Urgent action always on top.** A sticky red/amber card "Abhi sabse zaroori" with a countdown (e.g., "Police confirmation: 19 ghante bache") and one button: "Ye boliye" (opens the script).
- **Three status colours only:** green Pakka, amber Ho sakta hai, grey Lagu nahi. Each with an icon and a word, never colour alone.
- **Calm and readable, web-app sized:** 16px root, 15px body text, 16-18px headings in the app (bigger only on the landing hero and in "Say this"), tap targets at least 48px on phones (40px on a laptop), high contrast, no tiny grey text for anything important. Works at 360px wide and at 1440px.
- **Speak-for-me mode:** full-screen, black text on white, 32px+, one big "Sunaiye" (play) button, and the same text in English below for the desk person.
- **Confirmation by voice or two buttons:** "Haan" (green) and "Nahi" (grey), 56px tall, side by side.
- **Gentle states:** "Sun rahe hain..." while recording (pulsing mic + live waveform), "Samajh rahe hain..." while processing, friendly retry on errors. Never show a stack trace or raw JSON.
- **Language:** UI strings in English by default with a Hindi (Devanagari) toggle; replies in the language the user spoke. Kannada supported for speech.
- **Calm tone in copy:** short sentences, no jargon, no blame, no fear words. One emotional line only at the start: "Aap akele nahi hain. Ek ek karke samjhte hain."
- **Visual style:** a plain, clean web-app look: calm, trustworthy. Light grey background, white surfaces, one deep teal primary, status colours as above. No national emblem, tricolour, ministry names or government branding; the header says "Independent information service · Not a government website". Rounded cards, soft shadows. Use a Devanagari-friendly font (Noto Sans Devanagari) alongside Inter. No stock photos, no illustrations of accidents.

## 10. Example case (the "Try an example story" button and the video)

Bengaluru. Ramesh Kumar, 34, delivery rider, owns and rides his own insured two-wheeler, has a valid licence. Hit from behind by a white truck at about 9:40 PM on Hosur Road; the truck did not stop. Admitted to a hospital at about 12:30 AM (under 3 hours later). Fractured leg (grievous hurt), not life-threatening. Wife Sunita speaks Hinglish. A tea-stall owner saw a white truck whose number started with "KA 05". No FIR yet. Has an SBI account; Sunita is not sure about the Rs 20 debit.

Expected outcome: PM-RAHAT Pakka (clock: police confirmation within 24h); hit-and-run Rs 50,000 Ho sakta hai (vehicle partially identified, becomes Pakka if not traced); s.164 and s.166 Ho sakta hai (if vehicle traced through the partial plate); CPA Rs 15 lakh and PMSBY Ho sakta hai (only if permanent disability); interim relief Ho sakta hai (verify). Urgent actions: get FIR filed today mentioning the partial number; ask hospital to register under PM-RAHAT; note the tea-stall witness's name and phone number.

## 11. Hackathon constraints (Scaler x Wispr Flow, Round 2)

- Public GitHub repo. `docker-compose up` must start the app and show the main screen with NO secret keys.
- About 300+ lines of our own code written during the hackathon (we will write far more).
- Submission by 30 Nov 2026, 11:59 PM IST. Single submission.
- Demo video <= 3 minutes on YouTube.
- Pitch deck PDF (text-first).
- Build hands-free using Wispr Flow where possible.

## 12. Definition of done (v1)

- Fresh clone + `docker-compose up` (no `.env`) -> open http://localhost:3000 -> "Try an example story" shows the Ramesh case's urgent step, entitlements, clocks and "Say this" script, with zero keys. A judge's own typed story gets real facts from the word matcher.
- With keys set, a real spoken story in Hindi/Hinglish produces correct facts and entitlements.
- `npm run check` passes (typecheck + lint). No test suite.
- No console errors, Lighthouse accessibility 90+ on the case screen.
