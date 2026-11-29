# Haq Saathi: architecture and decisions

## 1. What the system does, in one paragraph

A relative speaks about a road accident in their own language. The system turns speech into text, pulls out structured facts with the exact words they came from, stores them as events, and runs a deterministic rules engine that works out which of seven legal entitlements apply, how much money is involved, and which deadlines are running. A planner picks the single most valuable question to ask next. The reply is phrased by an LLM in the user's language, using only numbers the rules engine produced, and spoken back. The most urgent step comes with the exact words to say at the hospital or police station.

**Round 2 prototype scope (30 Nov 2026):** one flow only: tell -> what is owed -> what to say. Witness recording, the spoken diary and the claim pack were taken out of the code and come back in the finale build. Decisions about them (D8, D9, D20-D24) are kept below, marked *deferred*.

## 2. System diagram

```mermaid
flowchart TD
    U[Relative speaks] --> MIC[Browser: MediaRecorder / Web Speech]
    MIC --> STT[STT provider<br/>Sarvam | Browser]
    STT --> RED[Redaction<br/>Aadhaar, account, card numbers]
    RED --> EXT[Extractor<br/>LLM, or word matcher with no key<br/>facts + quotes + confidence]
    EXT --> ES[(Event store<br/>SQLite, append-only)]
    ES --> RDC[Reducer<br/>events -> CaseState]
    RDC --> RULES[Rules engine<br/>7 entitlements, clocks,<br/>missing facts]
    RULES --> PLAN[Planner<br/>value of information]
    PLAN --> REPLY[Reply LLM<br/>phrasing only,<br/>locked numbers]
    REPLY --> TTS[TTS provider<br/>Sarvam | Recorded clips | Browser]
    TTS --> UI[UI: one column<br/>urgent step + Say this, talk, what is owed]
    RULES --> UI
```

## 3. Components

| Component | Responsibility | Pure? |
|---|---|---|
| STT provider | Audio to text + detected language | No (I/O) |
| Redaction | Mask sensitive numbers before any LLM call | Yes |
| Extractor | Utterance + case state -> fact patches with quote, confidence, contradiction flag | No (LLM); the keyless word matcher is pure |
| Event store | Append-only events per case in SQLite | No (DB) |
| Reducer | Events -> CaseState, marks conflicts | Yes |
| Rules engine | CaseState + now -> entitlements, clocks, missing facts | Yes |
| Planner | Pick one next question by value of information | Yes |
| Reply composer | Phrase acknowledgement + urgent action + question in user language | No (LLM), with templated fallback |
| TTS provider | Text to audio | No (I/O) |
| Script adapter | Fixed legal templates -> user language + English | No (LLM), template is the source |

## 4. Data model

- **Case**: id, createdAt, preferredLanguage.
- **Event** (append-only): id, caseId, type, payload (JSON, Zod-validated per type), createdAt.
  Types: CaseCreated, TurnRecorded, FactsPatched, FactConfirmed, FactRejected, plus WitnessRecorded, DiaryNoted, DocumentGenerated (kept in the schema for the deferred parts; the prototype never writes them).
- **Fact** (inside CaseState): key, value, confidence, status (heard | confirmed | conflicting), source (user | witness | diary), sourceTurnId, sourceQuote, updatedAt.
- **Evaluation** (computed, never stored as truth): entitlements[], clocks[], missingFacts[].

## 5. Key decisions and why

| # | Decision | Why | Alternatives considered | Trade-off accepted |
|---|---|---|---|---|
| D1 | **LLM extracts and phrases; rules decide money and deadlines** | Money and legal deadlines must be exact, explainable, and testable. LLMs can hallucinate a scheme or a number, and in this domain a wrong number hurts a family | Let the LLM reason over scheme text (RAG) | Adding a new scheme needs code + data, not just a document. Worth it for correctness |
| D2 | **Every fact keeps its source quote and confidence** | The family and a legal aid volunteer must see why the app believes something. Low-confidence money facts get confirmed by voice | Store only final values | Slightly bigger state and UI; much higher trust |
| D3 | **Planner asks one question at a time, chosen by value of information** | A scared person cannot handle a form. The question that unlocks or rules out the most money, or protects the most urgent deadline, goes first | Fixed questionnaire order; free chat | Needs scoring logic and tests; conversation feels much shorter |
| D4 | **Append-only event log, state derived by a reducer** | Audit trail for claims, easy undo of wrong facts, deterministic replay for debugging | Mutable case row | More code up front; replay and debugging become trivial |
| D5 | **Provider interfaces with real, browser, and fixture implementations** | The app must start with no keys (hackathon rule), survive a provider outage, and avoid lock-in if a service gets expensive | Call one vendor directly | A little abstraction; we can switch STT/LLM/TTS with one env var |
| D6 | **Sarvam for Indian speech, browser speech as fallback** | Users mix Hindi, English and Kannada mid-sentence; Indian-language speech models handle this better than generic ones. Browser speech keeps the app working at zero cost | Whisper only; browser only | One more vendor; fallback quality is lower but never zero |
| D7 | **Keyless mode: a deterministic word matcher stands in for the LLM, and "Try an example story" sends a real story as an ordinary turn** | Evaluators run `docker-compose up` without keys. They should see the real product and be able to type their own story, not watch a canned replay | Replaying bundled fixtures; a "key not set" screen | The matcher only knows common phrases, so free stories get fewer facts; it never guesses, and every fact keeps its exact quote |
| D8 | ***Deferred.* Witness audio is hashed and timestamped, never edited** | Courts and insurers are fighting fraud (Supreme Court ordered state SITs in Aug 2026). Our records must be trustworthy and we must never help fabricate | Store transcript only | Stores audio bytes; small privacy cost, handled by local storage and consent copy |
| D9 | ***Deferred.* Claim pack is template-generated, not LLM-written** | Government forms have fixed fields; templates guarantee every number matches the rules engine | Ask the LLM to draft letters | Less flexible wording; zero risk of invented amounts |
| D10 | **Redact Aadhaar, account and card numbers before any LLM call** | People read numbers aloud when stressed. Those should never leave the device unmasked | Trust the provider | Masked numbers must be re-entered in printed forms by hand, which is correct anyway |
| D11 | **SQLite in one Docker service** | One command to run, nothing to configure, survives restarts via a volume | Postgres + separate services | Not built for multi-region scale; irrelevant for this stage |
| D12 | **Laptop: two panes (the talk and its input on the left; what to do now and what is owed on the right). Phone: one column** | On a laptop the helper and a judge should see the words and the result side by side, like a normal web app, and know what to do from a "How this works" guide before anyone speaks. On a phone the family needs one thing at a time with big targets | A centred one-column page everywhere (felt like a phone screen on a laptop); a 3-column workspace (too cluttered) | Two layouts of the same components |
| D13 | **Plain-language names first, legal names second** | "Muft ilaaj ₹1.5 lakh tak" is understood instantly; "PM-RAHAT u/s 162" is not | Legal names only | Need to maintain two names per rule |
| D14 | **Status model: Pakka / Ho sakta hai / Lagu nahi, always with a reason** | Honest about uncertainty (e.g. permanent disability not known yet) without hiding possible money | Binary eligible/not eligible | Slightly more UI; avoids false promises |
| D15 | **Rules carry source + lastVerified date** | Laws here are moving (interim relief scheme pending Gazette, 6-month tribunal limit stayed). Users and reviewers can see how fresh a rule is | Undated rules | A review process is needed before each release |
| D16 | **The LLM returns JSON from the prompt; Zod validates it, with one retry carrying the error** | Works the same across Anthropic, OpenAI and fixtures; fact values differ in type per key, which a single strict API schema handles poorly | Provider-enforced structured outputs | One extra round trip on a bad answer; after that the turn degrades to a templated reply |
| D17 | **Replies are checked: every number must come from the rules output, and spoken replies stay short** | The reply LLM phrases, it never adds a figure. A reply with a number we did not give it is replaced by a fixed template | Trust the prompt alone | An occasional good LLM reply is thrown away for a plainer template |
| D18 | **A quote the extractor returns that is not in the transcript caps that fact's confidence at 0.6** | Provenance must be real; an ungrounded fact is kept but must be confirmed by Haan / Nahi before it can make money Pakka | Drop the fact | One more confirmation question in rare cases |
| D20 | ***Deferred.* The legal aid summary takes only the narrative from the LLM; every table, amount and deadline in the claim pack comes from templates and the rules output** | A volunteer may file from this paper. The narrative is checked like replies (every number must be in the input, spoken text stays short) and falls back to a template | Let the LLM write the whole summary | Plainer wording when the check fails; tables never drift from the cards |
| D21 | ***Deferred.* The demo witness hashes its bundled transcript and is marked as a sample** | The demo has no real recording, but the hash and the "never edited" story should still be visible. Marking it `audioIsSample` keeps the record honest; a live witness without audio is refused | Fake an audio file; skip the hash in demo | The demo hash is of text, and the card says so |
| D22 | ***Deferred.* Witness recording keeps the raw audio alongside browser speech recognition** | Browser recognition gives no audio, but the hash must be of what was actually said. MediaRecorder runs in parallel; the witness gets longer pauses (4 s) and up to 3 minutes | Hash the transcript only | Two capture paths on one mic; the recogniser language must be picked for the witness in browser mode |
| D23 | ***Deferred.* Each visit to the claim papers regenerates the pack and logs `DocumentGenerated` events** | Papers always match the latest facts, and the audit trail shows what was printed and when | Cache the pack | Repeat visits add events and timeline entries (grouped by time in the timeline) |
| D24 | ***Deferred.* The demo director reads its progress from the case state, not from a timer** | Turns played, witnesses, diary notes and papers are already in the event log, so a reload, a "Next" tap or auto play all resume at the right step | A client-side step counter | The demo script (`src/demo/script.ts`) must match the bundled fixture counts |
| D25 | **`/api/turn` streams NDJSON progress when asked (`Accept: application/x-ndjson`)** | The family sees their own words within a second of STT, then "checking", long before the reply is ready. Plain JSON stays for scripts and tests | Server-sent events; no progress | The client reads a small line protocol; a stream that ends without a result counts as a network error |
| D26 | **The reply LLM gets what is left of a 4-second turn budget, then falls back to the template** | Speed matters more than polish for someone in a corridor. Facts and rules are already done; only the phrasing waits | Wait for the LLM however long it takes | A slow provider gives the plainer template reply; stage timings are logged as `[turn]` lines |
| D27 | **Every fallback is visible: a small chip with no keys, "Backup on" when a live provider failed this session** | The family and a judge should know when the app is running on its backup path, without an error screen | Silent fallback | One more chip in a tight header |
| D28 | **A one-screen landing page at `/`: one line about the problem, "Start, just speak" and "Try an example story"** | A judge or a new helper should know what this is in one glance, and be one tap from the flow | Straight into the mic screen; a long explainer page | The full story of the problem lives in the README and the deck |
| D30 | **Wispr Flow through a dictation box, not its API** | Flow's developer API is invite-only (its docs say the API service is not on offer). Flow types into any focused text field, so a box that Flow types into needs no key and works for everyone who has Flow | Integrate the Flow API; mic only | We cannot tell Flow apart from a paste or phone dictation, so all of them count as "flow" input |
| D31 | **Text that arrives in bulk sends itself after 2 s still; typed text waits for Enter** | Flow inserts a whole phrase at once (`insertFromPaste`, `insertReplacementText` or a multi-character `insertText`). Auto-send keeps it hands-free; a visible "Sending…" bar and "Wait, let me edit" keep the helper in control. While a reply is pending, the message waits for it | Always auto-send; always wait for Enter | A heuristic: an IME that inserts whole words may be treated as dictation |
| D32 | **Turns record input mode `flow`** | The audit trail and the conversation show how each turn came in ("You · via Wispr Flow"), next to voice, text and tap | Record Flow as plain text | One more enum value |

## 6. The turn, step by step

1. Browser records audio (auto-stops after 2.5s silence) and sends it with the case id.
2. STT returns text and language. Empty text -> friendly retry.
3. Redaction masks sensitive numbers.
4. Extractor returns fact patches; Zod validates; one retry on failure; on second failure we keep the transcript and ask the user to repeat in simpler words.
5. Events appended: TurnRecorded, FactsPatched.
6. Reducer rebuilds CaseState; contradictions become `conflicting`.
7. Rules evaluate entitlements, clocks, missing facts at the current time.
8. Planner picks one question (confirmation of a low-confidence money fact first, then highest value-of-information fact).
9. Reply composer phrases the response with locked numbers; templated fallback if the LLM fails.
10. TTS speaks; UI updates cards, clocks, and the urgent action.

Latency target: under 4 seconds per turn in live mode. The route streams progress lines (`heard` with the redacted transcript after step 3, `understood` after step 5) and then the result, so the screen shows the family's words while the rest runs. The reply LLM gets the time left in the budget minus a reserve for the voice (D26). Live turns log stage timings (`sttMs`, `extractMs`, `replyMs`, `ttsMs`, `totalMs`).

## 7. Failure modes and what the user sees

| Failure | Behaviour |
|---|---|
| No API keys | Small chip in the header; the word matcher understands, templates reply, recorded clips or the browser speak |
| STT error or empty text | "Kuch sunai nahi diya, phir se boliye" + typing fallback |
| LLM invalid JSON twice | Keep transcript, templated reply, ask a simpler question |
| LLM down | Templated replies; rules and clocks still work |
| TTS down | Browser speechSynthesis |
| Mic permission denied | Short visual explainer (how to allow the mic) + "Type instead" + "Try mic again" |
| Browser has no mic or speech support | Explainer + typing fallback (on a laptop, the Wispr Flow box is always there) |
| Network error or server error | Calm notice with a "Try again" button that repeats the same request |
| Phone goes offline | Banner under the header; nothing is lost, retry when back |
| Live provider failed mid-session | Fallback path runs, "Backup on" chip in the header |
| Page crash or unknown case | Bilingual error page with retry and a way home; never a stack trace |
| Rule uncertain in law | Status "Ho sakta hai, verify" with source and date |

## 8. Security and privacy

- Sensitive numbers redacted before LLM calls.
- Case data stored locally in SQLite inside the container volume; no third-party analytics on case content.
- Audio sent only to the configured STT provider.
- Clear disclaimer: information, not legal advice; NALSA 15100 for free legal aid.

## 9. Checking it works

This is a prototype, so there is no test suite (decision of 29 Nov 2026). `npm run check` runs the typecheck and lint. Before submission: fresh clone + `docker-compose up` with no `.env`, then "Try an example story" and one typed story of our own.
