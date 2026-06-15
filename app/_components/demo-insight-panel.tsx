"use client";

/**
 * The demo-mode "how this answer was built" panel. Renders the agent-supplied
 * provenance — Vercel infra pipeline, semantic-layer files read, and the SQL it
 * ran — beneath a finalized answer. Returns null when there is nothing to show
 * (e.g. customer mode, where the agent leaves these fields empty), so it only
 * appears when the agent actually populated provenance.
 */
import {
  ArrowRightIcon,
  BookOpenIcon,
  CloudIcon,
  DatabaseIcon,
  LayersIcon,
  ServerIcon,
} from "lucide-react";
import type { FinalAnswerPayload, InfraRef } from "@/lib/final-answer";
import { cn } from "@/lib/utils";

const INFRA_ICONS: Record<NonNullable<InfraRef["icon"]>, typeof CloudIcon> = {
  gateway: CloudIcon,
  eve: ServerIcon,
  sandbox: LayersIcon,
  supabase: DatabaseIcon,
  other: ServerIcon,
};

export function DemoInsightPanel({ payload }: { readonly payload: FinalAnswerPayload }) {
  const hasRefs = payload.semanticRefs.length > 0;
  const hasInfra = payload.infra.length > 0;
  const hasSql = Boolean(payload.sql?.trim());

  if (!hasRefs && !hasInfra && !hasSql) return null;

  return (
    <aside className="mt-4 space-y-4 border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4">
      <div className="flex items-center gap-2 border-b border-[var(--tm-border)] pb-2">
        <BookOpenIcon className="size-4 text-[var(--tm-link)]" />
        <h3 className="font-bold text-[13px] uppercase tracking-wide text-[var(--tm-navy)]">
          Demo insight — how this answer was built
        </h3>
      </div>

      {hasInfra ? (
        <section>
          <h4 className="mb-2 font-medium text-muted-foreground text-xs uppercase tracking-wide">
            Vercel infrastructure
          </h4>
          <InfraPipeline steps={payload.infra} />
        </section>
      ) : null}

      {hasRefs ? (
        <section>
          <h4 className="mb-2 font-medium text-muted-foreground text-xs uppercase tracking-wide">
            Semantic layer
          </h4>
          <ul className="space-y-1.5">
            {payload.semanticRefs.map((ref, i) => (
              <li key={i} className="flex min-w-0 flex-wrap gap-2 text-[12px]">
                <code className="shrink-0 border border-[var(--tm-border)] bg-[var(--tm-table-header-bg)] px-1.5 py-0.5 font-mono text-[11px]">
                  {ref.path}
                </code>
                <span className="min-w-0 break-words text-[var(--tm-text-muted)]">{ref.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {hasSql ? (
        <section>
          <h4 className="mb-2 font-medium text-muted-foreground text-xs uppercase tracking-wide">
            SQL executed
          </h4>
          <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words border border-[var(--tm-border)] bg-[var(--tm-table-header-bg)] p-3 font-mono text-[11px] leading-relaxed">
            {payload.sql}
          </pre>
        </section>
      ) : null}

      <p className="text-[var(--tm-text-muted)] text-xs">
        Confidence:{" "}
        <span
          className={cn(
            "font-bold capitalize",
            payload.confidence === "high"
              ? "tm-value-up"
              : payload.confidence === "medium"
                ? "tm-link"
                : "tm-value-down",
          )}
        >
          {payload.confidence}
        </span>
      </p>
    </aside>
  );
}

function InfraPipeline({ steps }: { readonly steps: FinalAnswerPayload["infra"] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {steps.map((step, i) => {
        const Icon = INFRA_ICONS[step.icon ?? "other"];
        return (
          <div key={i} className="flex items-center gap-2">
            {i > 0 ? <ArrowRightIcon className="size-3.5 text-[var(--tm-text-muted)]" /> : null}
            <div className="flex items-center gap-2 border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-3 py-2">
              <Icon className="size-4 text-[var(--tm-link)]" />
              <div>
                <p className="font-bold text-[11px] text-[var(--tm-text)]">{step.component}</p>
                <p className="max-w-[180px] truncate text-[10px] text-[var(--tm-text-muted)]">
                  {step.detail}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
