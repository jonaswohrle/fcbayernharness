import { ArrowRight, Repeat, Search, Database, FileOutput, Check, X } from "lucide-react";
import { SectionShell, SectionHeader, Label, SoWhat } from "@/components/harness/shared";
import { SEMANTIC, HARNESS_KPIS, type Kpi } from "@/lib/harness-registry";

/**
 * The d0 lesson — the strongest "data-foundation" beat, rebuilt rich and light.
 *
 * Grounded in Vercel's d0 ("We removed 80% of our agent's tools"): model your
 * data as a semantic layer, then let a model in a sandbox explore it with bash
 * (grep / cat / ls) + one SQL read in a tight read → act → artifact loop. The
 * simpler, tools-light architecture won every benchmark. Numbers come from the
 * real HARNESS_KPIS; the file list reuses the SEMANTIC registry.
 */

const HEAVY_TOOLS = [
  "schema lookup",
  "query validation",
  "error recovery",
  "RAG / vector search",
  "hand-coded retrieval",
  "context pre-filtering",
];

const LOOP_STAGES: { n: string; title: string; icon: typeof Search; cmd: string; note: string }[] = [
  {
    n: "01",
    title: "Read",
    icon: Search,
    cmd: 'grep -ril "market_value" semantic-layer/',
    note: "Browse the semantic layer like an analyst — grep, cat, ls.",
  },
  {
    n: "02",
    title: "Act",
    icon: Database,
    cmd: "query_database — one read-only SQL",
    note: "Run a single tool: one SQL read, or a chart spec.",
  },
  {
    n: "03",
    title: "Artifact",
    icon: FileOutput,
    cmd: "finalize_answer / save_report",
    note: "Emit a structured answer or a saved artifact.",
  },
];

function parseNum(s: string): number {
  const n = Number.parseFloat(s.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function D0Lesson() {
  return (
    <SectionShell id="d0">
      <SectionHeader
        eyebrow="The lesson we learned · Vercel d0"
        eyebrowTone="red"
        title={
          <>
            Model your data — then <span className="text-[var(--tm-blue)]">get out of the model&rsquo;s way.</span>
          </>
        }
        lead="Building d0, Vercel deleted 80% of a sophisticated text-to-SQL agent's tools. The replacement: a model in a sandbox that explores a semantic layer with bash and writes one SQL query. Less scaffolding, better results — and it's exactly the loop this harness runs."
      />

      {/* Tools-heavy → tools-light */}
      <div className="mt-8 grid items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <div className="rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4 shadow-[var(--tm-shadow-xs)]">
          <p className="m-0 inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-red)]">
            <X className="size-3.5" aria-hidden />
            Tools-heavy agent
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {HEAVY_TOOLS.map((t) => (
              <span
                key={t}
                className="rounded-sm border border-[var(--tm-cell-border)] bg-[var(--tm-row-alt)] px-2 py-1 font-mono text-[10.5px] text-[var(--tm-text-muted)] line-through decoration-[var(--tm-red)]/50"
              >
                {t}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-snug text-[var(--tm-text-muted)]">
            Specialized tools, heavy prompt scaffolding, hand-coded retrieval — fragile, slow, and forever re-calibrated.
          </p>
        </div>

        <div className="flex items-center justify-center">
          <ArrowRight className="size-6 rotate-90 text-[var(--tm-text-muted)] sm:rotate-0" aria-hidden />
        </div>

        <div className="rounded-sm border border-[var(--tm-value-up)]/40 bg-[#f3f9f3] p-4 shadow-[var(--tm-shadow-xs)]">
          <p className="m-0 inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-value-up)]">
            <Check className="size-3.5" aria-hidden />
            File-system agent
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["model", "sandbox", "bash", "one SQL read", "semantic layer"].map((t) => (
              <span
                key={t}
                className="rounded-sm border border-[var(--tm-value-up)]/30 bg-white px-2 py-1 font-mono text-[10.5px] font-semibold text-[var(--tm-value-up)]"
              >
                {t}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-snug text-[var(--tm-text)]">
            Model + file system + goal. The model reasons over documentation it can read directly — addition by
            subtraction.
          </p>
        </div>
      </div>

      {/* The bash loop + the semantic-layer context store */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        {/* read → act → artifact loop */}
        <div className="rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4 shadow-[var(--tm-shadow-xs)]">
          <div className="flex items-center justify-between gap-2">
            <Label>All you need is bash</Label>
            <span className="inline-flex items-center gap-1.5 rounded-sm bg-[var(--tm-accent-soft)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-[var(--tm-link)]">
              <Repeat className="size-3" aria-hidden />
              read → act → artifact
            </span>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {LOOP_STAGES.map((s, i) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.n}
                  className="relative flex flex-col rounded-sm border border-[var(--tm-cell-border)] bg-[var(--tm-navy-soft)] p-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-sm bg-[var(--tm-navy)] text-white">
                      <Icon className="size-3.5" aria-hidden />
                    </span>
                    <span className="font-mono text-[10px] font-bold tabular-nums text-[var(--tm-blue)]">{s.n}</span>
                    <span className="font-bold text-[13px] text-[var(--tm-navy)]">{s.title}</span>
                    {i < LOOP_STAGES.length - 1 ? (
                      <ArrowRight className="ml-auto hidden size-3.5 text-[var(--tm-text-muted)] sm:block" aria-hidden />
                    ) : null}
                  </div>
                  <code className="mt-2 block overflow-x-auto rounded-sm bg-[var(--tm-navy)] px-2 py-1 font-mono text-[10px] leading-snug text-[var(--tm-blue-bright)]">
                    {s.cmd}
                  </code>
                  <p className="mt-2 text-[11.5px] leading-snug text-[var(--tm-text-muted)]">{s.note}</p>
                </div>
              );
            })}
          </div>

          <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--tm-text-muted)]">
            <Repeat className="size-3.5 text-[var(--tm-blue)]" aria-hidden />
            loop until the answer is ready — no orchestration, just the model and a shell.
          </p>
        </div>

        {/* the semantic layer */}
        <div className="rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4 shadow-[var(--tm-shadow-xs)]">
          <div className="flex items-center justify-between gap-2">
            <Label>The semantic layer</Label>
            <span className="font-mono text-[10.5px] text-[var(--tm-text-muted)]">
              {Object.keys(SEMANTIC).length} files
            </span>
          </div>
          <p className="mt-2 text-[12px] leading-snug text-[var(--tm-text-muted)]">
            YAML + Markdown that&rsquo;s already great documentation. The model greps it directly — the asset that makes
            every later agent smarter for free.
          </p>
          <div className="mt-3 grid max-h-[150px] grid-cols-2 gap-1.5 overflow-y-auto pr-1">
            {Object.values(SEMANTIC).map((f) => (
              <code
                key={f.id}
                className="truncate rounded-sm border border-[var(--tm-cell-border)] bg-[var(--tm-navy-soft)] px-2 py-1 font-mono text-[10px] text-[var(--tm-link)]"
                title={f.blurb}
              >
                {f.name}
              </code>
            ))}
          </div>
        </div>
      </div>

      {/* KPI comparison — simpler, and better */}
      <div className="mt-8">
        <Label className="mb-3">Simpler, and better · d0 benchmark across 5 queries</Label>
        <div className="grid gap-3 sm:grid-cols-3">
          {HARNESS_KPIS.map((k) => (
            <KpiCompareCard key={k.id} kpi={k} />
          ))}
        </div>
        <p className="mt-2.5 text-[11px] leading-snug text-[var(--tm-text-muted)]">
          Grounded in Vercel&rsquo;s{" "}
          <a
            href="https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--tm-link)] underline underline-offset-2"
          >
            &ldquo;We removed 80% of our agent&rsquo;s tools&rdquo;
          </a>
          : the file-system agent ran 3.5× faster, used ~37% fewer tokens, took ~42% fewer steps, and hit 100% success
          (vs 80%) versus the tools-heavy build.
        </p>
      </div>

      <SoWhat className="mt-8">
        The semantic layer is the compounding asset. A model that greps a well-described filesystem beats a tools-heavy
        agent on every axis — and the layer you build for one agent makes every later agent smarter for free.
      </SoWhat>
    </SectionShell>
  );
}

/** One KPI as paired bars: tools-heavy vs file-system, with the delta. */
function KpiCompareCard({ kpi }: { readonly kpi: Kpi }) {
  const heavy = parseNum(kpi.heavy);
  const simple = parseNum(kpi.simple);
  const max = Math.max(heavy, simple) || 1;
  const heavyW = `${Math.max((heavy / max) * 100, 6)}%`;
  const simpleW = `${Math.max((simple / max) * 100, 6)}%`;

  return (
    <div className="flex flex-col rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4 shadow-[var(--tm-shadow-xs)]">
      <div className="flex items-baseline justify-between">
        <span className="font-bold text-[13px] uppercase tracking-wide text-[var(--tm-navy)]">{kpi.label}</span>
        <span className="rounded-sm bg-[#eef7ee] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--tm-value-up)]">
          {kpi.delta}
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <BarRow label="tools-heavy" value={kpi.heavy} width={heavyW} tone="heavy" />
        <BarRow label="file-system" value={kpi.simple} width={simpleW} tone="simple" />
      </div>
    </div>
  );
}

function BarRow({
  label,
  value,
  width,
  tone,
}: {
  readonly label: string;
  readonly value: string;
  readonly width: string;
  readonly tone: "heavy" | "simple";
}) {
  const color = tone === "simple" ? "var(--tm-blue)" : "var(--tm-text-muted)";
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wide text-[var(--tm-text-muted)]">
        <span>{label}</span>
        <span className="tabular-nums" style={{ color: tone === "simple" ? "var(--tm-navy)" : undefined }}>
          {value}
        </span>
      </div>
      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm bg-[var(--tm-table-header-bg)]">
        <span
          className="hx-trace-bar block h-full rounded-sm"
          style={{ width, background: color, opacity: tone === "heavy" ? 0.5 : 1 }}
        />
      </div>
    </div>
  );
}
