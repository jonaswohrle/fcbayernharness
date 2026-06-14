import { createHook, FatalError } from "workflow";
import {
  draftArticleFromRumor,
  draftInstruction,
  editorialHookToken,
  reviseInstruction,
  type ChangeRequestDecision,
  type ReviewDecision,
  type RumorRow,
} from "@/lib/editorial";
import { runEditorialAgent } from "@/lib/server/agent-client";
import {
  DEFAULT_OWNER,
  getRowById,
  insertRow,
  updateRow,
} from "@/lib/server/artifact-store";
import {
  getHeadRevision,
  insertFeedback,
  insertRevision,
  revisionExistsForFeedback,
} from "@/lib/server/editorial-revisions";

/**
 * Editorial review — a genuinely agentic durable Vercel Workflow (v2).
 *
 * rumour → draft *shell* → REAL agent writes the head revision (status
 * in_review) → SUSPEND awaiting review → on changes_requested: the REAL agent
 * interprets the editor's natural-language feedback into a new revision and
 * loops back → on approve: publish.
 *
 * The durable skeleton is unchanged from v1 (createHook + for-await
 * suspend/resume on token `editorial:<draftId>`, every side-effect in a
 * checkpointed `"use step"`). The unlock is that the draft/revise steps invoke
 * the Eve agent (`runEditorialAgent`) instead of a deterministic template. The
 * `await hook` suspension is the human gate; resume happens from
 * `app/api/editorial/review`.
 *
 * Resilience: an agent failure records a `system` feedback note and (for the
 * first draft) seeds a deterministic revision so there is always a head — it
 * never throws, so the run stays resumable. Only a missing rumour is fatal.
 */

type Phase = "drafting" | "in_review" | "revising" | "changes_requested" | "published";

export async function editorialReview(rumorId: string) {
  "use workflow";

  const { draftId, workflowId } = await createDraftStepAgentic(rumorId);

  using hook = createHook<ReviewDecision>({ token: editorialHookToken(draftId) });
  await setPhaseStep(draftId, workflowId, "in_review");

  let revisions = 0;
  for await (const decision of hook) {
    if (decision.decision === "approve") {
      await publishStep(draftId, workflowId, decision.reviewer);
      return { draftId, workflowId, status: "published" as const, revisions };
    }

    revisions += 1;
    await reviseStepAgentic(draftId, workflowId, decision);
    // Loop back: the revised draft awaits another editorial pass.
    await setPhaseStep(draftId, workflowId, "in_review");
  }

  return { draftId, workflowId, status: "ended" as const, revisions };
}

/**
 * Pre-create the draft shell + workflow row, then have the REAL agent write the
 * head revision from the rumour. Idempotent: if a head revision already exists
 * (step replay), the agent is not re-invoked.
 */
async function createDraftStepAgentic(
  rumorId: string,
): Promise<{ draftId: string; workflowId: string }> {
  "use step";

  const rumor = (await getRowById("transfer_rumors", rumorId)) as RumorRow | null;
  if (!rumor) {
    throw new FatalError(`Transfer rumour not found: ${rumorId}`);
  }

  const shell = draftArticleFromRumor({ ...rumor, id: rumorId });
  const draft = await insertRow("article_drafts", {
    anon_owner: DEFAULT_OWNER,
    title: shell.headline,
    payload: shell,
    status: "drafting",
    source_rumor_id: rumorId,
  });
  const draftId = String(draft.id);

  const wf = await insertRow("editorial_workflows", {
    draft_id: draftId,
    rumor_id: rumorId,
    status: "drafting",
    resume_token: editorialHookToken(draftId),
  });
  const workflowId = String(wf.id);

  const existingHead = await getHeadRevision(draftId);
  if (!existingHead) {
    const agentResult = await runEditorialAgent({
      draftId,
      instruction: draftInstruction({ ...rumor, id: rumorId }, draftId),
    });

    if (agentResult.ok) {
      await insertFeedback({
        draftId,
        role: "agent",
        kind: "agent_reply",
        body: agentResult.changeSummary ?? agentResult.message ?? "Drafted the article.",
        resultingRevisionId: agentResult.revisionId ?? null,
      });
    } else {
      // Agent failed — seed a deterministic head so the desk has content and
      // the run stays publishable, and surface the failure in the thread.
      await insertRevision({
        draftId,
        payload: shell as unknown as Record<string, unknown>,
        author: "system",
        changeSummary: "Seeded deterministic draft (automated drafting failed).",
      });
      await insertFeedback({
        draftId,
        role: "system",
        kind: "note",
        body: `Automated drafting failed: ${agentResult.error ?? "unknown error"}. A deterministic draft was seeded instead.`,
      });
    }
  }

  return { draftId, workflowId };
}

/**
 * Apply an editor's natural-language change request via the REAL agent.
 * Idempotent on `feedbackId`: if a revision already exists for this feedback
 * (a duplicate resume), the agent is not re-invoked.
 */
async function reviseStepAgentic(
  draftId: string,
  workflowId: string,
  decision: ChangeRequestDecision,
): Promise<void> {
  "use step";

  if (decision.feedbackId && (await revisionExistsForFeedback(decision.feedbackId))) {
    return;
  }

  await setPhase(draftId, workflowId, "revising");

  const agentResult = await runEditorialAgent({
    draftId,
    instruction: reviseInstruction(decision.feedback, draftId, decision.feedbackId),
    feedbackId: decision.feedbackId,
  });

  if (agentResult.ok) {
    await insertFeedback({
      draftId,
      role: "agent",
      kind: "agent_reply",
      body: agentResult.changeSummary ?? agentResult.message ?? "Revised the draft.",
      resultingRevisionId: agentResult.revisionId ?? null,
    });
  } else {
    // Non-fatal: record the failure and loop back so the editor can retry.
    await insertFeedback({
      draftId,
      role: "system",
      kind: "note",
      body: `Automated revision failed: ${agentResult.error ?? "unknown error"}. The draft is unchanged — please try rephrasing the request.`,
    });
  }
}

async function publishStep(
  draftId: string,
  workflowId: string,
  reviewer?: string,
): Promise<void> {
  "use step";

  await updateRow("article_drafts", draftId, {
    status: "published",
    published_at: new Date().toISOString(),
    ...(reviewer ? { assignee: reviewer } : {}),
  });
  await updateRow("editorial_workflows", workflowId, {
    status: "published",
    review_decision: "approve",
  });
  await insertFeedback({
    draftId,
    role: "system",
    kind: "decision",
    body: reviewer ? `Approved & published by ${reviewer}.` : "Approved & published.",
  });
}

/** Phase → (draft status, workflow status) mapping, as a checkpointed step. */
async function setPhaseStep(
  draftId: string,
  workflowId: string,
  phase: Phase,
): Promise<void> {
  "use step";
  await setPhase(draftId, workflowId, phase);
}

/** Inline phase setter reused inside multi-write steps. */
async function setPhase(
  draftId: string,
  workflowId: string,
  phase: Phase,
): Promise<void> {
  const map: Record<Phase, { draft: string; workflow: string }> = {
    drafting: { draft: "drafting", workflow: "drafting" },
    in_review: { draft: "in_review", workflow: "awaiting_review" },
    revising: { draft: "revising", workflow: "revising" },
    changes_requested: { draft: "changes_requested", workflow: "changes_requested" },
    published: { draft: "published", workflow: "published" },
  };
  const target = map[phase];
  await updateRow("article_drafts", draftId, { status: target.draft });
  await updateRow("editorial_workflows", workflowId, { status: target.workflow });
}
