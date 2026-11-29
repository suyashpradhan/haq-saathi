import type { z } from "zod";
import type { Language } from "@/domain/language";
import type { AudioInput } from "@/providers/stt";
import { field, parseOrBadRequest, readAudio, readJson } from "./http";
import { WitnessFields } from "./schemas";

export type EvidenceRequest = {
  caseId: string;
  durationSec: number;
  text?: string;
  language?: Language;
  audio?: AudioInput;
};

/** Witness and diary both take JSON (typed or demo) or multipart with an "audio" file. */
export async function readEvidence(request: Request): Promise<EvidenceRequest> {
  let fields: z.infer<typeof WitnessFields>;
  let audio: AudioInput | undefined;
  if ((request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const form = await request.formData();
    fields = parseOrBadRequest(WitnessFields, {
      caseId: field(form, "caseId"),
      text: field(form, "text"),
      language: field(form, "language"),
      durationSec: field(form, "durationSec"),
    });
    audio = await readAudio(form.get("audio"));
  } else {
    fields = await readJson(request, WitnessFields);
  }
  return {
    caseId: fields.caseId,
    durationSec: fields.durationSec,
    ...(fields.text ? { text: fields.text } : {}),
    ...(fields.language ? { language: fields.language } : {}),
    ...(audio ? { audio } : {}),
  };
}
