const STEP_MS = 40;
const MIN_MS = 700;
const MAX_MS = 2_400;

/**
 * Shows a transcript appearing word by word, the way live speech recognition
 * fills in. Uses timers rather than animation frames so it still finishes in a
 * background tab, and skips straight to the end for reduced motion.
 */
export function typeIn(
  text: string,
  show: (partial: string) => void,
  alive: () => boolean,
): Promise<void> {
  const words = text.split(/(\s+)/);
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduce || words.length < 3) {
    show(text);
    return Promise.resolve();
  }
  const total = Math.min(MAX_MS, Math.max(MIN_MS, text.length * 20));
  const started = Date.now();
  return new Promise((resolve) => {
    const tick = () => {
      if (!alive()) return resolve();
      const share = Math.min(1, (Date.now() - started) / total);
      show(words.slice(0, Math.ceil(words.length * share)).join(""));
      if (share >= 1) return resolve();
      setTimeout(tick, STEP_MS);
    };
    tick();
  });
}
