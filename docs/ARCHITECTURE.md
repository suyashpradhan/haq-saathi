# Haq Saathi: architecture

## 1. The prototype in one paragraph

A relative writes what happened after a road accident. The page masks any Aadhaar, bank or card numbers, a word matcher pulls out the facts (each with the exact words it came from), the facts become events, a reducer turns the events into a case, and a deterministic rules engine works out which of seven legal entitlements apply, how much money is involved, which deadlines are running and the most urgent thing to do. The page shows that urgent step with the exact words to say, then the entitlements. Everything runs in the browser: no AI model, no speech service, no database, no keys.

## 2. Diagram

```mermaid
flowchart LR
    S[Story text] --> R[Redaction<br/>Aadhaar, account, card]
    R --> M[Word matcher<br/>facts + exact quotes]
    M --> E[Events<br/>CaseCreated, TurnRecorded, FactsPatched]
    E --> D[Reducer<br/>events -> CaseState]
    D --> RULES[Rules engine<br/>7 entitlements, clocks, actions]
    RULES --> UI[Page: most urgent step + Say this,<br/>what the family may be owed]
    D --> SC[Say this scripts<br/>templates filled from facts]
    SC --> UI
```

The entry point is `checkStory(text, now)` in `src/check/checkStory.ts`.

## 3. Components

| Component | Responsibility | Where |
|---|---|---|
| Redaction | Mask sensitive numbers before anything else reads the text | `src/extraction/redact.ts` |
| Word matcher | Story -> fact patches with quote and confidence; never guesses | `src/extraction/matcher.ts` |
| Guards | Times are in the past; admission comes after the accident; "partial" needs a number | `src/extraction/extract.ts` |
| Reducer | Events -> CaseState | `src/domain/reducer.ts` |
| Rules engine | CaseState + now -> entitlements, clocks, urgent actions | `src/rules` |
| Scripts | Fixed templates for the police station and hospital desk, filled from facts | `src/scripts` |
| Page | Story box, then the result | `src/components/home` |

## 4. Key decisions

| # | Decision | Why | Trade-off |
|---|---|---|---|
| D1 | **Rules decide money and deadlines; nothing else does** | A wrong number hurts a family. Amounts, conditions and deadlines live only in `src/rules/entitlements.ts`, each with its source and the date it was checked | Adding a scheme needs code and data, not a document |
| D2 | **Every fact keeps its exact quote** | The family or a legal aid volunteer can see why the app believes something | Slightly bigger state |
| D3 | **Events, then a reducer** | The same model the full product uses for its audit trail; the prototype builds the events in memory | A few more lines than setting fields directly |
| D4 | **Keyless word matcher instead of an AI model, for now** | Judges run `docker-compose up` with no keys; nothing to configure or pay for; the result is the same every time | Understands common phrases only, so free stories get fewer facts |
| D5 | **Runs in the browser** | No database, no server state, nothing leaves the device | No saved cases; reload starts over |
| D6 | **Plain names first, legal names second; three statuses (Confirmed, Possible, Not applicable), always with a reason** | Honest about uncertainty without hiding money that may be owed | Two names per rule |
| D7 | **One page, two states** | A first-time visitor understands it in seconds: write, then read the result | No follow-up questions yet (finale build) |

## 5. What comes back in the finale build

Speech-to-text in Indian languages (Sarvam) and Wispr Flow dictation; an LLM extractor behind a provider interface with this word matcher as its keyless fallback; one follow-up question per turn chosen by value of information; witness recording with a SHA-256 hash; claim papers (Form I, PMSBY checklist, CPA letter); a stored append-only event log.

## 6. Checking it works

No test suite (prototype, decision of 29 Nov 2026). `npm run check` runs the typecheck and lint. Before submission: fresh clone + `docker-compose up`, then "Use an example story" and one typed story.
