import { describe, expect, it } from "vitest";
import { MASKS, redactSensitive } from "@/extraction/redact";

describe("redactSensitive", () => {
  it("masks an Aadhaar number read out in groups of four", () => {
    const r = redactSensitive("Aadhaar hai 2345 6789 0123, likh lijiye");
    expect(r.text).toBe(`Aadhaar hai ${MASKS.aadhaar}, likh lijiye`);
    expect(r.redactions).toEqual([{ kind: "aadhaar", count: 1 }]);
  });

  it("masks a card number only when it passes the Luhn check", () => {
    expect(redactSensitive("card 4111 1111 1111 1111").text).toBe(`card ${MASKS.card}`);
    expect(redactSensitive("ref 4111 1111 1111 1112").text).not.toContain(MASKS.card);
  });

  it("masks bank account numbers", () => {
    expect(redactSensitive("SBI khata 30123456789").text).toBe(`SBI khata ${MASKS.account}`);
  });

  it("keeps a witness's mobile number, unless it is said to be an account", () => {
    expect(redactSensitive("bhaiya ka number 9845012345").text).toContain("9845012345");
    expect(redactSensitive("account number 9845012345").text).toBe(
      `account number ${MASKS.account}`,
    );
  });

  it("leaves times, ages, plates and FIR numbers alone", () => {
    const text = "Raat 9:40, 34 saal, KA05AB1234, FIR 0412/2026, ₹20 wala";
    expect(redactSensitive(text)).toEqual({ text, redactions: [] });
  });
});
