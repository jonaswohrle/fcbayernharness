/**
 * The structured contract for a finalized answer — the single payload shape the
 * `finalize_answer` tool emits and the web UI (canvas + chat) renders. Keeping
 * it in one schema means the agent side and the client side can never drift.
 *
 * There are two layers on purpose:
 *  - `FinalAnswerBaseInputSchema` is what the model fills in (optional arrays,
 *    so it isn't forced to send empty lists); and
 *  - `FinalAnswerPayloadSchema` is the normalized output, where those arrays
 *    default to `[]` and `success: true` is stamped, so consumers can render
 *    without null-checking every field.
 *
 * `semanticRefs`/`infra` are demo-only provenance (which YAML/MD files were read
 * and which infra ran) and are left empty in customer mode.
 */
import { z } from "zod";
import { FootballChartSpecSchema } from "../charts/chart-spec.ts";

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

export const FinalAnswerBaseInputSchema = z.object({
  answer: z.string().min(1).max(8_000),
  confidence: z.enum(["high", "medium", "low"]),
  keyObservations: z.array(z.string().min(1).max(1_000)).max(8).optional(),
  sql: z.string().min(1).max(50_000).optional(),
  charts: z.array(FootballChartSpecSchema).max(4).optional(),
  table: z
    .object({
      title: z.string().max(120).optional(),
      columns: z.array(z.string().min(1).max(80)).min(1).max(12),
      rows: z.array(z.array(TableCellSchema).max(12)).max(50),
    })
    .optional(),
  cards: z.array(CardSchema).max(8).optional(),
  semanticRefs: z.array(SemanticRefSchema).max(20).optional(),
  infra: z.array(InfraRefSchema).max(10).optional(),
});

export const FinalAnswerPayloadSchema = FinalAnswerBaseInputSchema.extend({
  success: z.literal(true),
  keyObservations: z.array(z.string()).max(8).default([]),
  charts: z.array(FootballChartSpecSchema).max(4).default([]),
  cards: z.array(CardSchema).max(8).default([]),
  semanticRefs: z.array(SemanticRefSchema).max(20).default([]),
  infra: z.array(InfraRefSchema).max(10).default([]),
});

export type FinalAnswerPayload = z.output<typeof FinalAnswerPayloadSchema>;
export type SemanticRef = z.output<typeof SemanticRefSchema>;
export type InfraRef = z.output<typeof InfraRefSchema>;
export type AnswerCard = z.output<typeof CardSchema>;

export function isFinalAnswerPayload(value: unknown): value is FinalAnswerPayload {
  return FinalAnswerPayloadSchema.safeParse(value).success;
}

export function buildFinalAnswerPayload(
  input: z.input<typeof FinalAnswerBaseInputSchema>,
): FinalAnswerPayload {
  return FinalAnswerPayloadSchema.parse({ success: true, ...input });
}
