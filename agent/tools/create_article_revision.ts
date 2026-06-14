import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { ArticlePayloadSchema } from "../../lib/artifacts.ts";
import {
  editorialGate,
  loadHeadPayload,
  needsApprovalForSurface,
  writeRevision,
} from "../lib/editorial-write.ts";

const TOOL = "create_article_revision";

const ArticleInputSchema = ArticlePayloadSchema.omit({ kind: true });
const ArticlePatchSchema = ArticleInputSchema.partial();

/**
 * `create_article_revision` — the canonical editorial edit tool.
 *
 * Writes exactly ONE immutable revision (full payload snapshot) and advances
 * the draft head. Accept either a complete `payload` (preferred for fresh
 * drafts) or a `patch` of changed fields (merged onto the current head).
 * Auto-approves on the durable workflow surface; HITL on the chat surface.
 */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, TOOL);
      if (!gate.allowed) return null;

      return defineTool({
        description:
          "Write one editorial revision of an article draft (full payload snapshot + change summary), advancing the draft head. Pass `payload` for a complete rewrite or `patch` for changed fields only.",
        needsApproval: () => needsApprovalForSurface(gate.surface),
        inputSchema: z.object({
          draftId: z
            .string()
            .uuid()
            .optional()
            .describe("Target draft id (defaults to the workflow's draft)."),
          payload: ArticleInputSchema.optional().describe(
            "Complete ArticlePayload (without `kind`).",
          ),
          patch: ArticlePatchSchema.optional().describe(
            "Partial fields to merge onto the current head revision.",
          ),
          changeSummary: z
            .string()
            .min(1)
            .max(400)
            .describe("Short, specific description of what changed and why."),
          feedbackId: z.string().uuid().optional(),
          basedOnRevisionId: z.string().uuid().optional(),
        }),
        async execute(input) {
          const draftId = input.draftId ?? gate.contextDraftId;
          if (!draftId) {
            return { ok: false, error: "No draftId provided and none in context." };
          }
          if (!input.payload && !input.patch) {
            return { ok: false, error: "Provide either `payload` or `patch`." };
          }

          let nextPayload;
          if (input.payload) {
            nextPayload = ArticlePayloadSchema.parse({ kind: "article", ...input.payload });
          } else {
            const head = await loadHeadPayload(draftId);
            if (!head) return { ok: false, error: "Draft not found." };
            nextPayload = ArticlePayloadSchema.parse({ ...head, ...input.patch });
          }

          return writeRevision({
            draftId,
            payload: nextPayload,
            author: "agent",
            changeSummary: input.changeSummary,
            feedbackId: input.feedbackId,
            basedOnRevisionId: input.basedOnRevisionId,
          });
        },
      });
    },
  },
});
