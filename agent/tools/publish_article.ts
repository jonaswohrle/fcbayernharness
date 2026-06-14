import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { resumeHook } from "workflow/api";
import { editorialHookToken } from "../../lib/editorial.ts";
import { findActiveEditorialWorkflow, getRowById, updateRow } from "../lib/db-write.ts";
import { personaAllowsWriteTool, personaFromMessages } from "../lib/persona-context.ts";

/**
 * `publish_article` — gated to the Internal persona at runtime.
 *
 * Editorial coherence (plan gap 5): when the draft has a still-running
 * editorial-review workflow, publishing is routed through `resumeHook(...,
 * { decision: "approve" })` so the durable workflow performs the publish step
 * (and the suspended run actually ends) instead of a parallel publish that
 * bypasses it. Chat-only drafts (no workflow) fall back to a direct publish.
 */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      if (!personaAllowsWriteTool(personaFromMessages(ctx.messages), "publish_article")) {
        return null;
      }
      return defineTool({
        description: `Publish an approved article draft to the published feed. If the draft is in an active editorial-review workflow, this resumes that workflow with an "approve" decision so it publishes durably. Requires user approval.`,
        needsApproval: () => true,
        inputSchema: z.object({
          draftId: z.string().uuid(),
          reviewer: z.string().optional(),
        }),
        async execute({ draftId, reviewer }) {
          const existing = await getRowById("article_drafts", draftId);
          if (!existing) return { ok: false, error: "Draft not found." };

          const workflow = await findActiveEditorialWorkflow(draftId);
          if (workflow) {
            try {
              const hook = await resumeHook(editorialHookToken(draftId), {
                decision: "approve" as const,
                reviewer: reviewer ?? "Internal desk",
              });
              return {
                ok: true,
                artifactId: draftId,
                kind: "article",
                status: "published",
                viaWorkflow: true,
                runId: hook.runId,
                title: existing.title,
                message: `Editorial workflow resumed — article approved and published.`,
              };
            } catch (error) {
              return {
                ok: false,
                error: `Could not resume the editorial workflow to publish this draft: ${
                  error instanceof Error ? error.message : String(error)
                }`,
              };
            }
          }

          // No active workflow → direct publish (chat-only draft).
          const row = await updateRow("article_drafts", draftId, {
            status: "published",
            published_at: new Date().toISOString(),
          });
          return {
            ok: true,
            artifactId: row.id,
            kind: "article",
            status: "published",
            viaWorkflow: false,
            title: row.title,
            publishedAt: row.published_at,
            message: `Article "${row.title}" published.`,
          };
        },
      });
    },
  },
});
