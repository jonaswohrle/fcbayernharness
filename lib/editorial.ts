import { z } from "zod";
import { ArticlePayloadSchema, type ArticlePayload } from "./artifacts";

/**
 * Shared editorial-review contract used by both the durable workflow
 * (`workflows/editorial-review.ts`) and the API routes that drive it
 * (`app/api/editorial/*`). Keeping the schema, hook token, and the
 * natural-language instruction builders here means the workflow body, the
 * resume route, and the agent prompts can never drift apart.
 *
 * Editorial v2 is genuinely agentic: the workflow steps invoke the real Eve
 * agent (see `lib/server/agent-client.ts`). A "request changes" carries
 * free-form editor feedback plus the `feedbackId` of the persisted
 * `editorial_feedback` row, and the agent interprets that prose into minimal,
 * diffable revisions.
 */

export const ReviewDecisionSchema = z.discriminatedUnion("decision", [
  z.object({
    decision: z.literal("approve"),
    reviewer: z.string().max(120).optional(),
  }),
  z.object({
    decision: z.literal("changes_requested"),
    reviewer: z.string().max(120).optional(),
    /** Natural-language editor feedback the agent reads and acts on. */
    feedback: z.string().min(1).max(4000),
    /** Id of the persisted `editorial_feedback` row (idempotency anchor). */
    feedbackId: z.string().uuid().optional(),
  }),
]);

export type ReviewDecision = z.infer<typeof ReviewDecisionSchema>;
export type ChangeRequestDecision = Extract<
  ReviewDecision,
  { decision: "changes_requested" }
>;

/** Deterministic hook token so the review route can resume the right run. */
export function editorialHookToken(draftId: string): string {
  return `editorial:${draftId}`;
}

/**
 * Canonical desk phase derived from the workflow status (authoritative) with a
 * fallback to the draft's own status. Keeps the API and the UI in lockstep on
 * how a draft is bucketed/coloured.
 */
export type EditorialPhase =
  | "drafting"
  | "awaiting_review"
  | "revising"
  | "changes_requested"
  | "approved"
  | "published"
  | "unknown";

export function editorialPhase(
  workflowStatus?: string | null,
  draftStatus?: string | null,
): EditorialPhase {
  switch (workflowStatus) {
    case "drafting":
      return "drafting";
    case "awaiting_review":
    case "in_review":
      return "awaiting_review";
    case "revising":
      return "revising";
    case "changes_requested":
      return "changes_requested";
    case "approved":
      return "approved";
    case "published":
      return "published";
    default:
      break;
  }
  switch (draftStatus) {
    case "drafting":
      return "drafting";
    case "in_review":
      return "awaiting_review";
    case "revising":
      return "revising";
    case "changes_requested":
      return "changes_requested";
    case "approved":
      return "approved";
    case "published":
      return "published";
    default:
      return "unknown";
  }
}

export interface PhaseMeta {
  readonly label: string;
  /** Whether the agent is actively working in this phase (UI pulse). */
  readonly working: boolean;
  /** Whether this phase is awaiting an editor decision. */
  readonly awaitingReview: boolean;
  /** Terminal published state. */
  readonly published: boolean;
}

export const PHASE_META: Record<EditorialPhase, PhaseMeta> = {
  drafting: { label: "Drafting", working: true, awaitingReview: false, published: false },
  awaiting_review: { label: "Awaiting review", working: false, awaitingReview: true, published: false },
  revising: { label: "Revising", working: true, awaitingReview: false, published: false },
  changes_requested: { label: "Changes requested", working: false, awaitingReview: false, published: false },
  approved: { label: "Approved", working: false, awaitingReview: false, published: false },
  published: { label: "Published", working: false, awaitingReview: false, published: true },
  unknown: { label: "Draft", working: false, awaitingReview: false, published: false },
};

/** Minimal shape of a transfer_rumors row the drafter reads. */
export interface RumorRow {
  readonly id: string;
  readonly player_name?: string | null;
  readonly current_club?: string | null;
  readonly linked_club?: string | null;
  readonly player_id?: string | null;
  readonly current_club_id?: string | null;
  readonly type?: string | null;
  readonly fee_estimate_eur?: number | string | null;
  readonly probability_pct?: number | null;
  readonly status?: string | null;
  readonly source?: string | null;
  readonly summary?: string | null;
}

export function formatFee(eur: number | string | null | undefined): string | null {
  if (eur == null) return null;
  const n = typeof eur === "string" ? Number(eur) : eur;
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n >= 1_000_000) return `€${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (n >= 1_000) return `€${Math.round(n / 1_000)}k`;
  return `€${n}`;
}

/**
 * Build a deterministic "house-style" ArticlePayload from a transfer rumour
 * row. In v2 this seeds the draft *shell* (so the desk shows content the
 * instant a rumour lands and the run stays resilient if the agent errors); the
 * agent then produces the real, polished head revision via
 * `create_article_revision`.
 */
export function draftArticleFromRumor(rumor: RumorRow): ArticlePayload {
  const player = rumor.player_name ?? "A Bundesliga player";
  const from = rumor.current_club ?? "their current club";
  const to = rumor.linked_club ?? "an interested club";
  const prob = typeof rumor.probability_pct === "number" ? rumor.probability_pct : null;
  const fee = formatFee(rumor.fee_estimate_eur);
  const status = rumor.status ?? rumor.type ?? "rumour";

  const headline =
    prob != null && prob >= 60
      ? `${player} closing in on ${to} move`
      : `${player} linked with ${to}`;

  const dek =
    `${from} ${prob != null ? `· ${prob}% likelihood` : ""}${fee ? ` · ${fee} fee` : ""}`.trim();

  const lede =
    rumor.summary ??
    `${player} of ${from} has been linked with a move to ${to}. The story is currently rated ${status}${prob != null ? ` at ${prob}% likelihood` : ""}.`;

  const keyFacts = [
    `Player: ${player}`,
    `Current club: ${from}`,
    `Linked club: ${to}`,
    prob != null ? `Probability: ${prob}%` : "Probability: unreported",
    fee ? `Estimated fee: ${fee}` : "Fee: undisclosed",
    `Status: ${status}`,
    rumor.source ? `Source: ${rumor.source}` : "Source: internal database",
  ];

  const body = [
    lede,
    "",
    `According to our transfer database, the move is currently classified as "${status}".${
      fee ? ` The estimated fee sits around ${fee}.` : ""
    }`,
    "",
    prob != null
      ? prob >= 60
        ? "Internal modelling rates this as one of the more credible links of the window — a deal worth tracking closely."
        : prob >= 40
          ? "Internal modelling treats this as a live but unconfirmed link; worth monitoring as the window develops."
          : "Internal modelling treats this as speculative for now; included for completeness rather than conviction."
      : "No probability estimate is attached to this link yet.",
    "",
    "This draft was generated from a structured rumour record and is queued for editorial review before publication.",
  ].join("\n");

  return ArticlePayloadSchema.parse({
    kind: "article",
    headline,
    dek: dek.length > 0 ? dek : undefined,
    lede,
    body,
    sections: [],
    keyFacts,
    relatedPlayerIds: rumor.player_id ? [rumor.player_id] : [],
    relatedClubIds: [rumor.current_club_id].filter((x): x is string => Boolean(x)),
    charts: [],
    cards: [],
  });
}

/**
 * Natural-language instruction the workflow hands the agent to write the very
 * first head revision for a freshly-created draft shell. The agent reads it,
 * (optionally) queries the database for more colour, and calls
 * `create_article_revision` for `draftId`.
 */
export function draftInstruction(rumor: RumorRow, draftId: string): string {
  const facts = JSON.stringify(
    {
      player: rumor.player_name,
      currentClub: rumor.current_club,
      linkedClub: rumor.linked_club,
      type: rumor.type,
      feeEstimateEur: rumor.fee_estimate_eur,
      probabilityPct: rumor.probability_pct,
      status: rumor.status,
      source: rumor.source,
      summary: rumor.summary,
      playerId: rumor.player_id,
      currentClubId: rumor.current_club_id,
    },
    null,
    2,
  );

  return [
    `You are the Internal editorial desk's drafting agent. A new transfer rumour just landed and an empty draft shell has been created for it.`,
    ``,
    `Draft id: ${draftId}`,
    `Rumour id: ${rumor.id}`,
    ``,
    `Rumour facts (from transfer_rumors):`,
    facts,
    ``,
    `Write a tight, Transfermarkt-style news article for this rumour: a sharp factual headline, a one-line dek, a strong lede, and a 2–4 paragraph body grounded ONLY in the facts above (do not invent quotes or unverified detail). Include a key-facts list. You may run a read-only query for extra context (player age, market value, club) if it sharpens the piece.`,
    ``,
    `When the article is ready, call \`create_article_revision\` with { draftId: "${draftId}", payload: <full ArticlePayload>, changeSummary: "Initial draft from rumour" }. Write exactly ONE revision. Do not ask for approval — this is an automated drafting run.`,
  ].join("\n");
}

/**
 * Natural-language instruction the workflow hands the agent when an editor
 * requests changes. The agent reads the current head revision, interprets the
 * feedback, and applies the *minimal* granular edits needed.
 */
export function reviseInstruction(
  feedback: string,
  draftId: string,
  feedbackId?: string,
): string {
  return [
    `You are the Internal editorial desk's revising agent. An editor reviewed the current draft and requested changes.`,
    ``,
    `Draft id: ${draftId}`,
    `${feedbackId ? `Feedback id: ${feedbackId}` : "Feedback id: (none provided)"}`,
    ``,
    `Editor feedback:`,
    `"""`,
    feedback.trim(),
    `"""`,
    ``,
    `Read the current head revision of draft ${draftId} (call \`list_article_revisions\` to fetch it), then make the SMALLEST set of edits that fully satisfy the feedback. Prefer the granular sugar tools — \`set_headline\`, \`set_dek\`, \`revise_text\`, \`add_pull_quote\`, \`add_source\` — or a single \`create_article_revision\` carrying the full revised payload. ${feedbackId ? `Always pass feedbackId: "${feedbackId}" so the new revision is linked to this request.` : ""} Write a clear, specific changeSummary describing what you changed and why. Do not ask for approval — this is an automated revision run.`,
  ].join("\n");
}
