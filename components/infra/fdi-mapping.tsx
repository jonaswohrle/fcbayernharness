import { ArrowRight } from "lucide-react";
import { Chapter, ThroughLine } from "@/components/infra/chapter";
import { SoWhat } from "@/components/infra/shared";
import { FDI_MAPPINGS } from "@/lib/infra-story";

/**
 * Chapter 02 (the pivot) — SvelteKit → framework-defined infrastructure.
 *
 * The idea is simple, so the visual is simple: one row per mapping — the
 * SvelteKit pattern you write on the left, the Vercel primitive you get on the
 * right, in the same row so they always align. The tinted right column reads as
 * "what Vercel produces from your code".
 */
export function FdiMappingSection() {
  return (
    <Chapter
      n="02"
      id="fdi"
      eyebrowTone="navy"
      eyebrow="The pivot · framework-defined infrastructure"
      drives="Lower cost"
      drivesDir="down"
      title={
        <>
          Your SvelteKit code <span className="text-[var(--tm-link)]">is</span> the infrastructure.
        </>
      }
      lead="This is the whole idea. You write ordinary SvelteKit; on every push, Vercel reads it and provisions the matching primitive for you. Same code, the right infrastructure — no Terraform, no console, no glue."
    >
      <ThroughLine>git push → Vercel reads your code → infrastructure provisioned</ThroughLine>

      <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] shadow-[var(--tm-shadow-xs)]">
        {/* column headers */}
        <div className="grid grid-cols-[1fr_44px_1fr] border-b border-[var(--tm-border)] bg-[var(--tm-table-header-bg)]">
          <div className="px-4 py-2.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-text-muted)]">
            You write · SvelteKit
          </div>
          <div aria-hidden />
          <div className="px-4 py-2.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-link)]">
            You get · Vercel primitive
          </div>
        </div>

        {/* one aligned row per mapping */}
        {FDI_MAPPINGS.map((m, i) => (
          <div
            key={m.id}
            className="grid grid-cols-[1fr_44px_1fr] items-stretch"
            style={{ borderTop: i > 0 ? "1px solid var(--tm-cell-border)" : undefined }}
          >
            {/* you write */}
            <div className="bg-[var(--tm-box-bg)] px-4 py-4">
              <p className="m-0 text-[14px] font-semibold text-[var(--tm-navy)]">{m.pattern}</p>
              <code className="mt-1 block font-mono text-[11.5px] text-[var(--tm-text-muted)]">{m.code}</code>
            </div>
            {/* transform */}
            <div className="flex items-center justify-center bg-[var(--tm-box-bg)]" aria-hidden>
              <ArrowRight className="size-4 text-[var(--tm-red)]" style={{ opacity: 0.65 }} />
            </div>
            {/* you get */}
            <div className="bg-[var(--tm-accent-soft)] px-4 py-4">
              <p className="m-0 text-[14px] font-bold text-[var(--tm-link)]">{m.primitive}</p>
              <p className="mt-1 text-[12.5px] leading-snug text-[var(--tm-text-muted)]">{m.blurb}</p>
            </div>
          </div>
        ))}
      </div>

      <SoWhat className="mt-6">
        The infrastructure can never drift from the app, because it is generated from the app. Every commit gets its
        own complete, immutable environment — no one hand-wires production again.
      </SoWhat>
    </Chapter>
  );
}
