import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import {
  editorialGate,
  loadHeadPayload,
  needsApprovalForSurface,
  writeRevision,
} from "../lib/editorial-write.ts";

const TOOL = "revise_text";

/**
 * `revise_text` — sugar: rewrite one prose target (the lede, the body, or a
 * specific section by index). Targets keep edits minimal and diffable.
 */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      const gate = editorialGate(ctx, TOOL);
      if (!gate.allowed) return null;

      return defineTool({
        description:
          "Rewrite one prose target — 'lede', 'body', or a section index (0-based) — in a single granular revision.",
        needsApproval: () => needsApprovalForSurface(gate.surface),
        inputSchema: z.object({
          draftId: z.string().uuid().optional(),
          target: z
            .union([z.enum(["lede", "body"]), z.number().int().min(0)])
            .describe("'lede' | 'body' | section index (0-based)."),
          content: z.string().min(1).max(20000),
          heading: z
            .string()
            .max(200)
            .optional()
            .describe("New heading when the target is a section index."),
          changeSummary: z.string().min(1).max(400).optional(),
          feedbackId: z.string().uuid().optional(),
        }),
        async execute(input) {
          const draftId = input.draftId ?? gate.contextDraftId;
          if (!draftId) return { ok: false, error: "No draftId in input or context." };
          const head = await loadHeadPayload(draftId);
          if (!head) return { ok: false, error: "Draft not found." };

          let next = head;
          let summary = input.changeSummary;
          if (input.target === "lede") {
            next = { ...head, lede: input.content };
            summary ??= "Rewrote the lede";
          } else if (input.target === "body") {
            next = { ...head, body: input.content };
            summary ??= "Rewrote the body";
          } else {
            const idx = input.target;
            const sections = [...head.sections];
            if (idx > sections.length) {
              return {
                ok: false,
                error: `Section index ${idx} is out of range (have ${sections.length}).`,
              };
            }
            const existing = sections[idx];
            sections[idx] = {
              heading: input.heading ?? existing?.heading ?? `Section ${idx + 1}`,
              content: input.content,
            };
            next = { ...head, sections };
            summary ??= existing ? `Revised section ${idx + 1}` : `Added section ${idx + 1}`;
          }

          return writeRevision({
            draftId,
            payload: next,
            author: "agent",
            changeSummary: summary,
            feedbackId: input.feedbackId,
          });
        },
      });
    },
  },
});
