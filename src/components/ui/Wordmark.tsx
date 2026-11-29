/** The name in both scripts; "sm" keeps only the Devanagari below 420px, where the header is tight. */
export function Wordmark({
  size = "lg",
  onDark = false,
}: {
  size?: "lg" | "sm";
  onDark?: boolean;
}) {
  return (
    <span
      className={`font-bold tracking-tight whitespace-nowrap ${onDark ? "text-white" : "text-primary"} ${size === "lg" ? "text-lg" : "text-base"}`}
    >
      <span className={size === "sm" ? "max-[420px]:sr-only" : undefined}>Haq Saathi </span>
      <span lang="hi" className="font-semibold">
        हक़ साथी
      </span>
    </span>
  );
}
