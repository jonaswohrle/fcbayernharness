import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import {
  editorialGate,
  loadHeadPayload,
  needsApprovalForSurface,
  writeRevision,
} from "../lib/editorial-write.ts";

const TOOL = "set_headline";

/** `set_headline` — sugar: revise only the headline (and optional dek). */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, TOOL);
      if (!gate.allowed) return null;

      return defineTool({
        description: "Revise the article headline (one granular revision).",
        needsApproval: () => needsApprovalForSurface(gate.surface),
        inputSchema: z.object({
          draftId: z.string().uuid().optional(),
          headline: z.string().min(1).max(200),
          changeSummary: z.string().min(1).max(400).optional(),
          feedbackId: z.string().uuid().optional(),
        }),
        async execute(input) {
          const draftId = input.draftId ?? gate.contextDraftId;
          if (!draftId) return { ok: false, error: "No draftId in input or context." };
          const head = await loadHeadPayload(draftId);
          if (!head) return { ok: false, error: "Draft not found." };
          return writeRevision({
            draftId,
            payload: { ...head, headline: input.headline },
            author: "agent",
            changeSummary: input.changeSummary ?? `Reworked headline: "${input.headline}"`,
            feedbackId: input.feedbackId,
          });
        },
      });
    },
  },
});
