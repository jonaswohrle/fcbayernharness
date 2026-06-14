import { cn } from "@/lib/utils";

/**
 * Transfermarkt profile stat grid — a dense list of label / value pairs as
 * seen on player & club profiles. Muted uppercase labels, bold dark values.
 */
export function DataPointGrid({
  items,
  columns = 2,
  className,
}: {
  readonly items: ReadonlyArray<{ label: string; value: string }>;
  readonly columns?: 1 | 2 | 3;
  readonly className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <dl
      className={cn(
        "grid gap-x-4 gap-y-1.5 text-[12px]",
        columns === 1 && "grid-cols-1",
        columns === 2 && "grid-cols-2",
        columns === 3 && "grid-cols-3",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-0.5">
          <dt className="font-semibold text-[10px] uppercase tracking-wide text-[var(--tm-text-muted)]">
            {item.label}
          </dt>
          <dd className="font-bold text-[var(--tm-text)]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
