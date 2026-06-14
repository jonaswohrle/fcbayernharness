import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Transfermarkt content box: white panel, 1px hairline border, zero radius,
 * no shadow. Optional navy header strip with an uppercase bold title.
 */
export function ContentBox({
  title,
  headerTone = "navy",
  actions,
  children,
  className,
  bodyClassName,
}: {
  readonly title?: string;
  readonly headerTone?: "navy" | "light";
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
  readonly bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "min-w-0 overflow-hidden border border-[var(--tm-border)] bg-[var(--tm-box-bg)] shadow-[var(--tm-shadow-xs)]",
        className,
      )}
    >
      {title ? (
        <header
          className={cn(
            "flex items-center justify-between gap-2 px-3 py-2",
            headerTone === "navy"
              ? "bg-[var(--tm-navy)] text-white"
              : "border-b border-[var(--tm-border)] bg-[var(--tm-table-header-bg)] text-[var(--tm-navy)]",
          )}
        >
          <h3 className="font-bold text-[13px] uppercase leading-none tracking-wide">{title}</h3>
          {actions}
        </header>
      ) : null}
      <div className={cn("p-3", bodyClassName)}>{children}</div>
    </section>
  );
}
