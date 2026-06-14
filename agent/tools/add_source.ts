import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import {
  editorialGate,
  loadHeadPayload,
  needsApprovalForSurface,
  writeRevision,
} from "../lib/editorial-write.ts";

const TOOL = "add_source";

/** `add_source` — sugar: append an attributed source to the key-facts list. */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, TOOL);
      if (!gate.allowed) return null;

      return defineTool({
        description: "Add an attributed source line to the article's key facts.",
        needsApproval: () => needsApprovalForSurface(gate.surface),
        inputSchema: z.object({
          draftId: z.string().uuid().optional(),
          source: z.string().min(1).max(300),
          changeSummary: z.string().min(1).max(400).optional(),
          feedbackId: z.string().uuid().optional(),
        }),
        async execute(input) {
          const draftId = input.draftId ?? gate.contextDraftId;
          if (!draftId) return { ok: false, error: "No draftId in input or context." };
          const head = await loadHeadPayload(draftId);
          if (!head) return { ok: false, error: "Draft not found." };

          const line = input.source.toLowerCase().startsWith("source")
            ? input.source
            : `Source: ${input.source}`;
          if (head.keyFacts.includes(line)) {
            return { ok: false, error: "That source is already listed." };
          }
          const keyFacts = [...head.keyFacts, line];

          return writeRevision({
            draftId,
            payload: { ...head, keyFacts },
            author: "agent",
            changeSummary: input.changeSummary ?? `Added source: ${input.source}`,
            feedbackId: input.feedbackId,
          });
        },
      });
    },
  },
});
