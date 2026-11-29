import type { EntitlementResult, EntitlementStatus } from "@/rules/types";

export const STATUS_EN: Record<EntitlementStatus, string> = {
  pakka: "Confirmed",
  ho_sakta_hai: "Possible",
  lagu_nahi: "Not applicable",
};

/** "Status: Possible. <reason> To confirm: <what would>." */
export function statusLine(result: EntitlementResult): string {
  const confirm = result.whatWouldConfirm ? ` To confirm: ${result.whatWouldConfirm.en}` : "";
  return `Status: ${STATUS_EN[result.status]}. ${result.reason.en}${confirm}`;
}
