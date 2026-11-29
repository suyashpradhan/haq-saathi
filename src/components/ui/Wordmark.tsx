/** The name in both scripts; "sm" keeps only the Devanagari below 420px, where the header is tight. */
export function Wordmark({ size = "lg" }: { size?: "lg" | "sm" }) {
  return (
    <span
      className={`text-primary font-bold tracking-tight whitespace-nowrap ${size === "lg" ? "text-2xl" : "text-lg"}`}
    >
      <span className={size === "sm" ? "max-[420px]:sr-only" : undefined}>Haq Saathi </span>
      <span lang="hi" className="font-semibold">
        हक़ साथी
      </span>
    </span>
  );
}
