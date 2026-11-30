# Haq Saathi (हक़ साथी)

**After a road accident in India, the law already owes the family money. Haq Saathi shows them what, and what to do first.**

**Try it live: [haq-saathi-app.vercel.app](https://haq-saathi-app.vercel.app)** · [Pitch deck (PDF)](docs/pitch-deck.pdf) · [Video script](docs/video-script.md)

<img src="docs/screenshots/landing.png" alt="Haq Saathi: Road accident? See what the family is owed. A box to write what happened and one button.">

## The problem

- India lost about **1.72 lakh people** to road accidents in 2023, and **4.62 lakh** were injured (MoRTH, Road Accidents in India 2023).
- A family may be owed money under up to **seven different rules**, each paid by a different office: the hospital, the police, the sub-divisional officer, an insurer, a bank, a tribunal.
- Almost nobody tells them. **70%** of low-income households do not know these schemes exist (Crashfree India, Jan 2026).
- In 2022 there were **67,387** hit-and-run accidents, but only **205** claims under the hit-and-run scheme (Supreme Court, Jan 2024).
- The deadlines start within hours: free treatment needs the victim in hospital within 24 hours and police confirmation soon after. The money is usually lost in the first 72 hours.

## What it does

1. **Write what happened**, in your own words: Hindi, English or a mix.
2. **See what to do first**, for example "File the FIR today, and mention the partial number", with a **Say this** button that shows the exact words for the police station in big text.
3. **See what the family may be owed**: each rule with its amount, its deadline, who pays, and its source.

<img src="docs/screenshots/result.png" alt="The result: the most urgent step with a Say this button, then seven entitlements with amounts and Confirmed / Possible labels">

## Try it

Open **https://haq-saathi-app.vercel.app** and press **Use an example story**, or write your own.

Or run it yourself. You only need Docker.

```bash
docker-compose up --build
```

Open http://localhost:3000, then press **Use an example story**, or write your own.

No keys, no accounts, no setup. Nothing you write leaves your browser.

## How it works

```
your story -> find the facts -> legal rules -> what to do now, what is owed, what to say
```

- **Find the facts.** A simple word matcher picks out facts like the time, the place, the vehicle, the injury and the FIR. Each fact keeps the exact words it came from. It never guesses: if you did not say it, it is unknown.
- **Legal rules.** Money, eligibility and deadlines come only from a fixed rules engine ([src/rules](src/rules)), where every amount has its source and the date it was checked. Nothing is made up by an AI.
- **What to say.** The words for the police station or hospital desk are filled in from the facts.

This is an early prototype. It understands common phrases, not every way of telling a story.

<p>
  <img src="docs/screenshots/phone.png" width="240" alt="The result on a phone">
  <img src="docs/screenshots/speak.png" width="240" alt="Say this: the exact words for the police station, in big text, with a play button">
</p>

## Run it without Docker

Node 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

## What comes next

Speaking instead of typing, in Indian languages; one follow-up question at a time; recording a witness; and filling in the claim forms. See the [pitch deck](docs/pitch-deck.pdf) and the [video script](docs/video-script.md).

---

Information, not legal advice. Free legal aid: **15100**. Emergency: **112**. Haq Saathi is an independent tool, not a government website.

Built by team Suyash9 for the Scaler x Wispr Flow hackathon.
