/**
 * Canonical schemas for the four saveable artifact kinds — report, article,
 * watchlist, digest. This is the shared shape contract spanning the whole
 * lifecycle: the agent write tools author against it, Supabase stores the parsed
 * payload as `jsonb`, the API validates on the way out, and the canvas/library
 * render from it. One discriminated union (`ArtifactPayloadSchema`, keyed on
 * `kind`) lets every consumer narrow safely.
 */
import { z } from "zod";
import {
  CardSchema,
  FinalAnswerPayloadSchema,
  FootballChartSpecSchema,
} from "./final-answer";

export const ArtifactKindSchema = z.enum(["report", "article", "watchlist", "digest"]);
export type ArtifactKind = z.infer<typeof ArtifactKindSchema>;

export const ArticleStatusSchema = z.enum([
  "draft",
  "in_review",
  "changes_requested",
  "published",
]);
export type ArticleStatus = z.infer<typeof ArticleStatusSchema>;

export const ReportSectionSchema = z.object({
  heading: z.string().min(1).max(200),
  body: z.string().min(1).max(8000),
});

export const ReportPayloadSchema = z.object({
  kind: z.literal("report"),
  title: z.string().min(1).max(200),
  summary: z.string().min(1).max(2000),
  sections: z.array(ReportSectionSchema).min(1).max(20),
  charts: z.array(FootballChartSpecSchema).default([]),
  cards: z.array(CardSchema).default([]),
  playerIds: z.array(z.string()).default([]),
  clubIds: z.array(z.string()).default([]),
});

export const ArticlePayloadSchema = z.object({
  kind: z.literal("article"),
  headline: z.string().min(1).max(200),
  dek: z.string().max(500).optional(),
  lede: z.string().min(1).max(2000),
  body: z.string().min(1).max(20000),
  sections: z
    .array(z.object({ heading: z.string(), content: z.string() }))
    .default([]),
  keyFacts: z.array(z.string()).default([]),
  relatedPlayerIds: z.array(z.string()).default([]),
  relatedClubIds: z.array(z.string()).default([]),
  charts: z.array(FootballChartSpecSchema).default([]),
  cards: z.array(CardSchema).default([]),
});

export const WatchlistEntrySchema = z.object({
  playerId: z.string().optional(),
  playerName: z.string().min(1),
  clubName: z.string().optional(),
  position: z.string().optional(),
  marketValueEur: z.number().optional(),
  notes: z.string().optional(),
});

export const WatchlistPayloadSchema = z.object({
  kind: z.literal("watchlist"),
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  entries: z.array(WatchlistEntrySchema).min(1).max(50),
});

export const DigestItemSchema = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  probabilityPct: z.number().int().min(0).max(100).optional(),
  playerName: z.string().optional(),
  linkedClub: z.string().optional(),
  sourceRumorId: z.string().optional(),
});

export const DigestPayloadSchema = z.object({
  kind: z.literal("digest"),
  title: z.string().min(1).max(200),
  periodLabel: z.string().max(100).optional(),
  intro: z.string().max(2000).optional(),
  items: z.array(DigestItemSchema).min(1).max(30),
});

export const ArtifactPayloadSchema = z.discriminatedUnion("kind", [
  ReportPayloadSchema,
  ArticlePayloadSchema,
  WatchlistPayloadSchema,
  DigestPayloadSchema,
]);

export type ReportPayload = z.infer<typeof ReportPayloadSchema>;
export type ArticlePayload = z.infer<typeof ArticlePayloadSchema>;
export type WatchlistPayload = z.infer<typeof WatchlistPayloadSchema>;
export type DigestPayload = z.infer<typeof DigestPayloadSchema>;
export type ArtifactPayload = z.infer<typeof ArtifactPayloadSchema>;

export interface SavedArtifact {
  readonly id: string;
  readonly kind: ArtifactKind;
  readonly title: string;
  readonly payload: ArtifactPayload;
  readonly status?: ArticleStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/**
 * Coerce a stored `payload` column into an object before schema parsing. New
 * rows are stored as real `jsonb` (objects), but this tolerates any string
 * value (e.g. legacy double-encoded rows) so readers never silently drop them.
 */
export function coercePayload(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function artifactKindFromPayload(payload: ArtifactPayload): ArtifactKind {
  return payload.kind;
}

export function titleFromPayload(payload: ArtifactPayload): string {
  if (payload.kind === "article") return payload.headline;
  return payload.title;
}

/** Re-export final answer pieces useful inside artifacts */
export { FinalAnswerPayloadSchema };
