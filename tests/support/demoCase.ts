import { demoStoryStart, RAMESH_DIARY, RAMESH_TURNS, RAMESH_WITNESS } from "@/demo";
import type { CaseState } from "@/domain/caseState";
import { createCase, runDiary, runTurn, runWitness, viewCase } from "@/pipeline";
import type { Evaluation } from "@/rules/types";
import { keylessDeps } from "../pipeline/support";

/** The Ramesh demo after Sunita's six turns and the tea-stall witness, keyless. */
export async function rameshAfterWitness(): Promise<{ state: CaseState; evaluation: Evaluation }> {
  const env = keylessDeps();
  const { caseId } = await createCase(env.deps, { demo: { storyStart: demoStoryStart() } });
  for (const turn of RAMESH_TURNS) {
    env.at(turn.atMinute);
    await runTurn(env.deps, { caseId, inputMode: "demo" });
  }
  const g = RAMESH_WITNESS[0];
  env.at(g.atMinute);
  await runWitness(env.deps, {
    caseId,
    audio: { bytes: new TextEncoder().encode("witness"), mimeType: "audio/webm" },
    durationSec: g.durationSec,
  });
  const view = viewCase(env.deps, caseId);
  env.close();
  return { state: view.state, evaluation: view.evaluation };
}

/** The whole demo: six turns, the witness (as the demo plays it, with no recording), two diary notes. */
export async function rameshFullStory() {
  const env = keylessDeps();
  const { caseId } = await createCase(env.deps, { demo: { storyStart: demoStoryStart() } });
  for (const turn of RAMESH_TURNS) {
    env.at(turn.atMinute);
    await runTurn(env.deps, { caseId, inputMode: "demo" });
  }
  env.at(RAMESH_WITNESS[0].atMinute);
  await runWitness(env.deps, { caseId, durationSec: RAMESH_WITNESS[0].durationSec });
  for (const d of RAMESH_DIARY) {
    env.at(d.atMinute);
    await runDiary(env.deps, { caseId });
  }
  return { env, caseId };
}
