import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { ArticlePayloadSchema } from "../../lib/artifacts.ts";
import { DEFAULT_OWNER, insertRevision, insertRow } from "../lib/db-write.ts";
import { editorialGate, needsApprovalForSurface } from "../lib/editorial-write.ts";

/**
 * `create_article_draft` — gated to the Internal persona at runtime.
 *
 * Creates a brand-new draft row (status in_review) and writes revision 1 as
 * its head. In the durable workflow the draft shell already exists, so the
 * agent uses `create_article_revision` instead; this tool is the chat-surface
 * entry point for an editor asking the agent to draft something from scratch.
 */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, "create_article_draft");
      if (!gate.allowed) return null;

      return defineTool({
        description: `Create an article draft for editorial review (status in_review) and record it as revision 1.`,
        needsApproval: () => needsApprovalForSurface(gate.surface),
        inputSchema: ArticlePayloadSchema.omit({ kind: true }).extend({
          sourceRumorId: z.string().optional().describe("transfer_rumors.id if sourced from a rumor"),
          assignee: z.string().optional(),
          changeSummary: z.string().max(400).optional(),
        }),
        async execute(input) {
          const { sourceRumorId, assignee, changeSummary, ...article } = input;
          const parsed = ArticlePayloadSchema.parse({ kind: "article", ...article });

          const row = await insertRow("article_drafts", {
            anon_owner: DEFAULT_OWNER,
            title: parsed.headline,
            payload: parsed,
            status: "in_review",
            source_rumor_id: sourceRumorId ?? null,
            assignee: assignee ?? null,
          });
          const draftId = String(row.id);

          const rev = await insertRevision({
            draftId,
            payload: parsed as unknown as Record<string, unknown>,
            author: "agent",
            changeSummary: changeSummary ?? "Initial draft",
          });

          return {
            ok: true,
            artifactId: draftId,
            revisionId: String(rev.id),
            revNumber: Number(rev.rev_number ?? 1),
            kind: "article",
            status: "in_review",
            title: parsed.headline,
            message: `Article draft "${parsed.headline}" created and queued for review.`,
          };
        },
      });
    },
  },
});
