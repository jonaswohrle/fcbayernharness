import { ShieldCheck, ArrowRight } from "lucide-react";
import { Chapter, ThroughLine } from "@/components/infra/chapter";
import { SoWhat } from "@/components/infra/shared";
import { SECURITY_LAYERS, SECURITY_NOTE } from "@/lib/infra-story";

/**
 * Chapter 04 — secure by default. The same edge that makes you fast filters
 * every request first. One focal visual: traffic flowing outside-in through the
 * managed layers before it reaches a Transfermarkt deploy, with BotID lit.
 */
export function SecuritySection() {
  return (
    <Chapter
      n="04"
      id="security"
      eyebrowTone="red"
      eyebrow="Secure by default"
      drives="Higher security"
      drivesDir="up"
      title="Every request is filtered before it touches your code."
      lead="The same edge that makes you fast makes you safe. Firewall, bot detection and DDoS absorption sit in front of every deployment automatically — no appliance to license, no rules engine to babysit."
    >
      <ThroughLine>same edge → security, for free</ThroughLine>

      <div className="overflow-hidden rounded-sm border border-[var(--tm-border)] shadow-[var(--tm-shadow-xs)]">
        <div className="flex items-center gap-2 border-b border-[var(--tm-border)] px-4 py-2.5">
          <ShieldCheck className="size-4 text-[var(--tm-red)]" aria-hidden />
          <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--tm-text-muted)]">
            What a request passes through
          </span>
          <span className="ml-auto font-mono text-[10.5px] text-[var(--tm-text-muted)]">outside → in</span>
        </div>

        <div className="relative">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[var(--tm-box-bg)] to-transparent"
        />
        <div className="flex items-stretch gap-2 overflow-x-auto p-4">
          <Endpoint label="Traffic" sub="fans + bots" tone="muted" />
          <Arrow />
          {SECURITY_LAYERS.map((layer, i) => {
            const lit = layer.id === "botid";
            return (
              <div key={layer.id} className="flex items-stretch gap-2">
                <div
                  className="flex w-[8.5rem] shrink-0 flex-col rounded-sm border px-3 py-2.5"
                  style={{
                    borderColor: lit ? "var(--tm-blue)" : "var(--tm-border)",
                    background: lit ? "var(--tm-accent-soft)" : "var(--tm-box-bg)",
                  }}
                >
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-wide text-[var(--tm-text-muted)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="mt-0.5 text-[12.5px] font-bold leading-tight text-[var(--tm-navy)]">{layer.name}</span>
                  <span className="mt-1 text-[11px] leading-snug text-[var(--tm-text-muted)]">{layer.blurb}</span>
                </div>
                {i < SECURITY_LAYERS.length - 1 ? <Arrow /> : null}
              </div>
            );
          })}
          <Arrow />
          <Endpoint label="Your deploy" sub="SvelteKit" tone="navy" />
        </div>
        </div>
      </div>

      <SoWhat className="mt-6">{SECURITY_NOTE}</SoWhat>
    </Chapter>
  );
}

function Arrow() {
  return (
    <div className="flex shrink-0 items-center" aria-hidden>
      <ArrowRight className="size-4 text-[var(--tm-text-muted)]" />
    </div>
  );
}

function Endpoint({ label, sub, tone }: { readonly label: string; readonly sub: string; readonly tone: "muted" | "navy" }) {
  const navy = tone === "navy";
  return (
    <div
      className="flex w-24 shrink-0 flex-col items-center justify-center rounded-sm border px-2 py-2.5 text-center"
      style={{
        borderColor: navy ? "transparent" : "var(--tm-border)",
        background: navy ? "var(--tm-navy)" : "var(--tm-table-header-bg)",
        color: navy ? "#fff" : "var(--tm-text)",
      }}
    >
      <span className="text-[12px] font-bold leading-tight">{label}</span>
      <span className={navy ? "text-[10px] text-white/65" : "text-[10px] text-[var(--tm-text-muted)]"}>{sub}</span>
    </div>
  );
}
