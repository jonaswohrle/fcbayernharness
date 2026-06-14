import { Fragment } from "react";
import { cn } from "@/lib/utils";

/**
 * Navy breadcrumb bar in the Transfermarkt style — small white text on the
 * darker navy (#051455), chevron separators, zero radius.
 */
export function BreadcrumbBar({
  items,
  className,
}: {
  readonly items: readonly string[];
  readonly className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex flex-wrap items-center gap-1.5 bg-[var(--tm-navy-2)] px-3 py-1.5 text-[11px] text-white/85",
        className,
      )}
    >
      {items.map((item, i) => (
        <Fragment key={`${item}-${i}`}>
          {i > 0 ? <span aria-hidden className="text-white/40">›</span> : null}
          <span className={cn(i === items.length - 1 && "font-semibold text-white")}>{item}</span>
        </Fragment>
      ))}
    </nav>
  );
}
