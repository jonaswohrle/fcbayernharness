import { defineDynamic, defineTool } from "eve/tools";
import { DigestPayloadSchema } from "../../lib/artifacts.ts";
import { DEFAULT_OWNER, insertRow } from "../lib/db-write.ts";
import { personaAllowsWriteTool, personaFromMessages } from "../lib/persona-context.ts";

/** `save_digest` — gated to the Internal persona at runtime (see save_report). */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      if (!personaAllowsWriteTool(personaFromMessages(ctx.messages), "save_digest")) {
        return null;
      }
      return defineTool({
        description: `Save a transfer rumour digest to the Library. Requires user approval.`,
        needsApproval: () => true,
        inputSchema: DigestPayloadSchema.omit({ kind: true }),
        async execute(input) {
          const payload = { kind: "digest" as const, ...input };
          const parsed = DigestPayloadSchema.parse(payload);
          const row = await insertRow("digests", {
            anon_owner: DEFAULT_OWNER,
            title: parsed.title,
            payload: parsed,
          });
          return {
            ok: true,
            artifactId: row.id,
            kind: "digest",
            title: parsed.title,
            itemCount: parsed.items.length,
            message: `Digest "${parsed.title}" saved (${parsed.items.length} items).`,
          };
        },
      });
    },
  },
});
