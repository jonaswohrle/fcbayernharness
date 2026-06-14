import { Check, Zap, Server, ArrowRight } from "lucide-react";
import { Chapter, ThroughLine } from "@/components/infra/chapter";
import { SoWhat, Label } from "@/components/infra/shared";
import { CDN_HIGHLIGHT } from "@/lib/infra-story";

/**
 * Chapter 03 — global by default. The CDN / edge story.
 *
 * The problem: today every request round-trips to one origin in Frankfurt, so
 * distant fans wait. The fix: Vercel puts an edge layer in front by default and
 * caches automatically, so fans are served from the nearest PoP and the origin
 * is only touched on a cache miss. The focal visual is a before/after of how a
 * request is routed; a small cache HIT/MISS flow shows caching is automatic.
 */

/** A handful of fans around the world, each near one edge PoP. */
const POPS: Record<string, { x: number; y: number; city: string }> = {
  sfo: { x: 12, y: 20, city: "San Francisco" },
  iad: { x: 25, y: 22, city: "Washington" },
  lhr: { x: 45, y: 15, city: "London" },
  fra: { x: 51, y: 20, city: "Frankfurt" },
  gru: { x: 32, y: 41, city: "São Paulo" },
  bom: { x: 69, y: 29, city: "Mumbai" },
  hnd: { x: 85, y: 22, city: "Tokyo" },
  syd: { x: 89, y: 43, city: "Sydney" },
};
const ORIGIN = POPS.fra;

const FANS: { x: number; y: number; pop: keyof typeof POPS }[] = [
  { x: 9, y: 26, pop: "sfo" },
  { x: 27, y: 29, pop: "iad" },
  { x: 44, y: 10, pop: "lhr" },
  { x: 54, y: 25, pop: "fra" },
  { x: 30, y: 46, pop: "gru" },
  { x: 71, y: 34, pop: "bom" },
  { x: 86, y: 16, pop: "hnd" },
  { x: 91, y: 47, pop: "syd" },
];

export function GlobalInfraSection() {
  return (
    <Chapter
      n="03"
      id="global"
      eyebrow="Global by default"
      drives="Faster for fans"
      drivesDir="up"
      title="One region in Frankfurt — fast everywhere."
      lead="Your origin lives in one place. The problem is that, today, every request has to travel there — so a fan in São Paulo or Tokyo waits on a round-trip to Frankfurt. Vercel puts a global edge in front by default and caches for you, so fans are served from the point of presence nearest them."
    >
      <ThroughLine>your code defines it → a global edge, for free</ThroughLine>

      {/* Focal: before / after request routing */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RoutingPanel
          mode="origin"
          title="Without an edge"
          caption="Every request round-trips to Frankfurt — distance becomes latency."
        />
        <RoutingPanel
          mode="edge"
          title="With Vercel's edge · default"
          caption="Served from the nearest PoP. Frankfurt is touched only on a cache miss."
        />
      </div>

      {/* Caching, made automatic */}
      <div className="mt-4 overflow-hidden rounded-sm border border-[var(--tm-border)] shadow-[var(--tm-shadow-xs)]">
        <div className="flex items-center gap-2 border-b border-[var(--tm-border)] px-4 py-2.5">
          <Zap className="size-4 text-[var(--tm-link)]" aria-hidden />
          <Label>Caching, handled for you</Label>
        </div>
        <div className="grid grid-cols-1 gap-px sm:grid-cols-[auto_1fr]">
          <CacheFlow />
          <div className="bg-[var(--tm-box-bg)] p-5">
            <p className="m-0 text-[14px] font-semibold leading-relaxed text-[var(--tm-text)]">
              The edge caches automatically — there's no CDN to license, no cache rules to hand-write, and no network
              team to run it.
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--tm-text-muted)]">
              Each immutable deploy ships its own cache, so a release is also a clean cache cut-over — no stale-asset
              firefighting.
            </p>
          </div>
        </div>
      </div>

      {/* What the CDN gives you */}
      <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">
        {CDN_HIGHLIGHT.points.map((p) => (
          <div key={p.label} className="flex items-start gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-[var(--tm-value-up)]" aria-hidden />
            <span>
              <span className="block text-[13.5px] font-bold text-[var(--tm-navy)]">{p.label}</span>
              <span className="block text-[12.5px] leading-snug text-[var(--tm-text-muted)]">{p.detail}</span>
            </span>
          </div>
        ))}
      </div>

      <SoWhat className="mt-6">
        The edge is the default, not a project. Fans everywhere get the same fast Transfermarkt — and you never stand
        up a CDN or a caching layer to make it happen.
      </SoWhat>
    </Chapter>
  );
}

/* -------------------------------------------------------------------------- */
/* Visuals                                                                     */
/* -------------------------------------------------------------------------- */

function RoutingPanel({
  mode,
  title,
  caption,
}: {
  readonly mode: "origin" | "edge";
  readonly title: string;
  readonly caption: string;
}) {
  const edge = mode === "edge";
  return (
    <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] shadow-[var(--tm-shadow-xs)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--tm-border)] px-4 py-2.5">
        <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color: edge ? "var(--tm-link)" : "var(--tm-text-muted)" }}>
          {title}
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wide"
          style={
            edge
              ? { background: "var(--tm-accent-soft)", color: "var(--tm-link)" }
              : { background: "var(--tm-table-header-bg)", color: "var(--tm-text-muted)" }
          }
        >
          {edge ? "served at the edge" : "single origin"}
        </span>
      </div>

      <div className="relative aspect-[16/9] w-full bg-[var(--tm-navy-soft)]">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 50" preserveAspectRatio="xMidYMid meet" aria-hidden>
          {/* faint world dot field */}
          {Array.from({ length: 14 }).map((_, gx) =>
            Array.from({ length: 7 }).map((_, gy) => (
              <circle key={`${gx}-${gy}`} cx={3 + gx * 7} cy={4 + gy * 6.7} r={0.4} fill="var(--tm-border)" />
            )),
          )}

          {mode === "origin" ? (
            <>
              {/* every fan → Frankfurt (long round-trips) */}
              {FANS.map((f, i) => (
                <line
                  key={`o-${i}`}
                  x1={f.x}
                  y1={f.y}
                  x2={ORIGIN.x}
                  y2={ORIGIN.y}
                  stroke="var(--tm-red)"
                  strokeWidth={0.5}
                  opacity={0.5}
                  vectorEffect="non-scaling-stroke"
                  className="ix-flow"
                />
              ))}
              {FANS.map((f, i) => (
                <circle key={`of-${i}`} cx={f.x} cy={f.y} r={0.9} fill="var(--tm-text-muted)" />
              ))}
              {/* origin */}
              <circle cx={ORIGIN.x} cy={ORIGIN.y} r={2.6} fill="none" stroke="var(--tm-red)" strokeWidth={0.5} className="ix-ping" />
              <circle cx={ORIGIN.x} cy={ORIGIN.y} r={1.8} fill="var(--tm-red)" stroke="#fff" strokeWidth={0.4} />
            </>
          ) : (
            <>
              {/* each PoP → origin (dashed, miss-only) */}
              {Object.entries(POPS).map(([k, p]) =>
                k === "fra" ? null : (
                  <line
                    key={`m-${k}`}
                    x1={p.x}
                    y1={p.y}
                    x2={ORIGIN.x}
                    y2={ORIGIN.y}
                    stroke="var(--tm-text-muted)"
                    strokeWidth={0.35}
                    strokeDasharray="1.5 1.5"
                    opacity={0.35}
                    vectorEffect="non-scaling-stroke"
                  />
                ),
              )}
              {/* each fan → nearest PoP (short, fast/cached) */}
              {FANS.map((f, i) => {
                const p = POPS[f.pop];
                return (
                  <line
                    key={`e-${i}`}
                    x1={f.x}
                    y1={f.y}
                    x2={p.x}
                    y2={p.y}
                    stroke="var(--tm-blue)"
                    strokeWidth={0.7}
                    opacity={0.8}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
              {/* PoPs */}
              {Object.entries(POPS).map(([k, p]) =>
                k === "fra" ? null : <circle key={`p-${k}`} cx={p.x} cy={p.y} r={1.3} fill="var(--tm-blue)" stroke="#fff" strokeWidth={0.35} />,
              )}
              {/* fans */}
              {FANS.map((f, i) => (
                <circle key={`ef-${i}`} cx={f.x} cy={f.y} r={0.8} fill="var(--tm-text-muted)" />
              ))}
              {/* origin (quiet now) */}
              <circle cx={ORIGIN.x} cy={ORIGIN.y} r={1.8} fill="var(--tm-red)" stroke="#fff" strokeWidth={0.4} />
            </>
          )}
        </svg>
        <span className="absolute bottom-2 left-3 font-mono text-[9.5px] font-bold uppercase tracking-wide text-[var(--tm-text-muted)]">
          <span className="text-[var(--tm-red)]">fra1</span> origin
          {edge ? " · + global PoPs" : " · the only stop"}
        </span>
      </div>

      <p className="border-t border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-4 py-3 text-[12.5px] leading-snug text-[var(--tm-text-muted)]">
        {caption}
      </p>
    </div>
  );
}

/** A compact cache HIT / MISS flow — the "caching is automatic" point. */
function CacheFlow() {
  return (
    <div className="flex flex-col justify-center gap-2 bg-[var(--tm-navy-soft)] p-5 sm:w-[19rem]">
      {/* request → edge */}
      <div className="flex items-center gap-2">
        <Node label="Request" />
        <ArrowRight className="size-3.5 shrink-0 text-[var(--tm-text-muted)]" aria-hidden />
        <Node label="Edge PoP" tone="blue" />
      </div>
      {/* hit */}
      <div className="ml-4 flex items-center gap-2 rounded-sm border border-[#1c7d1c]/30 bg-[#eef6ee] px-2.5 py-1.5">
        <span className="font-mono text-[9.5px] font-bold uppercase tracking-wide text-[#1c7d1c]">hit</span>
        <span className="text-[12px] font-semibold text-[#196219]">served instantly from cache</span>
      </div>
      {/* miss */}
      <div className="ml-4 flex items-center gap-2 rounded-sm border border-[var(--tm-border)] bg-[var(--tm-box-bg)] px-2.5 py-1.5">
        <span className="font-mono text-[9.5px] font-bold uppercase tracking-wide text-[var(--tm-amber)]">miss</span>
        <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--tm-text)]">
          <Server className="size-3.5 text-[var(--tm-red)]" aria-hidden />
          fetch from Frankfurt, then cache
        </span>
      </div>
    </div>
  );
}

function Node({ label, tone = "muted" }: { readonly label: string; readonly tone?: "muted" | "blue" }) {
  const blue = tone === "blue";
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-sm border px-2.5 py-1.5 text-[12px] font-bold"
      style={{
        borderColor: blue ? "var(--tm-blue)" : "var(--tm-border)",
        background: blue ? "var(--tm-accent-soft)" : "var(--tm-box-bg)",
        color: blue ? "var(--tm-link)" : "var(--tm-navy)",
      }}
    >
      {label}
    </span>
  );
}
