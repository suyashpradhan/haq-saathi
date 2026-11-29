export function Wordmark({ size = "lg" }: { size?: "lg" | "sm" }) {
  return (
    <span
      className={`text-primary font-bold tracking-tight whitespace-nowrap ${size === "lg" ? "text-2xl" : "text-lg"}`}
    >
      Haq Saathi{" "}
      <span lang="hi" className="font-semibold">
        हक़ साथी
      </span>
    </span>
  );
}
