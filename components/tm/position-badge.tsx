import { cn } from "@/lib/utils";

/**
 * Transfermarkt position / status label: a boxy, uppercase chip.
 * Defaults to the Transfermarkt position blue (#4384A8) with white text.
 */
export function PositionBadge({
  label,
  tone = "position",
  className,
}: {
  readonly label: string;
  readonly tone?: "position" | "navy" | "blue" | "muted";
  readonly className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap px-1.5 py-0.5 font-bold text-[10px] uppercase leading-none tracking-wide text-white",
        tone === "position" && "bg-[var(--tm-position)]",
        tone === "navy" && "bg-[var(--tm-navy)]",
        tone === "blue" && "bg-[var(--tm-blue)]",
        tone === "muted" && "bg-[var(--tm-text-muted)]",
        className,
      )}
    >
      {label}
    </span>
  );
}
