import type { UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { HELPLINES } from "@/rules/entitlements";

export function SiteFooter({ lang }: { lang: UiLanguage }) {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-2 text-base">
          <p className="text-lg font-bold">Haq Saathi · हक़ साथी</p>
          <p>{landing.independent[lang]}</p>
          <p>{landing.trust.disclaimer[lang]}</p>
          <p>
            {landing.footer.built[lang]} ·{" "}
            <a
              href="https://github.com/suyashpradhan/haq-saathi"
              className="font-semibold underline underline-offset-4"
            >
              {landing.footer.code[lang]}
            </a>
          </p>
        </div>
        <ul className="space-y-2 text-base">
          {HELPLINES.map((h) => (
            <li key={h.id}>
              <a href={`tel:${h.number}`} className="font-semibold underline-offset-4 hover:underline">
                {h.label[lang]}: <span className="tabular-nums">{h.number}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
