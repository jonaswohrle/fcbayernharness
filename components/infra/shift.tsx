import { ArrowRight } from "lucide-react";
import { Chapter } from "@/components/infra/chapter";
import { SoWhat } from "@/components/infra/shared";
import { SHIFT_ROWS } from "@/lib/infra-story";

/**
 * Chapter 01 — the shift. One quiet before/after that credits the Frankfurt /
 * PHP platform, then shows the same capabilities provisioned automatically once
 * SvelteKit makes the code the source of truth.
 */
export function ShiftSection() {
  return (
    <Chapter
      n="01"
      id="shift"
      eyebrow="The shift"
      drives="Less time on ops"
      drivesDir="down"
      title="Everything you've built — with the friction taken out."
      lead="Transfermarkt's own platform in Frankfurt has carried the product a long way. Moving to Svelte is the moment to keep the work and hand off the toil — the same capabilities, now provisioned and operated for you."
    >
      <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] shadow-[var(--tm-shadow-xs)]">
        {/* header */}
        <div className="grid grid-cols-[1fr_auto_1fr] border-b border-[var(--tm-border)] bg-[var(--tm-table-header-bg)]">
          <div className="px-4 py-2.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-text-muted)]">
            Today · self-hosted
          </div>
          <div aria-hidden className="w-10" />
          <div className="px-4 py-2.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-link)]">
            On the frontend cloud
          </div>
        </div>
        {/* rows */}
        {SHIFT_ROWS.map((row, i) => (
          <div
            key={row.today}
            className="grid grid-cols-[1fr_auto_1fr] items-stretch"
            style={{ borderTop: i > 0 ? "1px solid var(--tm-cell-border)" : undefined }}
          >
            <div className="bg-[var(--tm-box-bg)] px-4 py-3.5">
              <p className="m-0 text-[14px] font-semibold text-[var(--tm-text)]">{row.today}</p>
              <p className="mt-1 text-[12.5px] leading-snug text-[var(--tm-text-muted)]">{row.friction}</p>
            </div>
            <div className="flex w-10 items-center justify-center bg-[var(--tm-box-bg)]" aria-hidden>
              <ArrowRight className="size-4 text-[var(--tm-red)]" style={{ opacity: 0.6 }} />
            </div>
            <div className="flex items-center bg-[#f4f9f4] px-4 py-3.5">
              <p className="m-0 text-[14px] font-semibold leading-snug text-[#196219]">{row.tomorrow}</p>
            </div>
          </div>
        ))}
      </div>

      <SoWhat className="mt-6">
        You don't rebuild Transfermarkt — you re-home it. The expertise stays; the undifferentiated heavy lifting
        moves to the platform.
      </SoWhat>
    </Chapter>
  );
}
