import type { FactPatch } from "@/domain/events";
import { parseFactValue } from "@/domain/facts";
import type { LLM, LlmError } from "@/providers/llm";
import { buildWitnessUser, WITNESS_SYSTEM } from "./prompts";
import { isGrounded, WitnessOutput } from "./schema";

/** A bystander's account is good evidence, but it is still heard, not confirmed. */
export const WITNESS_FACT_CONFIDENCE = 0.8;

export type WitnessExtraction =
  { ok: true; output: WitnessOutput; patches: FactPatch[] } | { ok: false; error: LlmError };

/**
 * Case facts from a witness's vehicle details. Only fields the witness
 * actually said, with a quote found in the transcript, become facts.
 */
export function witnessPatches(output: WitnessOutput, transcript: string): FactPatch[] {
  const quoteFor = (field: string): string | null => {
    const q = output.quotes[field];
    return q && isGrounded(q, transcript) ? q : null;
  };
  const patches: FactPatch[] = [];

  const plate = output.vehicle.numberPartial;
  const plateQuote = quoteFor("numberPartial");
  const plateValue = plate ? parseFactValue("offendingVehicleNumber", plate) : null;
  if (plateValue && plateQuote) {
    patches.push({
      key: "offendingVehicleNumber",
      value: plateValue,
      confidence: WITNESS_FACT_CONFIDENCE,
      quote: plateQuote,
    });
    patches.push({
      key: "offendingVehicleIdentified",
      value: plateValue.includes("*") ? "partial" : "yes",
      confidence: WITNESS_FACT_CONFIDENCE,
      quote: plateQuote,
    });
  }

  const description = [output.vehicle.colour, output.vehicle.type].filter(Boolean).join(" ");
  const descriptionQuote = quoteFor("type") ?? quoteFor("colour");
  if (description && descriptionQuote) {
    patches.push({
      key: "offendingVehicleDescription",
      value: description,
      confidence: WITNESS_FACT_CONFIDENCE,
      quote: descriptionQuote,
    });
  }
  return patches;
}

export async function extractWitness(
  llm: LLM,
  input: { transcript: string; fixtureKey?: string },
): Promise<WitnessExtraction> {
  const result = await llm.json(
    {
      task: "witness",
      system: WITNESS_SYSTEM,
      user: buildWitnessUser(input.transcript),
      maxTokens: 2_000,
      ...(input.fixtureKey ? { fixtureKey: input.fixtureKey } : {}),
    },
    WitnessOutput,
  );
  if (!result.ok) return { ok: false, error: result.error };
  return {
    ok: true,
    output: result.value,
    patches: witnessPatches(result.value, input.transcript),
  };
}
