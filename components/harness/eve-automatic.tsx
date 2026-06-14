import { ArrowRight, FolderTree, Sparkles, Check } from "lucide-react";
import { SectionShell, SectionHeader, Label } from "@/components/harness/shared";
import { INFRA, LAYERS, FOUNDATIONS, SKILLS, type LayerId } from "@/lib/harness-registry";

/**
 * Eve ties it together automatically: you author the harness as a folder of
 * files, and Eve maps that folder onto the managed Build / Run / Govern
 * primitives — with Observability and the DX layer for free. Uses LAYERS +
 * FOUNDATIONS from the registry.
 */

const LAYER_ACCENT: Record<LayerId, string> = {
  build: "var(--tm-blue)",
  run: "var(--tm-navy)",
  govern: "#1c7d1c",
};

interface FileRow {
  readonly path: string;
  readonly note: string;
  readonly depth?: number;
}

const FILE_TREE: FileRow[] = [
  { path: "agent/agent.ts", note: "defineAgent" },
  { path: "agent/skills/", note: `${Object.keys(SKILLS).length} skills`, depth: 1 },
  { path: "agent/tools/", note: "authored tools", depth: 1 },
  { path: "agent/sandbox/", note: "semantic layer", depth: 1 },
  { path: "workflows/", note: "editorial-review", depth: 0 },
  { path: "components/render/", note: "json-render", depth: 0 },
];

export function EveAutomatic() {
  return (
    <SectionShell id="eve" tint="soft">
      <SectionHeader
        eyebrow="How it runs · automatic on Vercel"
        eyebrowTone="navy"
        title={
          <>
            Write a folder of files. <span className="text-[var(--tm-blue)]">Eve maps it onto the runtime.</span>
          </>
        }
        lead="There is no infrastructure to wire up. Eve takes the harness folder and provisions the Vercel primitives under the hood — grouped into three layers — so you get a durable, observable, scalable agent without writing any of that plumbing yourself."
      />

      <div className="mt-10 grid items-stretch gap-4 lg:grid-cols-[minmax(0,260px)_auto_1fr]">
        {/* You write: a folder of files */}
        <div className="flex flex-col rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] shadow-[var(--tm-shadow-sm)]">
          <div className="flex items-center gap-2 border-b border-[var(--tm-border)] bg-[var(--tm-table-header-bg)] px-3.5 py-2">
            <FolderTree className="size-3.5 text-[var(--tm-text-muted)]" aria-hidden />
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-text-muted)]">
              You write
            </span>
          </div>
          <div className="flex-1 p-3 font-mono text-[11.5px] leading-relaxed">
            {FILE_TREE.map((f) => (
              <div
                key={f.path}
                className="flex items-baseline justify-between gap-2 py-0.5"
                style={{ paddingLeft: `${(f.depth ?? 0) * 12}px` }}
              >
                <span className="truncate text-[var(--tm-navy)]">{f.path}</span>
                <span className="shrink-0 text-[10px] text-[var(--tm-text-muted)]">{f.note}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Eve maps it (the transform node) */}
        <div className="flex flex-row items-center justify-center gap-2 lg:flex-col">
          <ArrowRight className="size-5 rotate-90 text-[var(--tm-text-muted)] lg:rotate-0" aria-hidden />
          <div className="flex flex-col items-center gap-1.5 rounded-sm border border-[var(--tm-navy)] bg-[var(--tm-navy)] px-4 py-3 text-center shadow-[var(--tm-shadow-md)]">
            <Sparkles className="size-5 text-[var(--tm-blue-bright)]" aria-hidden />
            <span className="font-bold text-sm text-white">Eve</span>
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/70">maps it</span>
          </div>
          <ArrowRight className="size-5 rotate-90 text-[var(--tm-text-muted)] lg:rotate-0" aria-hidden />
        </div>

        {/* Eve runs: the three layers */}
        <div className="grid gap-3 sm:grid-cols-3">
          {LAYERS.map((layer, i) => {
            const accent = LAYER_ACCENT[layer.id];
            return (
              <div
                key={layer.id}
                className="flex flex-col rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] shadow-[var(--tm-shadow-xs)]"
                style={{ borderTop: `3px solid ${accent}` }}
              >
                <div className="px-3.5 pt-3">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[11px] font-bold tabular-nums" style={{ color: accent }}>
                      0{i + 1}
                    </span>
                    <h3 className="m-0 font-bold text-[14px] uppercase tracking-wide text-[var(--tm-navy)]">
                      {layer.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-[var(--tm-text-muted)]">{layer.blurb}</p>
                </div>
                <div className="mt-2.5 flex flex-1 flex-col gap-1 border-t border-[var(--tm-cell-border)] p-2.5">
                  {layer.infra.map((id) => (
                    <span
                      key={id}
                      className="rounded-sm bg-[var(--tm-navy-soft)] px-2 py-1 font-mono text-[10.5px] text-[var(--tm-navy)]"
                      title={INFRA[id]?.blurb}
                    >
                      {INFRA[id]?.name ?? id}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* The "for free" callout */}
      <div className="mt-4 flex flex-col gap-3 rounded-sm border border-[var(--tm-border)] border-l-[3px] border-l-[var(--tm-value-up)] bg-[var(--tm-box-bg)] px-4 py-3.5 shadow-[var(--tm-shadow-xs)] sm:flex-row sm:items-center sm:gap-6">
        <p className="m-0 shrink-0 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-value-up)]">
          For free
        </p>
        <ul className="m-0 flex flex-wrap gap-x-5 gap-y-1.5 p-0">
          {[
            "No keys, no servers, no glue to configure",
            "Observability over every step, tool and token",
            "The streaming chat + generative-UI DX layer",
          ].map((t) => (
            <li key={t} className="flex items-center gap-1.5 text-[13px] text-[var(--tm-text)]">
              <Check className="size-3.5 shrink-0 text-[var(--tm-value-up)]" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
      </div>

      {/* Grounded in code — the FOUNDATIONS table */}
      <div className="mt-8">
        <Label className="mb-2">Grounded in code — not a slideware diagram</Label>
        <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] shadow-[var(--tm-shadow-xs)]">
          <table className="w-full border-collapse text-[13px]">
            <tbody>
              {FOUNDATIONS.map((f, i) => (
                <tr
                  key={f.infraId}
                  className={i % 2 === 1 ? "bg-[var(--tm-row-alt)]" : undefined}
                  style={i > 0 ? { borderTop: "1px solid var(--tm-cell-border)" } : undefined}
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap px-4 py-2 text-left align-top font-bold text-[var(--tm-navy)]"
                  >
                    {INFRA[f.infraId]?.name ?? f.infraId}
                  </th>
                  <td className="px-4 py-2 font-mono text-[11.5px] text-[var(--tm-text-muted)]">{f.spot}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SectionShell>
  );
}
