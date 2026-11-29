"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

const BARS = 24;

/** Live level bars from the microphone. Drawn outside React so it stays smooth. */
export function Waveform({ analyser }: { analyser: RefObject<AnalyserNode | null> }) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    let frame = 0;
    const data = new Uint8Array(128);
    const draw = () => {
      const node = analyser.current;
      if (node) {
        node.getByteFrequencyData(data);
        for (let i = 0; i < BARS; i++) {
          // Voices live in the lower bins; spread those across the bars.
          const v = (data[Math.floor((i / BARS) * 48) + 2] ?? 0) / 255;
          const el = bars.current[i];
          if (el) el.style.transform = `scaleY(${Math.max(0.12, v).toFixed(3)})`;
        }
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [analyser]);

  return (
    <div aria-hidden="true" className="flex h-12 items-center justify-center gap-1">
      {Array.from({ length: BARS }, (_, i) => (
        <span
          key={i}
          ref={(el) => {
            bars.current[i] = el;
          }}
          className="bg-primary h-full w-1.5 origin-center scale-y-[0.12] rounded-full transition-transform duration-75"
        />
      ))}
    </div>
  );
}

export function Elapsed({ since }: { since: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const show = () => {
      const s = Math.floor((Date.now() - since) / 1000);
      if (ref.current)
        ref.current.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    };
    show();
    const id = window.setInterval(show, 250);
    return () => window.clearInterval(id);
  }, [since]);
  return (
    <span ref={ref} className="text-ink-soft font-mono text-lg tabular-nums" aria-hidden="true" />
  );
}
