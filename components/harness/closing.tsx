import Image from "next/image";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { CALL_TO_ACTION } from "@/lib/story";

/** The narrative close — what committing to the harness buys Transfermarkt. */
export function Closing() {
  const chips = ["Data modeled once", "Expertise as reusable skills", "One managed runtime", "Build, don't buy"];

  return (
    <section className="relative overflow-hidden bg-[var(--tm-navy)]">
      <div className="hx-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden />
      <div className="relative mx-auto w-full max-w-4xl px-4 py-20 text-center sm:px-6 md:py-28">
        <p className="m-0 inline-flex items-center justify-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--tm-blue-bright)]">
          <span aria-hidden className="inline-block size-1.5 rounded-full bg-[var(--tm-blue-bright)]" />
          The commitment
        </p>

        <h2 className="mx-auto mt-4 max-w-2xl text-balance font-bold tracking-tight text-[clamp(1.8rem,4vw,2.8rem)] leading-[1.1] text-white">
          {CALL_TO_ACTION.headline}
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-pretty text-[15px] leading-relaxed text-white/75 sm:text-base">
          {CALL_TO_ACTION.body}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {chips.map((c) => (
            <span
              key={c}
              className="rounded-sm border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] font-semibold text-white/85"
            >
              {c}
            </span>
          ))}
        </div>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-sm bg-white px-4 py-2.5 font-bold text-[13px] uppercase tracking-wide text-[var(--tm-navy)] transition-colors hover:bg-[var(--tm-accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
          >
            Open the research agent
            <ArrowRight className="size-4" />
          </Link>
          <a
            href="#harness-run"
            className="inline-flex items-center gap-2 rounded-sm border border-white/25 bg-transparent px-4 py-2.5 font-bold text-[13px] uppercase tracking-wide text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tm-blue-bright)]"
          >
            <RotateCcw className="size-4" />
            Replay the harness
          </a>
        </div>

        <div className="mt-14 flex flex-col items-center gap-3">
          <span className="inline-flex items-center rounded-sm bg-white px-3 py-2 leading-none shadow-[var(--tm-shadow-sm)]">
            <Image
              src="/transfermarkt-logo.png"
              alt="Transfermarkt"
              width={110}
              height={44}
              style={{ height: 22, width: "auto", display: "block" }}
            />
          </span>
          <p className="m-0 font-mono text-[11px] uppercase tracking-[0.18em] text-white/45">
            One harness, many agents · built on Vercel Eve
          </p>
        </div>
      </div>
    </section>
  );
}
