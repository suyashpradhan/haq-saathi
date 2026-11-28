import { MicButton } from "@/components/MicButton";
import { DEFAULT_UI_LANGUAGE, messages } from "@/i18n";

export default function HomePage() {
  const m = messages[DEFAULT_UI_LANGUAGE];

  return (
    <main className="flex flex-1 flex-col px-6 pt-10 pb-12">
      <header className="text-center">
        <p className="text-primary text-2xl font-bold tracking-tight">
          {m.appName} <span className="font-semibold">{m.appNameNative}</span>
        </p>
        <h1 className="text-ink-soft mt-2 text-lg font-normal">{m.tagline}</h1>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center py-12">
        <MicButton label={m.micLabel} hint={m.micHint} disabled disabledReason={m.micComingSoon} />
      </section>

      <footer className="text-center">
        <p className="text-ink-soft text-base">{m.reassurance}</p>
      </footer>
    </main>
  );
}
