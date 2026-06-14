import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { resumeHook } from "workflow/api";
import { editorialHookToken } from "../../lib/editorial.ts";
import {
  findActiveEditorialWorkflow,
  insertFeedback,
} from "../lib/db-write.ts";
import {
  editorialGate,
  loadHeadPayload,
  needsApprovalForSurface,
  writeRevision,
} from "../lib/editorial-write.ts";

/**
 * `update_article_draft` — gated to the Internal persona at runtime.
 *
 * Editorial coherence: when the draft has a still-running editorial-review
 * workflow, an update is routed through the durable loop. We persist the
 * editor's request as an `editorial_feedback` row, then
 * `resumeHook(..., { decision: "changes_requested", feedback, feedbackId })`
 * so the workflow's revising agent applies the change and loops back — never a
 * parallel write that leaves the suspended run parked. Chat-only drafts (no
 * workflow) fall back to writing a revision directly via
 * `create_article_revision`'s shared helper.
 */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, "update_article_draft");
      if (!gate.allowed) return null;

      return defineTool({
        description: `Revise an article draft. If it is in an active editorial-review workflow, this records change-request feedback and resumes the workflow so the agent revises it. Otherwise writes a revision directly.`,
        needsApproval: () => needsApprovalForSurface(gate.surface),
        inputSchema: z.object({
          draftId: z.string().uuid(),
          feedback: z
            .string()
            .max(4000)
            .optional()
            .describe("Natural-language change request for the revising agent."),
          headline: z.string().min(1).max(200).optional(),
          dek: z.string().max(500).optional(),
          lede: z.string().min(1).max(2000).optional(),
          body: z.string().min(1).max(20000).optional(),
          changeSummary: z.string().max(400).optional(),
        }),
        async execute(input) {
          const patch = {
            ...(input.headline ? { headline: input.headline } : {}),
            ...(input.dek !== undefined ? { dek: input.dek } : {}),
            ...(input.lede ? { lede: input.lede } : {}),
            ...(input.body ? { body: input.body } : {}),
          };
          const hasPatch = Object.keys(patch).length > 0;

          const workflow = await findActiveEditorialWorkflow(input.draftId);
          if (workflow) {
            const feedbackBody =
              input.feedback ??
              (hasPatch
                ? `Apply these edits: ${JSON.stringify(patch)}`
                : "Please revise this draft.");
            try {
              const fb = await insertFeedback({
                draftId: input.draftId,
                role: "editor",
                kind: "change_request",
                body: feedbackBody,
              });
              const hook = await resumeHook(editorialHookToken(input.draftId), {
                decision: "changes_requested" as const,
                reviewer: "Internal desk",
                feedback: feedbackBody,
                feedbackId: String(fb.id),
              });
              return {
                ok: true,
                artifactId: input.draftId,
                kind: "article",
                viaWorkflow: true,
                runId: hook.runId,
                feedbackId: String(fb.id),
                message: `Editorial workflow resumed — changes requested, agent revising.`,
              };
            } catch (error) {
              return {
                ok: false,
                error: `Could not resume the editorial workflow for this draft: ${
                  error instanceof Error ? error.message : String(error)
                }`,
              };
            }
          }

          // No active workflow → write a revision directly (chat-only draft).
          const head = await loadHeadPayload(input.draftId);
          if (!head) return { ok: false, error: "Draft not found." };
          if (!hasPatch) {
            return { ok: false, error: "No edits provided for a chat-only draft." };
          }
          return writeRevision({
            draftId: input.draftId,
            payload: { ...head, ...patch },
            author: "agent",
            changeSummary: input.changeSummary ?? "Revised from the editorial chat",
          });
        },
      });
    },
  },
});
