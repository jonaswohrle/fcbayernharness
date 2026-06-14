import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import {
  editorialGate,
  loadHeadPayload,
  needsApprovalForSurface,
  writeRevision,
} from "../lib/editorial-write.ts";

const TOOL = "add_pull_quote";

/** `add_pull_quote` — sugar: append a pull-quote section to the article. */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, TOOL);
      if (!gate.allowed) return null;

      return defineTool({
        description: "Append a pull-quote (with optional attribution) as a highlighted section.",
        needsApproval: () => needsApprovalForSurface(gate.surface),
        inputSchema: z.object({
          draftId: z.string().uuid().optional(),
          quote: z.string().min(1).max(600),
          attribution: z.string().max(200).optional(),
          changeSummary: z.string().min(1).max(400).optional(),
          feedbackId: z.string().uuid().optional(),
        }),
        async execute(input) {
          const draftId = input.draftId ?? gate.contextDraftId;
          if (!draftId) return { ok: false, error: "No draftId in input or context." };
          const head = await loadHeadPayload(draftId);
          if (!head) return { ok: false, error: "Draft not found." };

          const content = input.attribution
            ? `“${input.quote}” — ${input.attribution}`
            : `“${input.quote}”`;
          const sections = [...head.sections, { heading: "Pull quote", content }];

          return writeRevision({
            draftId,
            payload: { ...head, sections },
            author: "agent",
            changeSummary: input.changeSummary ?? "Added a pull quote",
            feedbackId: input.feedbackId,
          });
        },
      });
    },
  },
});
