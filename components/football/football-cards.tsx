/**
 * Football-specific answer blocks built on the generic Transfermarkt primitives
 * (`components/tm/*`): player/club cards, squad table, rumour board and a market
 * value leaderboard. These are the concrete visuals a finalized answer renders
 * in the canvas — `AnswerCards` maps the agent's `cards[]` payload to them.
 */
import type { AnswerCard } from "@/lib/final-answer";
import { DataPointGrid } from "@/components/tm/data-point-grid";
import { MarketValueBox, MarketValueCell } from "@/components/tm/market-value";
import { TMTable, TMPlayerRow, TMRumourRow } from "@/components/tm/data-table";

const KIND_LABEL: Record<AnswerCard["kind"], string> = {
  player: "Player",
  club: "Club",
  metric: "Metric",
  rumor: "Rumour",
};

export function PlayerCard({
  title,
  subtitle,
  value,
  meta,
  kind = "player",
}: Pick<AnswerCard, "title" | "subtitle" | "value" | "meta"> & {
  readonly kind?: AnswerCard["kind"];
}) {
  const metaItems = meta
    ? Object.entries(meta).map(([label, v]) => ({ label, value: v }))
    : [];
  // Three columns once there's enough detail keeps a full-width card balanced;
  // two columns stays readable when narrow.
  const metaColumns = metaItems.length >= 5 ? 3 : 2;
  return (
    <article className="flex min-w-0 flex-col overflow-hidden border border-[var(--tm-border)] bg-[var(--tm-box-bg)]">
      <div className="flex items-center justify-between gap-2 bg-[var(--tm-navy)] px-3 py-1.5">
        <span className="font-bold text-[10px] uppercase tracking-wide text-white/80">
          {KIND_LABEL[kind]}
        </span>
        {value ? (
          <span className="font-bold text-[13px] text-white tabular-nums">{value}</span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <h4 className="font-bold text-[16px] leading-tight tracking-tight text-[var(--tm-text)]">
          {title}
        </h4>
        {subtitle ? (
          <p className="mt-1 text-[12px] leading-snug text-[var(--tm-text-muted)]">{subtitle}</p>
        ) : null}
        {metaItems.length > 0 ? (
          <DataPointGrid
            className="mt-3 border-t border-[var(--tm-cell-border)] pt-3"
            columns={metaColumns}
            items={metaItems}
          />
        ) : null}
      </div>
    </article>
  );
}

export function ClubHeader({
  name,
  manager,
  value,
  meta,
}: {
  readonly name: string;
  readonly manager?: string;
  readonly value?: string;
  readonly meta?: Record<string, string>;
}) {
  return (
    <header className="border border-[var(--tm-border)] bg-[var(--tm-box-bg)]">
      <div className="flex flex-wrap items-stretch justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-col justify-center">
          <h3 className="font-bold text-2xl leading-tight tracking-tight text-[var(--tm-text)]">
            {name}
          </h3>
          {manager ? (
            <p className="mt-0.5 text-[12px] text-[var(--tm-text-muted)]">Manager: {manager}</p>
          ) : null}
        </div>
        {value ? <MarketValueBox caption="Total market value" value={value} /> : null}
      </div>
      {meta && Object.keys(meta).length > 0 ? (
        <div className="flex flex-wrap gap-px border-t border-[var(--tm-border)] bg-[var(--tm-border)]">
          {Object.entries(meta).map(([k, v]) => (
            <span
              key={k}
              className="flex-1 bg-[var(--tm-box-bg)] px-3 py-1.5 text-[11px] whitespace-nowrap"
            >
              <span className="text-[var(--tm-text-muted)] uppercase">{k}: </span>
              <span className="font-bold text-[var(--tm-text)]">{v}</span>
            </span>
          ))}
        </div>
      ) : null}
    </header>
  );
}

export function SquadTable({
  columns,
  rows,
  title,
}: {
  readonly columns: readonly string[];
  readonly rows: readonly (readonly (string | number | boolean | null)[])[];
  readonly title?: string;
}) {
  return <TMTable columns={columns} rows={rows} title={title} />;
}

export function RumourBoard({
  items,
}: {
  readonly items: readonly {
    player: string;
    from: string;
    to: string;
    probability: number;
    fee?: string;
  }[];
}) {
  return (
    <div className="border border-[var(--tm-border)] bg-[var(--tm-box-bg)]">
      {items.map((item, i) => (
        <TMRumourRow
          key={i}
          fee={item.fee}
          from={item.from}
          player={item.player}
          probability={item.probability}
          status={
            item.probability >= 70
              ? "advanced"
              : item.probability >= 40
                ? "concrete"
                : "speculative"
          }
          to={item.to}
        />
      ))}
    </div>
  );
}

export function MarketValueLeaderboard({
  entries,
}: {
  readonly entries: readonly { rank: number; name: string; club: string; value: string }[];
}) {
  return (
    <div className="border border-[var(--tm-border)] bg-[var(--tm-box-bg)]">
      {entries.map((e) => (
        <TMPlayerRow club={e.club} key={e.rank} name={e.name} rank={e.rank} value={e.value} />
      ))}
    </div>
  );
}

export function AnswerCards({ cards }: { readonly cards: readonly AnswerCard[] }) {
  if (cards.length === 0) return null;
  // Auto-fill columns with a sensible min width so a single card spans the full
  // width and multiple cards wrap into a grid — never clipped to "half" inside a
  // narrow canvas / report column.
  return (
    <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))]">
      {cards.map((card, i) => (
        <PlayerCard
          key={`${card.kind}-${card.title}-${i}`}
          kind={card.kind}
          meta={card.meta}
          subtitle={card.subtitle}
          title={card.title}
          value={card.value}
        />
      ))}
    </div>
  );
}

// Re-exported helper so callers that need a standalone market-value cell keep
// a single import surface.
export { MarketValueCell };
