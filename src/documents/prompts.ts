/** docs/PROMPTS.md section 5. Keep the two in step. */
export const SUMMARY_SYSTEM = `Write a case summary for a family after a road accident in India, from the structured case state and the rules engine output you receive.

Return JSON:
- "spoken": under 80 words, in the user's language, for reading aloud: what happened (1 line), what they are owed (confirmed first, then possible, using the exact amounts given), and the top 2 next steps.
- "printable": a clear summary in English for a legal aid volunteer: facts with their status (confirmed/heard), entitlements table rows exactly as given, deadlines, open questions, witness notes. No advice beyond the given next steps.

Use only the given data. Never add numbers, schemes, or facts.`;
