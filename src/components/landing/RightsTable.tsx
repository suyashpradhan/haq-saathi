import type { UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { formatDate } from "@/i18n/format";
import { ENTITLEMENTS } from "@/rules/entitlements";
import { ENTITLEMENT_OVERVIEW } from "@/rules/overview";
import { Section } from "./Section";

/** The seven entitlements as a reference table, straight from the rules engine's data. */
export function RightsTable({ lang }: { lang: UiLanguage }) {
  const r = landing.rights;
  const checked = ENTITLEMENTS.pm_rahat.lastVerified;
  return (
    <Section id="rights" title={r.heading[lang]} intro={r.intro[lang]} tone="canvas">
      <div className="bg-surface border-line overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[56rem] border-collapse text-left text-base">
          <thead className="bg-primary-soft">
            <tr>
              {(["name", "amount", "when", "watch", "office"] as const).map((c) => (
                <th key={c} scope="col" className="text-primary-strong px-4 py-3 font-bold">
                  {r.cols[c][lang]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ENTITLEMENT_OVERVIEW.map((e) => (
              <tr key={e.id} className="border-line border-t align-top">
                <th scope="row" className="w-[17%] px-4 py-4 font-normal">
                  <span className="block text-lg font-bold">{e.plainName[lang]}</span>
                  <span className="text-ink-soft mt-0.5 block text-sm">{e.legalName}</span>
                  {e.verify ? (
                    <span className="bg-maybe-soft text-maybe mt-2 inline-block rounded px-2 py-0.5 text-sm font-semibold">
                      {r.verify[lang]}
                    </span>
                  ) : null}
                </th>
                <td className="text-primary w-[20%] px-4 py-4 text-lg font-bold">{e.amount[lang]}</td>
                <td className="px-4 py-4 leading-snug">{e.appliesWhen[lang]}</td>
                <td className="px-4 py-4 leading-snug">{e.watchOut[lang]}</td>
                <td className="w-[17%] px-4 py-4 leading-snug">{e.office[lang]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-ink-soft mt-3 text-base">
        {r.checked[lang]}: {formatDate(checked, lang)}
      </p>
    </Section>
  );
}
