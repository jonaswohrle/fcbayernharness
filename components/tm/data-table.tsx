import { cn } from "@/lib/utils";
import { PositionBadge } from "./position-badge";
import { MarketValueCell, type MarketValueTrend } from "./market-value";

export type TableCell = string | number | boolean | null;
export type ColumnAlign = "left" | "right";

function isNumericLike(value: TableCell): boolean {
  if (typeof value === "number") return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed === "" || trimmed === "—") return false;
  // Market values, percentages, plain numbers.
  return /^[€$]?\s?[-+]?[\d.,]+\s?[%mkbn]?$/i.test(trimmed);
}

function isMarketValue(value: TableCell): boolean {
  return typeof value === "string" && /[€$]/.test(value);
}

/**
 * The signature Transfermarkt data table: navy (or light) bold uppercase
 * header, compact white rows, 1px cell borders, numeric/market-value columns
 * right-aligned, market values in bold link-blue. Horizontal scroll is
 * contained within the box so the page never widens.
 */
export function TMTable({
  columns,
  rows,
  title,
  headerTone = "navy",
  align,
  className,
}: {
  readonly columns: readonly string[];
  readonly rows: readonly (readonly TableCell[])[];
  readonly title?: string;
  readonly headerTone?: "navy" | "light";
  readonly align?: readonly ColumnAlign[];
  readonly className?: string;
}) {
  const resolvedAlign: ColumnAlign[] = columns.map((_, colIndex) => {
    if (align?.[colIndex]) return align[colIndex];
    // First column is almost always the label/name — keep it left.
    if (colIndex === 0) return "left";
    const sample = rows.slice(0, 8).map((row) => row[colIndex]);
    const numeric = sample.filter((cell) => cell != null && cell !== "" && isNumericLike(cell));
    const nonEmpty = sample.filter((cell) => cell != null && cell !== "");
    return nonEmpty.length > 0 && numeric.length >= Math.ceil(nonEmpty.length / 2)
      ? "right"
      : "left";
  });

  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden border border-[var(--tm-border)] bg-[var(--tm-box-bg)]",
        className,
      )}
    >
      {title ? (
        <div className="bg-[var(--tm-navy)] px-3 py-2 font-bold text-[13px] uppercase tracking-wide text-white">
          {title}
        </div>
      ) : null}
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr
              className={cn(
                headerTone === "navy"
                  ? "bg-[var(--tm-navy)] text-white"
                  : "bg-[var(--tm-table-header-bg)] text-[var(--tm-navy)]",
              )}
            >
              {columns.map((col, colIndex) => (
                <th
                  key={col}
                  className={cn(
                    "whitespace-nowrap border-b border-[var(--tm-border)] px-1.5 py-2 font-bold text-[11px] uppercase tracking-wide",
                    resolvedAlign[colIndex] === "right" ? "text-right" : "text-left",
                  )}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={i}
                className="border-b border-[var(--tm-cell-border)] last:border-0 hover:bg-[var(--tm-row-hover)]"
              >
                {row.map((cell, j) => {
                  const text = cell == null ? "—" : String(cell);
                  const alignRight = resolvedAlign[j] === "right";
                  const market = isMarketValue(cell);
                  return (
                    <td
                      key={j}
                      title={text}
                      className={cn(
                        "max-w-[260px] truncate whitespace-nowrap border-[var(--tm-cell-border)] px-1.5 py-2",
                        alignRight ? "text-right tabular-nums" : "text-left",
                        market && "font-bold tm-link",
                      )}
                    >
                      {text}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * A single Transfermarkt-style player row: rank, name, optional position
 * badge, club, age and a right-aligned bold market value with trend arrow.
 */
export function TMPlayerRow({
  rank,
  name,
  position,
  club,
  age,
  value,
  trend = "none",
  className,
}: {
  readonly rank?: number;
  readonly name: string;
  readonly position?: string;
  readonly club?: string;
  readonly age?: string | number;
  readonly value?: string;
  readonly trend?: MarketValueTrend;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 border-b border-[var(--tm-cell-border)] bg-[var(--tm-box-bg)] px-2 py-1.5 last:border-0 hover:bg-[var(--tm-row-hover)]",
        className,
      )}
    >
      {typeof rank === "number" ? (
        <span className="w-6 shrink-0 text-center font-bold text-[12px] tabular-nums text-[var(--tm-text-muted)]">
          {rank}
        </span>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-bold text-[12px] text-[var(--tm-text)]">{name}</span>
          {position ? <PositionBadge label={position} /> : null}
        </div>
        {club || age != null ? (
          <span className="truncate text-[11px] text-[var(--tm-text-muted)]">
            {[club, age != null ? `${age}` : null].filter(Boolean).join(" · ")}
          </span>
        ) : null}
      </div>
      {value ? <MarketValueCell trend={trend} value={value} /> : null}
    </div>
  );
}

const RUMOUR_STATUS: Record<string, { label: string; className: string }> = {
  speculative: { label: "Rumour", className: "bg-[var(--tm-text-muted)]" },
  concrete: { label: "Concrete", className: "bg-[var(--tm-link)]" },
  advanced: { label: "Advanced", className: "bg-[var(--tm-value-up)]" },
  done: { label: "Done deal", className: "bg-[var(--tm-value-up)]" },
};

/**
 * Compact Transfermarkt transfer-rumour row: a navy/blue probability chip,
 * player + move, optional fee, and a colour-coded status label.
 */
export function TMRumourRow({
  player,
  from,
  to,
  probability,
  fee,
  status,
  className,
}: {
  readonly player: string;
  readonly from: string;
  readonly to: string;
  readonly probability: number;
  readonly fee?: string;
  readonly status?: keyof typeof RUMOUR_STATUS;
  readonly className?: string;
}) {
  const statusDef = status ? RUMOUR_STATUS[status] : null;
  return (
    <div
      className={cn(
        "flex items-center gap-3 border-b border-[var(--tm-cell-border)] bg-[var(--tm-box-bg)] px-2 py-2 last:border-0 hover:bg-[var(--tm-row-hover)]",
        className,
      )}
    >
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center font-bold text-[11px] tabular-nums text-white",
          probability >= 70
            ? "bg-[var(--tm-value-up)]"
            : probability >= 40
              ? "bg-[var(--tm-blue)]"
              : "bg-[var(--tm-text-muted)]",
        )}
      >
        {probability}%
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold text-[12px] text-[var(--tm-text)]">{player}</p>
        <p className="truncate text-[11px] text-[var(--tm-text-muted)]">
          {from} → {to}
          {fee ? ` · ${fee}` : ""}
        </p>
      </div>
      {statusDef ? (
        <span
          className={cn(
            "shrink-0 px-1.5 py-0.5 font-bold text-[10px] uppercase tracking-wide text-white",
            statusDef.className,
          )}
        >
          {statusDef.label}
        </span>
      ) : null}
    </div>
  );
}
