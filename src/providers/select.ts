import type { ProviderConfig } from "./config";
import { AnthropicLLM, FixtureLLM, OpenAILLM, SarvamLLM, type LLM } from "./llm";
import { BrowserSTT, SarvamSTT, type SpeechToText } from "./stt";
import { BrowserTTS, RecordedTTS, SarvamTTS, type TextToSpeech } from "./tts";

export type Providers = { llm: LLM; stt: SpeechToText; tts: TextToSpeech };

/**
 * Real providers when their keys are set. With no model key, the keyless
 * stand-in makes extraction use plain word rules and replies use templates.
 */
export function selectProviders(config: ProviderConfig): Providers {
  const tts: TextToSpeech = new RecordedTTS(
    config.sarvam ? new SarvamTTS(config.sarvam.apiKey) : new BrowserTTS(),
  );
  let llm: LLM;
  if (config.llm === "anthropic" && config.anthropic) {
    llm = new AnthropicLLM(config.anthropic.apiKey, config.anthropic.model);
  } else if (config.llm === "openai" && config.openai) {
    llm = new OpenAILLM(config.openai.apiKey, config.openai.model);
  } else if (config.llm === "sarvam" && config.sarvam) {
    llm = new SarvamLLM(config.sarvam.apiKey, config.sarvam.model);
  } else {
    llm = new FixtureLLM();
  }
  const stt: SpeechToText = config.sarvam ? new SarvamSTT(config.sarvam.apiKey) : new BrowserSTT();
  return { llm, stt, tts };
}
