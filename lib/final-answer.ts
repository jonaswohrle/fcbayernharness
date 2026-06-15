/**
 * Client-side mirror of the finalized-answer contract plus the display
 * formatters the UI uses to render it. The schema here is intentionally the
 * permissive *reader* twin of the agent's authoring schema in
 * `agent/lib/reporting/final-answer-payload.ts`: the agent side enforces tight
 * authoring limits, while this side parses whatever streamed back and fills
 * defaults so the canvas/chat can render without null checks. Keep the two
 * field sets in sync — they describe the same payload from both ends of the wire.
 */
import { z } from "zod";

export const ChartCellValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
export const ChartDatumSchema = z.record(z.string(), ChartCellValueSchema);

export const ChartValueFormatSchema = z.union([
  z.enum(["number", "compact", "currency", "percent", "millions"]),
  z.object({
    style: z.enum(["decimal", "currency", "percent"]).optional(),
    currency: z.string().min(3).max(3).optional(),
    maximumFractionDigits: z.number().int().min(0).max(8).optional(),
  }),
]);

export const FootballChartSpecSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  type: z.enum(["bar", "column", "line", "area", "pie", "radar", "scatter"]),
  title: z.string().min(1).max(180),
  subtitle: z.string().min(1).max(500).optional(),
  data: z.array(ChartDatumSchema).min(1).max(100),
  xKey: z.string().min(1).max(80),
  yKey: z.string().min(1).max(80).optional(),
  seriesKey: z.string().min(1).max(80).optional(),
  color: z.string().min(1).max(80).optional(),
  horizontal: z.boolean().optional(),
  stacked: z.boolean().optional(),
  height: z.number().int().min(180).max(600).optional(),
  valueFormat: ChartValueFormatSchema.optional(),
  showTooltip: z.boolean().optional(),
  showLabels: z.boolean().optional(),
});

export type FootballChartSpec = z.infer<typeof FootballChartSpecSchema>;

export const SemanticRefSchema = z.object({
  path: z.string().min(1).max(200),
  reason: z.string().min(1).max(500),
});

export const InfraRefSchema = z.object({
  component: z.string().min(1).max(120),
  detail: z.string().min(1).max(500),
  icon: z.enum(["gateway", "eve", "sandbox", "supabase", "other"]).optional(),
});

export const TableCellSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const CardSchema = z.object({
  kind: z.enum(["player", "club", "metric", "rumor"]),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(200).optional(),
  value: z.string().max(80).optional(),
  meta: z.record(z.string(), z.string()).optional(),
  imageUrl: z.string().url().optional(),
});

export const FinalAnswerPayloadSchema = z.object({
  success: z.literal(true),
  answer: z.string(),
  confidence: z.enum(["high", "medium", "low"]),
  keyObservations: z.array(z.string()).default([]),
  sql: z.string().optional().nullable(),
  charts: z.array(FootballChartSpecSchema).default([]),
  table: z
    .object({
      title: z.string().optional(),
      columns: z.array(z.string()),
      rows: z.array(z.array(TableCellSchema)),
    })
    .optional()
    .nullable(),
  cards: z.array(CardSchema).default([]),
  semanticRefs: z.array(SemanticRefSchema).default([]),
  infra: z.array(InfraRefSchema).default([]),
});

export type FinalAnswerPayload = z.infer<typeof FinalAnswerPayloadSchema>;
export type SemanticRef = z.infer<typeof SemanticRefSchema>;
export type InfraRef = z.infer<typeof InfraRefSchema>;
export type AnswerCard = z.infer<typeof CardSchema>;

/**
 * Pull a final-answer payload out of a `finalize_answer` tool result. The tool
 * wraps the payload as `{ ok: true, ...payload }`, but we also accept a bare
 * payload so callers can pass either the tool output or an already-unwrapped
 * object. Returns null when the shape doesn't validate.
 */
export function getFinalAnswer(output: unknown): FinalAnswerPayload | null {
  if (!output || typeof output !== "object") return null;
  const obj = output as Record<string, unknown>;
  if (obj.ok === true && "answer" in obj) {
    const parsed = FinalAnswerPayloadSchema.safeParse(obj);
    if (parsed.success) return parsed.data;
  }
  const parsed = FinalAnswerPayloadSchema.safeParse(output);
  return parsed.success ? parsed.data : null;
}

export function formatCell(value: unknown, format?: FootballChartSpec["valueFormat"]): string {
  if (value == null) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value !== "number") return String(value);
  if (format === "millions") {
    // Accept both raw euros (e.g. 45_000_000) and values already expressed in
    // millions (e.g. 45). Anything below 10k is treated as already-in-millions
    // so axis ticks read "€45m" instead of collapsing to "€0.00m".
    const millions = Math.abs(value) >= 10_000 ? value / 1_000_000 : value;
    const digits = Math.abs(millions) >= 100 || Number.isInteger(millions) ? 0 : 1;
    return `€${millions.toFixed(digits)}m`;
  }
  if (format === "percent") return `${value}%`;
  if (typeof format === "object" && format?.style === "currency") {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: format.currency ?? "EUR",
      maximumFractionDigits: format.maximumFractionDigits ?? 0,
    }).format(value);
  }
  return new Intl.NumberFormat("de-DE").format(value);
}

export function formatMarketValue(eur: number): string {
  if (eur >= 1_000_000) return `€${(eur / 1_000_000).toFixed(2)}m`;
  if (eur >= 1_000) return `€${Math.round(eur / 1_000)}k`;
  return `€${eur}`;
}
