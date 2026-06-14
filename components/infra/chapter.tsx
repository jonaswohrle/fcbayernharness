import type { ReactNode } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "@/components/infra/shared";

/**
 * The narrative spine for the infrastructure story — the literal "red line".
 *
 * Every chapter shares one continuous red thread down the left rail, broken only
 * by a numbered marker. Because chapters stack directly on a single white canvas
 * (no alternating bands), the thread reads as one journey: code in → everything
 * out, automatically. Each chapter carries exactly one focal visual so the eye
 * always knows where it is.
 */
export function Chapter({
  n,
  id,
  eyebrow,
  eyebrowTone = "red",
  title,
  lead,
  drives,
  drivesDir = "up",
  last = false,
  children,
}: {
  readonly n: string;
  readonly id?: string;
  readonly eyebrow: string;
  readonly eyebrowTone?: "blue" | "navy" | "red";
  readonly title: ReactNode;
  readonly lead?: ReactNode;
  /** The business outcome this chapter primarily drives. */
  readonly drives?: string;
  readonly drivesDir?: "up" | "down";
  /** The final chapter fades the thread out at the bottom. */
  readonly last?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="grid grid-cols-[30px_1fr] gap-x-4 sm:grid-cols-[96px_1fr] sm:gap-x-0">
          {/* Rail — the continuous red thread + the chapter marker */}
          <div className="relative flex justify-center sm:justify-start">
            <span
              aria-hidden
              className="absolute top-0 bottom-0 left-[14px] w-px sm:left-[26px]"
              style={{
                background: last
                  ? "linear-gradient(var(--tm-red), color-mix(in srgb, var(--tm-red) 0%, transparent))"
                  : "var(--tm-red)",
                opacity: last ? 0.55 : 0.22,
              }}
            />
            <span
              className="relative mt-[68px] flex size-7 items-center justify-center rounded-full border-2 border-[var(--tm-red)] bg-[var(--tm-box-bg)] font-mono text-[11px] font-bold text-[var(--tm-red)] shadow-[var(--tm-shadow-xs)] sm:size-[52px] sm:text-[15px]"
              aria-hidden
            >
              {n}
            </span>
          </div>

          {/* Content */}
          <div className="min-w-0 pt-16 pb-20 sm:pt-[60px] md:pb-28">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Eyebrow tone={eyebrowTone}>{eyebrow}</Eyebrow>
              {drives ? (
                <span className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-navy-soft)] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--tm-navy)]">
                  {drivesDir === "down" ? (
                    <TrendingDown className="size-3 text-[var(--tm-value-up)]" aria-hidden />
                  ) : (
                    <TrendingUp className="size-3 text-[var(--tm-value-up)]" aria-hidden />
                  )}
                  Drives · {drives}
                </span>
              ) : null}
            </div>
            <h2
              className={cn(
                "mt-3 max-w-2xl text-balance font-bold tracking-tight text-[var(--tm-navy)]",
                "text-[clamp(1.55rem,3.2vw,2.35rem)] leading-[1.1]",
              )}
            >
              {title}
            </h2>
            {lead ? (
              <p className="mt-4 max-w-2xl text-pretty text-[15px] leading-relaxed text-[var(--tm-text-muted)] sm:text-base">
                {lead}
              </p>
            ) : null}
            <div className="mt-8 sm:mt-10">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A one-line connective caption that keeps the through-line explicit. */
export function ThroughLine({ children }: { readonly children: ReactNode }) {
  return (
    <p className="mb-6 inline-flex items-center gap-2 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-text-muted)]">
      <span aria-hidden className="inline-block h-px w-6" style={{ background: "var(--tm-red)", opacity: 0.5 }} />
      {children}
    </p>
  );
}
