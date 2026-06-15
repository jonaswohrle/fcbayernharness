/**
 * Shared client-side view models for the Editorial Desk. These mirror the JSON
 * shapes returned by the `/api/editorial/*` routes (drafts list, single-draft
 * detail, revisions, feedback), so the desk components share one typed contract
 * with the API rather than re-deriving shapes per component.
 */
import type { ArticlePayload } from "@/lib/artifacts";
import type { EditorialPhase } from "@/lib/editorial";

/** Queue/feed row (matches GET /api/editorial/drafts). */
export interface DraftView {
  readonly id: string;
  readonly title: string;
  readonly phase: EditorialPhase;
  readonly draftStatus: string;
  readonly workflowStatus: string | null;
  readonly workflowId: string | null;
  readonly revCount: number;
  readonly sourceRumorId: string | null;
  readonly assignee: string | null;
  readonly publishedAt: string | null;
  readonly updatedAt: string | null;
  readonly payload: ArticlePayload;
}

export interface RevisionView {
  readonly id: string;
  readonly revNumber: number;
  readonly author: "agent" | "editor" | "system";
  readonly changeSummary: string | null;
  readonly feedbackId: string | null;
  readonly basedOnRevisionId: string | null;
  readonly createdAt: string | null;
  readonly payload: ArticlePayload;
}

export interface FeedbackView {
  readonly id: string;
  readonly role: "editor" | "agent" | "system";
  readonly kind: "change_request" | "agent_reply" | "note" | "decision";
  readonly body: string;
  readonly resultingRevisionId: string | null;
  readonly createdAt: string | null;
}

/** Full detail (matches GET /api/editorial/draft/[id]). */
export interface DraftDetail {
  readonly draft: {
    readonly id: string;
    readonly title: string;
    readonly phase: EditorialPhase;
    readonly draftStatus: string;
    readonly workflowStatus: string | null;
    readonly workflowId: string | null;
    readonly revCount: number;
    readonly headRevisionId: string | null;
    readonly sourceRumorId: string | null;
    readonly assignee: string | null;
    readonly publishedAt: string | null;
    readonly updatedAt: string | null;
    readonly payload: ArticlePayload;
  };
  readonly revisions: readonly RevisionView[];
  readonly feedback: readonly FeedbackView[];
}

export type ReaderTab = "read" | "edit" | "diff" | "history";
