import { ArticlePayloadSchema, type ArticlePayload } from "../../lib/artifacts.ts";
import {
  getHeadRevision,
  getRowById,
  insertRevision,
  type RevisionInput,
} from "./db-write.ts";
import {
  draftIdFromMessages,
  personaAllowsWriteTool,
  personaFromMessages,
  surfaceFromMessages,
  type AgentSurface,
} from "./persona-context.ts";

/**
 * Shared plumbing for the editorial edit tools (`create_article_revision` and
 * its sugar). Centralizes three things every tool needs:
 *
 * 1. Persona + surface gating — the tool only resolves for the Internal persona
 *    (writeTools subset), and auto-approves on the `workflow` surface (the human
 *    gate there is the durable workflow's suspension at the desk).
 * 2. Loading the current head payload to patch (sugar tools edit one field).
 * 3. Writing exactly one revision and returning a uniform, diff-friendly result
 *    the workflow's `runEditorialAgent` can scan for.
 */

interface ResolverContext {
  readonly messages: ReadonlyArray<{ readonly role: string; readonly content: unknown }>;
}

export interface EditorialGate {
  readonly allowed: boolean;
  readonly surface: AgentSurface;
  readonly contextDraftId: string | null;
}

/** Gate a tool to the Internal persona and read the active surface + draftId. */
export function editorialGate(ctx: ResolverContext, toolName: string): EditorialGate {
  const persona = personaFromMessages(ctx.messages);
  return {
    allowed: personaAllowsWriteTool(persona, toolName),
    surface: surfaceFromMessages(ctx.messages),
    contextDraftId: draftIdFromMessages(ctx.messages),
  };
}

/** Editorial writes need approval everywhere EXCEPT the durable workflow. */
export function needsApprovalForSurface(surface: AgentSurface): boolean {
  return surface !== "workflow";
}

export interface RevisionResult {
  readonly ok: true;
  readonly artifactId: string;
  readonly revisionId: string;
  readonly revNumber: number;
  readonly kind: "article";
  readonly title: string;
  readonly changeSummary: string;
  readonly message: string;
}

export interface RevisionError {
  readonly ok: false;
  readonly error: string;
}

/**
 * Load the current head ArticlePayload for a draft. Falls back to the
 * denormalized `article_drafts.payload` (the shell) when no revision exists
 * yet, and returns null when the draft is missing entirely.
 */
export async function loadHeadPayload(
  draftId: string,
): Promise<ArticlePayload | null> {
  const head = await getHeadRevision(draftId);
  if (head?.payload) {
    const parsed = ArticlePayloadSchema.safeParse(head.payload);
    if (parsed.success) return parsed.data;
  }
  const draft = await getRowById("article_drafts", draftId);
  if (!draft) return null;
  const parsed = ArticlePayloadSchema.safeParse(draft.payload);
  return parsed.success ? parsed.data : null;
}

/**
 * Validate the payload, write exactly one revision (advancing the draft head),
 * and return a uniform tool result. `basedOnRevisionId` defaults to the current
 * head so the revision graph is always connected.
 */
export async function writeRevision(args: {
  draftId: string;
  payload: ArticlePayload;
  author: RevisionInput["author"];
  changeSummary: string;
  feedbackId?: string | null;
  basedOnRevisionId?: string | null;
}): Promise<RevisionResult | RevisionError> {
  const parsed = ArticlePayloadSchema.safeParse(args.payload);
  if (!parsed.success) {
    return { ok: false, error: `Invalid article payload: ${parsed.error.message}` };
  }

  let basedOn = args.basedOnRevisionId ?? null;
  if (basedOn === null) {
    const head = await getHeadRevision(args.draftId);
    basedOn = head ? String(head.id) : null;
  }

  const rev = await insertRevision({
    draftId: args.draftId,
    payload: parsed.data as unknown as Record<string, unknown>,
    author: args.author,
    changeSummary: args.changeSummary,
    feedbackId: args.feedbackId ?? null,
    basedOnRevisionId: basedOn,
  });

  const revNumber = Number(rev.rev_number ?? 0);
  return {
    ok: true,
    artifactId: args.draftId,
    revisionId: String(rev.id),
    revNumber,
    kind: "article",
    title: parsed.data.headline,
    changeSummary: args.changeSummary,
    message: `Revision ${revNumber} written: ${args.changeSummary}`,
  };
}
