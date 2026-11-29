import type { Messages } from "@/i18n";
import type { EntitlementStatus } from "@/rules/types";
import { CheckIcon, MaybeIcon, MinusIcon } from "./icons";

const LOOK: Record<
  EntitlementStatus,
  { cls: string; key: keyof Messages; Icon: typeof CheckIcon }
> = {
  pakka: { cls: "bg-pakka-soft text-pakka", key: "statusPakka", Icon: CheckIcon },
  ho_sakta_hai: { cls: "bg-maybe-soft text-maybe", key: "statusMaybe", Icon: MaybeIcon },
  lagu_nahi: { cls: "bg-nahi-soft text-nahi", key: "statusNahi", Icon: MinusIcon },
};

/** Three statuses only, always an icon and a word, never colour alone. */
export function StatusBadge({ status, m }: { status: EntitlementStatus; m: Messages }) {
  const { cls, key, Icon } = LOOK[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base font-semibold ${cls}`}
    >
      <Icon className="size-5" />
      {m[key]}
    </span>
  );
}
