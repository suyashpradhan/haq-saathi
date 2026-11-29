import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CaseState } from "@/domain/caseState";
import { buildClaimPack, shareText, type ClaimDocument } from "@/documents";
import { reduceCase } from "@/domain/reducer";
import { RAMESH_SUMMARY } from "@/demo";
import { runClaimPack, viewCase } from "@/pipeline";
import { CPA_OWNER_DRIVER, ENTITLEMENTS, HIT_AND_RUN, PM_RAHAT, PMSBY } from "@/rules/entitlements";
import { evaluate } from "@/rules/evaluate";
import { formatInr } from "@/rules/money";
import type { Evaluation } from "@/rules/types";
import { created, ist, patch, patched } from "../support/builders";
import { rameshFullStory } from "../support/demoCase";

const text = (doc: ClaimDocument) => JSON.stringify(doc.blocks);
const byKind = (docs: ClaimDocument[], kind: ClaimDocument["kind"]) => {
  const doc = docs.find((d) => d.kind === kind);
  if (!doc) throw new Error(`no ${kind}`);
  return doc;
};

/** Every rupee figure the rules know, as it prints. */
function ruleAmounts(): Set<string> {
  const amounts = new Set<string>();
  const collect = (v: unknown) => {
    if (typeof v === "number") amounts.add(formatInr(v));
    else if (v && typeof v === "object") Object.values(v).forEach(collect);
  };
  collect(ENTITLEMENTS);
  collect({ PM_RAHAT, HIT_AND_RUN, CPA_OWNER_DRIVER, PMSBY });
  return amounts;
}

describe("claim pack for the Ramesh demo", () => {
  let env: Awaited<ReturnType<typeof rameshFullStory>>["env"];
  let caseId = "";
  let state: CaseState;
  let evaluation: Evaluation;
  let docs: ClaimDocument[];
  let source = "";

  beforeAll(async () => {
    ({ env, caseId } = await rameshFullStory());
    const pack = await runClaimPack(env.deps, { caseId });
    ({ state, evaluation } = viewCase(env.deps, caseId));
    docs = pack.documents;
    source = pack.summary.source;
  });
  afterAll(() => env.close());

  it("has every paper whose claim is still open, and the legal aid summary", () => {
    expect(docs.map((d) => d.kind)).toEqual([
      "hit_and_run_form_i",
      "hit_and_run_form_iv_note",
      "pmsby_checklist",
      "cpa_claim_letter",
      "legal_aid_summary",
    ]);
  });

  it("logs each paper as an event", () => {
    expect(state.documents.map((d) => d.kind)).toEqual(docs.map((d) => d.kind));
  });

  it("fills Form I only from what was said, leaving the rest blank", () => {
    const form = byKind(docs, "hit_and_run_form_i");
    const fields = form.blocks.find((b) => b.kind === "fields");
    if (fields?.kind !== "fields") throw new Error("no fields");
    expect(fields.items).toHaveLength(15);
    const value = (n: number) => fields.items[n - 1]?.value ?? null;
    expect(value(1)).toBe("Ramesh Kumar");
    expect(value(2)).toBeNull();
    expect(value(3)).toBe("34");
    expect(value(5)).toBeNull();
    expect(value(7)).toContain("Hosur Road, Bengaluru");
    expect(value(7)).toContain("9:40 pm");
    expect(value(10)).toBe("Madiwala police station (FIR No. 0412/2026)");
    expect(value(15)).toContain("KA 05");
    expect(value(15)).toContain("SHA-256");
  });

  it("prints no rupee amount that is not in the rules or their computed total", () => {
    const allowed = ruleAmounts();
    allowed.add(formatInr(evaluation.totalMaxAmount));
    for (const doc of docs) {
      for (const amount of text(doc).match(/₹\d+(?:,\d+)*/g) ?? []) {
        expect(allowed, `${doc.kind}: ${amount}`).toContain(amount);
      }
    }
  });

  it("copies the entitlements table straight from the rules output", () => {
    const summary = byKind(docs, "legal_aid_summary");
    const table = summary.blocks.find((b) => b.kind === "table" && b.head.includes("Claim"));
    if (table?.kind !== "table") throw new Error("no table");
    expect(table.rows).toHaveLength(evaluation.entitlements.length);
    for (const e of evaluation.entitlements) {
      expect(table.rows.some((r) => r[2] === e.amountText.en)).toBe(true);
    }
  });

  it("uses the cached narrative, which passes the number lock", () => {
    expect(source).toBe("llm");
    expect(text(byKind(docs, "legal_aid_summary"))).toContain(
      RAMESH_SUMMARY.output.printable.slice(0, 40),
    );
  });

  it("makes a short WhatsApp text with the legal aid number and no blanks", () => {
    for (const lang of ["hi", "en"] as const) {
      const share = shareText(state, evaluation, lang);
      expect(share).toContain("15100");
      expect(share).toContain("Ramesh Kumar");
      expect(share).not.toMatch(/undefined|null/);
    }
  });
});

describe("claim pack when a claim is ruled out", () => {
  it("leaves out Form I once the vehicle is known", () => {
    const state = reduceCase("c1", [
      created(),
      patched([
        patch("accidentTime", ist("2026-11-28", "21:40")),
        patch("offendingVehicleIdentified", "yes"),
        patch("offendingVehicleNumber", "KA05AB1234"),
        patch("injurySeverity", "grievous"),
      ]),
    ]);
    const evaluation = evaluate(state, new Date(ist("2026-11-28", "23:00")));
    const docs = buildClaimPack(state, evaluation, {
      spoken: "x",
      printable: "x",
      language: "en",
      source: "template",
    });
    expect(docs.map((d) => d.kind)).not.toContain("hit_and_run_form_i");
    expect(docs.at(-1)?.kind).toBe("legal_aid_summary");
  });
});
