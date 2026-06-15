/**
 * Transfermarkt market-value primitives: the big bright-blue headline value box
 * and the inline value cell with an optional up/down trend arrow. The signature
 * Transfermarkt blue and the link-blue value styling come from the --tm-* tokens.
 */
import { cn } from "@/lib/utils";

export type MarketValueTrend = "up" | "down" | "none";

function TrendArrow({ trend }: { readonly trend: MarketValueTrend }) {
  if (trend === "none") return null;
  return (
    <span
      aria-hidden
      className={cn(
        "text-[0.85em] leading-none",
        trend === "up" ? "tm-value-up" : "tm-value-down",
      )}
    >
      {trend === "up" ? "▲" : "▼"}
    </span>
  );
}

/**
 * Inline market-value cell — bold, link-blue, right-aligned, with an optional
 * up/down trend arrow in Transfermarkt green/red.
 */
export function MarketValueCell({
  value,
  trend = "none",
  className,
}: {
  readonly value: string;
  readonly trend?: MarketValueTrend;
  readonly className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-end gap-1 whitespace-nowrap font-bold tabular-nums tm-link",
        className,
      )}
    >
      <TrendArrow trend={trend} />
      {value}
    </span>
  );
}

/**
 * The big bright-blue market-value box Transfermarkt uses for headline totals
 * (e.g. total squad value). White text on accent-blue, boxy, no radius.
 */
export function MarketValueBox({
  label,
  value,
  caption,
  className,
}: {
  readonly label?: string;
  readonly value: string;
  readonly caption?: string;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex min-w-[140px] flex-col gap-0.5 bg-[var(--tm-blue)] px-4 py-3 text-white shadow-[var(--tm-shadow-sm)]",
        className,
      )}
    >
      {label ? (
        <span className="font-semibold text-[10px] uppercase tracking-wide text-white/85">
          {label}
        </span>
      ) : null}
      <span className="font-bold text-2xl leading-none tabular-nums">{value}</span>
      {caption ? <span className="text-[11px] text-white/85">{caption}</span> : null}
    </div>
  );
}
