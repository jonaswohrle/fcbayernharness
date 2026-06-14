import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { listRevisions } from "../lib/db-write.ts";
import { editorialGate, loadHeadPayload } from "../lib/editorial-write.ts";

const TOOL = "list_article_revisions";

/**
 * `list_article_revisions` — read the revision ledger + current head payload
 * for a draft. Used by the revising agent to ground its edits in what already
 * exists. Read-only: never requires approval.
 */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, TOOL);
      if (!gate.allowed) return null;

      return defineTool({
        description:
          "List all revisions of an article draft (rev number, author, change summary, time) plus the current head payload.",
        needsApproval: () => false,
        inputSchema: z.object({
          draftId: z.string().uuid().optional(),
        }),
        async execute(input) {
          const draftId = input.draftId ?? gate.contextDraftId;
          if (!draftId) return { ok: false, error: "No draftId in input or context." };
          const [revisions, head] = await Promise.all([
            listRevisions(draftId),
            loadHeadPayload(draftId),
          ]);
          return {
            ok: true,
            draftId,
            head,
            revisions: revisions.map((r) => ({
              id: r.id,
              revNumber: r.rev_number,
              author: r.author,
              changeSummary: r.change_summary,
              feedbackId: r.feedback_id,
              createdAt: r.created_at,
            })),
          };
        },
      });
    },
  },
});
