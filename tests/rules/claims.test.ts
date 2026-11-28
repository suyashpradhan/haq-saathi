import { describe, expect, it } from "vitest";
import { evaluate } from "@/rules/evaluate";
import {
  CPA_OWNER_DRIVER,
  HIT_AND_RUN,
  INTERIM_164A,
  NO_FAULT_164,
  PMSBY,
} from "@/rules/entitlements";
import { caseWith, ist, patch } from "../support/builders";
import { result } from "./support";

const NOW = new Date(ist("2026-11-29", "03:00"));
const evalCase = (...specs: Parameters<typeof caseWith>[0]) => evaluate(caseWith(specs), NOW);

describe("hit-and-run compensation", () => {
  it("is Pakka for an unidentified vehicle and grievous hurt", () => {
    const r = result(
      evalCase(patch("offendingVehicleIdentified", "no"), patch("injurySeverity", "grievous")),
      "hit_and_run",
    );
    expect(r.status).toBe("pakka");
    expect(r.amountMax).toBe(HIT_AND_RUN.amounts.grievous);
  });

  it("pays the death amount on death", () => {
    const r = result(
      evalCase(patch("offendingVehicleIdentified", "no"), patch("injurySeverity", "death")),
      "hit_and_run",
    );
    expect(r.amountMax).toBe(HIT_AND_RUN.amounts.death);
  });

  it("counts life-threatening injury as grievous", () => {
    const r = result(
      evalCase(
        patch("offendingVehicleIdentified", "no"),
        patch("injurySeverity", "life_threatening"),
      ),
      "hit_and_run",
    );
    expect(r).toMatchObject({ status: "pakka", amountMax: HIT_AND_RUN.amounts.grievous });
  });

  it("waits on tracing when the plate is partial, without asking again", () => {
    const evaluation = evalCase(
      patch("offendingVehicleIdentified", "partial"),
      patch("injurySeverity", "grievous"),
    );
    const r = result(evaluation, "hit_and_run");
    expect(r.status).toBe("ho_sakta_hai");
    expect(r.whatWouldConfirm?.en).toMatch(/not traced/);
    expect(evaluation.missingFacts.map((m) => m.key)).not.toContain("offendingVehicleIdentified");
  });

  it("does not apply once the vehicle is identified, or for a minor injury", () => {
    expect(result(evalCase(patch("offendingVehicleIdentified", "yes")), "hit_and_run").status).toBe(
      "lagu_nahi",
    );
    const minor = result(
      evalCase(patch("offendingVehicleIdentified", "no"), patch("injurySeverity", "minor")),
      "hit_and_run",
    );
    expect(minor.status).toBe("lagu_nahi");
    expect(minor.reason.en).toMatch(/grievous injury or death/);
  });

  it("shows both amounts while severity is unknown", () => {
    const r = result(evalCase(patch("offendingVehicleIdentified", "no")), "hit_and_run");
    expect(r.status).toBe("ho_sakta_hai");
    expect(r.amountText.en).toBe("₹50,000 for grievous injury, ₹2,00,000 for death");
  });
});

describe("tribunal claims (no-fault and full)", () => {
  it("are Pakka once the vehicle is identified", () => {
    const evaluation = evalCase(
      patch("offendingVehicleIdentified", "yes"),
      patch("injurySeverity", "grievous"),
    );
    expect(result(evaluation, "no_fault_164")).toMatchObject({
      status: "pakka",
      amountMax: NO_FAULT_164.amounts.grievous,
      verifyWithLegalAid: true,
    });
    expect(result(evaluation, "mact_166")).toMatchObject({ status: "pakka", amountMax: null });
  });

  it("never computes a tribunal amount", () => {
    const r = result(evalCase(patch("offendingVehicleIdentified", "yes")), "mact_166");
    expect(r.amountText.en).toBe("The tribunal decides the amount");
  });

  it("are Ho sakta hai while a partial plate may still be traced", () => {
    const evaluation = evalCase(
      patch("offendingVehicleIdentified", "partial"),
      patch("injurySeverity", "grievous"),
    );
    expect(result(evaluation, "no_fault_164").status).toBe("ho_sakta_hai");
    expect(result(evaluation, "mact_166").whatWouldConfirm?.en).toMatch(
      /traced from the partial number/,
    );
  });

  it("do not apply when the vehicle is not identified", () => {
    const evaluation = evalCase(patch("offendingVehicleIdentified", "no"));
    expect(result(evaluation, "no_fault_164").status).toBe("lagu_nahi");
    expect(result(evaluation, "mact_166").status).toBe("lagu_nahi");
  });
});

const ownerDriver = [
  patch("victimRole", "driver"),
  patch("victimVehicleType", "two_wheeler"),
  patch("victimIsRegisteredOwner", true),
  patch("victimVehicleInsured", true),
  patch("victimHasValidLicence", true),
];

describe("owner-driver accident cover", () => {
  it("is Pakka on permanent disability for an insured, licensed owner-driver", () => {
    const r = result(
      evalCase(...ownerDriver, patch("permanentDisabilityKnown", "yes")),
      "cpa_owner_driver",
    );
    expect(r).toMatchObject({ status: "pakka", amountMax: CPA_OWNER_DRIVER.maxCover });
  });

  it("is Pakka on death", () => {
    expect(
      result(evalCase(...ownerDriver, patch("injurySeverity", "death")), "cpa_owner_driver").status,
    ).toBe("pakka");
  });

  it("waits for the doctors while disability is not known yet", () => {
    const r = result(
      evalCase(...ownerDriver, patch("permanentDisabilityKnown", "unknown_yet")),
      "cpa_owner_driver",
    );
    expect(r.status).toBe("ho_sakta_hai");
    expect(r.whatWouldConfirm?.en).toMatch(/permanent disability/);
  });

  it("does not apply now for an ordinary injury without permanent disability", () => {
    const r = result(
      evalCase(...ownerDriver, patch("permanentDisabilityKnown", "no")),
      "cpa_owner_driver",
    );
    expect(r.status).toBe("lagu_nahi");
    expect(r.reason.en).toMatch(/does not apply now/);
    expect(
      result(evalCase(...ownerDriver, patch("injurySeverity", "minor")), "cpa_owner_driver").status,
    ).toBe("lagu_nahi");
  });

  it.each([
    ["a pillion rider", patch("victimRole", "pillion")],
    ["no licence", patch("victimHasValidLicence", false)],
    ["an uninsured vehicle", patch("victimVehicleInsured", false)],
    ["a vehicle in someone else's name", patch("victimIsRegisteredOwner", false)],
    ["a bicycle", patch("victimVehicleType", "bicycle")],
  ])("does not apply for %s", (_label, override) => {
    const specs = [
      ...ownerDriver.filter((p) => p.key !== override.key),
      override,
      patch("injurySeverity", "death"),
    ];
    expect(result(evalCase(...specs), "cpa_owner_driver").status).toBe("lagu_nahi");
  });
});

describe("PMSBY bank insurance", () => {
  const enrolled = [
    patch("victimAge", 34),
    patch("victimHasBankAccount", true),
    patch("pmsbyDebitSeen", true),
  ];

  it("is Pakka on death for an enrolled member", () => {
    const r = result(evalCase(...enrolled, patch("injurySeverity", "death")), "pmsby");
    expect(r).toMatchObject({ status: "pakka", amountMax: PMSBY.amounts.deathOrTotalDisability });
  });

  it("tells the family where to look for the premium debit", () => {
    const r = result(
      evalCase(
        patch("victimAge", 34),
        patch("victimHasBankAccount", true),
        patch("permanentDisabilityKnown", "yes"),
      ),
      "pmsby",
    );
    expect(r.status).toBe("ho_sakta_hai");
    expect(r.whatWouldConfirm?.en).toMatch(/₹20 PMSBY debit in the passbook/);
  });

  it.each([
    [17, "lagu_nahi"],
    [18, "pakka"],
    [70, "pakka"],
    [71, "lagu_nahi"],
  ] as const)("at age %i is %s", (age, status) => {
    const specs = [
      patch("victimAge", age),
      patch("victimHasBankAccount", true),
      patch("pmsbyDebitSeen", true),
      patch("injurySeverity", "death"),
    ];
    expect(result(evalCase(...specs), "pmsby").status).toBe(status);
  });

  it("does not apply without a bank account or with no debit found", () => {
    expect(result(evalCase(patch("victimHasBankAccount", false)), "pmsby").status).toBe(
      "lagu_nahi",
    );
    expect(result(evalCase(patch("pmsbyDebitSeen", false)), "pmsby").status).toBe("lagu_nahi");
  });
});

describe("interim relief", () => {
  it("is always Ho sakta hai, with a verify note", () => {
    const r = result(
      evalCase(patch("offendingVehicleIdentified", "yes"), patch("injurySeverity", "death")),
      "interim_164a",
    );
    expect(r).toMatchObject({
      status: "ho_sakta_hai",
      amountMax: INTERIM_164A.amounts.death,
      verifyWithLegalAid: true,
    });
    expect(r.whatWouldConfirm?.en).toMatch(/Gazette/);
  });

  it("does not apply to a confirmed minor injury", () => {
    expect(result(evalCase(patch("injurySeverity", "minor")), "interim_164a").status).toBe(
      "lagu_nahi",
    );
  });
});

describe("every result", () => {
  it("carries a source, a verified date, an office and bilingual text", () => {
    for (const r of evalCase(patch("offendingVehicleIdentified", "partial")).entitlements) {
      expect(r.source.title.length).toBeGreaterThan(0);
      expect(r.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r.office.hi.length).toBeGreaterThan(0);
      expect(r.reason.hi.length).toBeGreaterThan(0);
      expect(r.reason.en.length).toBeGreaterThan(0);
      if (r.status === "ho_sakta_hai") expect(r.whatWouldConfirm).not.toBeNull();
      if (r.status !== "ho_sakta_hai") expect(r.whatWouldConfirm).toBeNull();
    }
  });
});
