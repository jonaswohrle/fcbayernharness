"use client";

/**
 * The json-render catalog + registry: the allowlist of UI components an agent
 * may compose by name in a declarative JSON spec, paired with the React element
 * each name maps to. The catalog half (descriptions + zod prop schemas) is the
 * contract the model targets; the registry half binds those names to the real
 * Transfermarkt components. New agent-renderable blocks must be registered in
 * BOTH halves. Currently only the chart path is wired through json-render
 * (`FootballChartJsonRenderer`); the rest are catalogued for future use.
 */
import { defineCatalog } from "@json-render/core";
import { JSONUIProvider, Renderer, defineRegistry } from "@json-render/react";
import { schema } from "@json-render/react/schema";
import { z } from "zod";
import { ChartRenderer } from "@/components/charts/chart-renderer";
import { MarketValueBox } from "@/components/tm/market-value";
import { PositionBadge } from "@/components/tm/position-badge";
import { TMPlayerRow, TMRumourRow, TMTable } from "@/components/tm/data-table";
import {
  ClubHeader,
  MarketValueLeaderboard,
  RumourBoard,
} from "@/components/football/football-cards";
import { FootballChartSpecSchema, type FootballChartSpec } from "@/lib/final-answer";

const TableCellSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

const footballCatalog = defineCatalog(schema, {
  actions: {},
  components: {
    FootballChart: {
      description: "A Recharts chart block for football analytics",
      props: z.object({
        chartId: z.string(),
        spec: FootballChartSpecSchema,
      }),
    },
    TMTable: {
      description:
        "Transfermarkt-style data table: navy bold uppercase header, compact rows, right-aligned numeric/market-value columns in link-blue.",
      props: z.object({
        columns: z.array(z.string()),
        rows: z.array(z.array(TableCellSchema)),
        title: z.string().optional(),
        headerTone: z.enum(["navy", "light"]).optional(),
      }),
    },
    TMMarketValueBox: {
      description:
        "The big bright-blue Transfermarkt market-value box for headline totals (white text on accent-blue).",
      props: z.object({
        label: z.string().optional(),
        value: z.string(),
        caption: z.string().optional(),
      }),
    },
    TMPlayerRow: {
      description:
        "A single Transfermarkt player row: rank, name, position badge, club/age, and a bold right-aligned market value with trend arrow.",
      props: z.object({
        rank: z.number().optional(),
        name: z.string(),
        position: z.string().optional(),
        club: z.string().optional(),
        age: z.union([z.string(), z.number()]).optional(),
        value: z.string().optional(),
        trend: z.enum(["up", "down", "none"]).optional(),
      }),
    },
    TMPositionBadge: {
      description:
        "Boxy uppercase Transfermarkt position/status badge (default position-blue #4384A8, white text).",
      props: z.object({
        label: z.string(),
        tone: z.enum(["position", "navy", "blue", "muted"]).optional(),
      }),
    },
    TMRumourRow: {
      description:
        "Compact Transfermarkt transfer-rumour row: probability chip, player, move, optional fee and a colour-coded status label.",
      props: z.object({
        player: z.string(),
        from: z.string(),
        to: z.string(),
        probability: z.number(),
        fee: z.string().optional(),
        status: z.enum(["speculative", "concrete", "advanced", "done"]).optional(),
      }),
    },
    TMClubHeader: {
      description:
        "Transfermarkt club header: club name, optional manager, a big market-value box and a strip of key/value facts (founded, stadium, squad size…).",
      props: z.object({
        name: z.string(),
        manager: z.string().optional(),
        value: z.string().optional(),
        meta: z.record(z.string(), z.string()).optional(),
      }),
    },
    TMRumourBoard: {
      description:
        "A stacked board of Transfermarkt transfer-rumour rows (player, move, probability, optional fee). Status is derived from probability.",
      props: z.object({
        items: z.array(
          z.object({
            player: z.string(),
            from: z.string(),
            to: z.string(),
            probability: z.number(),
            fee: z.string().optional(),
          }),
        ),
      }),
    },
    TMMarketValueLeaderboard: {
      description:
        "A ranked Transfermarkt market-value leaderboard: rank, player, club and a bold right-aligned market value.",
      props: z.object({
        entries: z.array(
          z.object({
            rank: z.number(),
            name: z.string(),
            club: z.string(),
            value: z.string(),
          }),
        ),
      }),
    },
  },
});

const { registry } = defineRegistry(footballCatalog, {
  actions: {},
  components: {
    FootballChart: ({ props }) => <ChartRenderer spec={props.spec} />,
    TMTable: ({ props }) => (
      <TMTable
        columns={props.columns}
        headerTone={props.headerTone}
        rows={props.rows}
        title={props.title}
      />
    ),
    TMMarketValueBox: ({ props }) => (
      <MarketValueBox caption={props.caption} label={props.label} value={props.value} />
    ),
    TMPlayerRow: ({ props }) => (
      <TMPlayerRow
        age={props.age}
        club={props.club}
        name={props.name}
        position={props.position}
        rank={props.rank}
        trend={props.trend}
        value={props.value}
      />
    ),
    TMPositionBadge: ({ props }) => <PositionBadge label={props.label} tone={props.tone} />,
    TMRumourRow: ({ props }) => (
      <TMRumourRow
        fee={props.fee}
        from={props.from}
        player={props.player}
        probability={props.probability}
        status={props.status}
        to={props.to}
      />
    ),
    TMClubHeader: ({ props }) => (
      <ClubHeader
        manager={props.manager}
        meta={props.meta}
        name={props.name}
        value={props.value}
      />
    ),
    TMRumourBoard: ({ props }) => <RumourBoard items={props.items} />,
    TMMarketValueLeaderboard: ({ props }) => (
      <MarketValueLeaderboard entries={props.entries} />
    ),
  },
});

export function createChartRenderSpec(chartId: string, spec: FootballChartSpec) {
  return {
    root: chartId,
    elements: {
      [chartId]: {
        type: "FootballChart",
        props: { chartId, spec },
      },
    },
  };
}

export function FootballChartJsonRenderer({
  chartId,
  spec,
}: {
  readonly chartId: string;
  readonly spec: FootballChartSpec;
}) {
  return (
    <JSONUIProvider registry={registry}>
      <Renderer registry={registry} spec={createChartRenderSpec(chartId, spec)} />
    </JSONUIProvider>
  );
}

export { footballCatalog, registry };
