import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import {
  editorialGate,
  loadHeadPayload,
  needsApprovalForSurface,
  writeRevision,
} from "../lib/editorial-write.ts";

const TOOL = "set_dek";

/** `set_dek` — sugar: revise only the standfirst/dek line. */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, TOOL);
      if (!gate.allowed) return null;

      return defineTool({
        description: "Revise the article dek / standfirst (one granular revision).",
        needsApproval: () => needsApprovalForSurface(gate.surface),
        inputSchema: z.object({
          draftId: z.string().uuid().optional(),
          dek: z.string().max(500),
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
            payload: { ...head, dek: input.dek || undefined },
            author: "agent",
            changeSummary: input.changeSummary ?? "Reworked dek",
            feedbackId: input.feedbackId,
          });
        },
      });
    },
  },
});
