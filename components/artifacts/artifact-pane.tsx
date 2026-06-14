"use client";

import { ChartGrid } from "@/components/charts/chart-renderer";
import {
  AnswerCards,
  ClubHeader,
  MarketValueLeaderboard,
  RumourBoard,
  SquadTable,
} from "@/components/football/football-cards";
import { formatMarketValue } from "@/lib/final-answer";
import type {
  ArtifactPayload,
  ArticlePayload,
  DigestPayload,
  ReportPayload,
  WatchlistPayload,
} from "@/lib/artifacts";

/**
 * Renders any saved artifact payload (report / article / watchlist / digest)
 * using the shared football-cards + chart-renderer primitives. Styling uses
 * the Transfermarkt CSS variables defined by the design layer in globals.css.
 */
export function ArtifactPane({ payload }: { readonly payload: ArtifactPayload }) {
  switch (payload.kind) {
    case "report":
      return <ReportView payload={payload} />;
    case "article":
      return <ArticleView payload={payload} />;
    case "watchlist":
      return <WatchlistView payload={payload} />;
    case "digest":
      return <DigestView payload={payload} />;
    default:
      return null;
  }
}

function SectionTitle({ children }: { readonly children: React.ReactNode }) {
  return (
    <h3
      className="mb-2 font-bold text-sm uppercase tracking-wide"
      style={{ color: "var(--tm-navy)" }}
    >
      {children}
    </h3>
  );
}

function Box({ children }: { readonly children: React.ReactNode }) {
  return (
    <section
      className="p-4"
      style={{
        background: "var(--tm-box-bg)",
        border: "1px solid var(--tm-border)",
        borderRadius: "var(--tm-radius, 0px)",
      }}
    >
      {children}
    </section>
  );
}

function ReportView({ payload }: { readonly payload: ReportPayload }) {
  const clubCard = payload.cards.find((c) => c.kind === "club");
  return (
    <article className="space-y-4">
      <header>
        <h2 className="font-bold text-2xl" style={{ color: "var(--tm-navy)" }}>
          {payload.title}
        </h2>
        <p className="mt-1 text-sm" style={{ color: "var(--tm-text-muted)" }}>
          {payload.summary}
        </p>
      </header>
      {clubCard ? (
        <ClubHeader
          manager={clubCard.meta?.Manager ?? clubCard.meta?.manager}
          meta={clubCard.meta}
          name={clubCard.title}
          value={clubCard.value}
        />
      ) : null}
      {payload.charts.length > 0 ? <ChartGrid charts={payload.charts} /> : null}
      {payload.cards.length > 0 ? <AnswerCards cards={payload.cards} /> : null}
      <div className="space-y-4">
        {payload.sections.map((section, i) => (
          <Box key={`${section.heading}-${i}`}>
            <SectionTitle>{section.heading}</SectionTitle>
            <p className="whitespace-pre-wrap text-sm" style={{ color: "var(--tm-text)" }}>
              {section.body}
            </p>
          </Box>
        ))}
      </div>
    </article>
  );
}

function ArticleView({ payload }: { readonly payload: ArticlePayload }) {
  return (
    <article className="space-y-4">
      <header>
        <h2 className="font-bold text-2xl" style={{ color: "var(--tm-navy)" }}>
          {payload.headline}
        </h2>
        {payload.dek ? (
          <p className="mt-1 font-medium text-sm" style={{ color: "var(--tm-link)" }}>
            {payload.dek}
          </p>
        ) : null}
      </header>
      <p className="font-medium text-base leading-relaxed" style={{ color: "var(--tm-text)" }}>
        {payload.lede}
      </p>
      {payload.keyFacts.length > 0 ? (
        <Box>
          <SectionTitle>Key facts</SectionTitle>
          <ul className="space-y-1 text-sm" style={{ color: "var(--tm-text)" }}>
            {payload.keyFacts.map((fact, i) => (
              <li key={i} className="flex gap-2">
                <span style={{ color: "var(--tm-red)" }}>•</span>
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </Box>
      ) : null}
      {payload.charts.length > 0 ? <ChartGrid charts={payload.charts} /> : null}
      <div className="space-y-3 whitespace-pre-wrap text-sm leading-relaxed" style={{ color: "var(--tm-text)" }}>
        {payload.body}
      </div>
      {payload.sections.length > 0 ? (
        <div className="space-y-4">
          {payload.sections.map((section, i) => (
            <Box key={`${section.heading}-${i}`}>
              <SectionTitle>{section.heading}</SectionTitle>
              <p className="whitespace-pre-wrap text-sm" style={{ color: "var(--tm-text)" }}>
                {section.content}
              </p>
            </Box>
          ))}
        </div>
      ) : null}
      {payload.cards.length > 0 ? <AnswerCards cards={payload.cards} /> : null}
    </article>
  );
}

function WatchlistView({ payload }: { readonly payload: WatchlistPayload }) {
  const columns = ["Player", "Club", "Position", "Market value", "Notes"];
  const rows = payload.entries.map((e) => [
    e.playerName,
    e.clubName ?? "—",
    e.position ?? "—",
    e.marketValueEur != null ? formatMarketValue(e.marketValueEur) : "—",
    e.notes ?? "—",
  ]);

  // When every entry carries a market value, lead with the signature
  // leaderboard (ranked by value); otherwise the full table is clearer.
  const valued = payload.entries.filter((e) => e.marketValueEur != null);
  const showLeaderboard = payload.entries.length > 0 && valued.length === payload.entries.length;
  const leaderboard = [...payload.entries]
    .sort((a, b) => (b.marketValueEur ?? 0) - (a.marketValueEur ?? 0))
    .map((e, i) => ({
      rank: i + 1,
      name: e.playerName,
      club: e.clubName ?? "—",
      value: e.marketValueEur != null ? formatMarketValue(e.marketValueEur) : "—",
    }));

  return (
    <article className="space-y-4">
      <header>
        <h2 className="font-bold text-2xl" style={{ color: "var(--tm-navy)" }}>
          {payload.title}
        </h2>
        {payload.description ? (
          <p className="mt-1 text-sm" style={{ color: "var(--tm-text-muted)" }}>
            {payload.description}
          </p>
        ) : null}
      </header>
      {showLeaderboard ? (
        <MarketValueLeaderboard entries={leaderboard} />
      ) : (
        <SquadTable columns={columns} rows={rows} title={`${payload.entries.length} players`} />
      )}
    </article>
  );
}

function DigestView({ payload }: { readonly payload: DigestPayload }) {
  return (
    <article className="space-y-4">
      <header>
        <h2 className="font-bold text-2xl" style={{ color: "var(--tm-navy)" }}>
          {payload.title}
        </h2>
        {payload.periodLabel ? (
          <p className="mt-1 font-medium text-xs uppercase tracking-wide" style={{ color: "var(--tm-link)" }}>
            {payload.periodLabel}
          </p>
        ) : null}
        {payload.intro ? (
          <p className="mt-2 text-sm" style={{ color: "var(--tm-text)" }}>
            {payload.intro}
          </p>
        ) : null}
      </header>
      {(() => {
        const rumours = payload.items
          .filter((item) => item.probabilityPct != null && (item.playerName || item.linkedClub))
          .map((item) => ({
            player: item.playerName ?? item.headline,
            from: "",
            to: item.linkedClub ?? "—",
            probability: item.probabilityPct ?? 0,
          }));
        return rumours.length > 0 ? <RumourBoard items={rumours} /> : null;
      })()}
      <ol className="space-y-2">
        {payload.items.map((item, i) => (
          <li
            key={i}
            className="flex items-start gap-3 p-3"
            style={{
              background: "var(--tm-table-bg, #fff)",
              border: "1px solid var(--tm-border)",
            }}
          >
            {item.probabilityPct != null ? (
              <span
                className="shrink-0 px-2 py-1 font-bold text-xs text-white tabular-nums"
                style={{ background: "var(--tm-navy)" }}
              >
                {item.probabilityPct}%
              </span>
            ) : null}
            <div className="min-w-0">
              <p className="font-semibold text-sm" style={{ color: "var(--tm-navy)" }}>
                {item.headline}
              </p>
              <p className="text-sm" style={{ color: "var(--tm-text)" }}>
                {item.summary}
              </p>
              {item.playerName || item.linkedClub ? (
                <p className="mt-1 text-xs" style={{ color: "var(--tm-text-muted)" }}>
                  {[item.playerName, item.linkedClub].filter(Boolean).join(" → ")}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </article>
  );
}
