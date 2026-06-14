import { defineDynamic, defineTool } from "eve/tools";
import { ReportPayloadSchema } from "../../lib/artifacts.ts";
import { DEFAULT_OWNER, insertRow } from "../lib/db-write.ts";
import { personaAllowsWriteTool, personaFromMessages } from "../lib/persona-context.ts";

/**
 * `save_report` — gated to the Scout persona at runtime.
 *
 * Persona write-tool subsets (lib/personas.ts → writeTools) are enforced here,
 * not just in the instructions: the resolver runs on `step.started` (so the
 * live `needsApproval` HITL gate survives — turn/session-scoped dynamic tools
 * drop their approval function during durable replay) and returns `null` when
 * the active persona is not allowed to save reports, so the model never sees
 * the tool.
 */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      if (!personaAllowsWriteTool(personaFromMessages(ctx.messages), "save_report")) {
        return null;
      }
      return defineTool({
        description: `Save a scouting report artifact to the Library (Supabase). Requires user approval.`,
        needsApproval: () => true,
        inputSchema: ReportPayloadSchema.omit({ kind: true }).extend({
          title: ReportPayloadSchema.shape.title,
        }),
        async execute(input) {
          const payload = { kind: "report" as const, ...input };
          const parsed = ReportPayloadSchema.parse(payload);
          const row = await insertRow("reports", {
            anon_owner: DEFAULT_OWNER,
            title: parsed.title,
            payload: parsed,
          });
          return {
            ok: true,
            artifactId: row.id,
            kind: "report",
            title: parsed.title,
            message: `Report "${parsed.title}" saved to Library.`,
          };
        },
      });
    },
  },
});
