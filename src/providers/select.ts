import type { ProviderConfig } from "./config";
import { AnthropicLLM, FixtureLLM, OpenAILLM, SarvamLLM, type LLM } from "./llm";
import {
  BrowserSTT,
  FixtureSTT,
  SarvamSTT,
  type FixtureTranscript,
  type SpeechToText,
} from "./stt";
import { BrowserTTS, RecordedTTS, SarvamTTS, type TextToSpeech } from "./tts";

export type Providers = { llm: LLM; stt: SpeechToText; tts: TextToSpeech };

export type DemoFixtures = {
  answers: ReadonlyMap<string, unknown>;
  transcripts: ReadonlyMap<string, FixtureTranscript>;
};

/**
 * Real or fixture providers for one request. A demo case always replays its
 * bundled transcripts and cached model answers, so it never depends on keys;
 * its replies are still spoken by Sarvam when that key is set.
 */
export function selectProviders(
  config: ProviderConfig,
  opts: { demo: boolean; fixtures: DemoFixtures },
): Providers {
  const tts: TextToSpeech = new RecordedTTS(
    config.sarvam ? new SarvamTTS(config.sarvam.apiKey) : new BrowserTTS(),
  );
  if (opts.demo) {
    return {
      llm: new FixtureLLM(opts.fixtures.answers),
      stt: new FixtureSTT(opts.fixtures.transcripts),
      tts,
    };
  }

  let llm: LLM;
  if (config.llm === "anthropic" && config.anthropic) {
    llm = new AnthropicLLM(config.anthropic.apiKey, config.anthropic.model);
  } else if (config.llm === "openai" && config.openai) {
    llm = new OpenAILLM(config.openai.apiKey, config.openai.model);
  } else if (config.llm === "sarvam" && config.sarvam) {
    llm = new SarvamLLM(config.sarvam.apiKey, config.sarvam.model);
  } else {
    llm = new FixtureLLM(opts.fixtures.answers);
  }
  const stt: SpeechToText = config.sarvam ? new SarvamSTT(config.sarvam.apiKey) : new BrowserSTT();
  return { llm, stt, tts };
}
