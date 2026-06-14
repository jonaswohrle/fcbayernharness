import { defineDynamic, defineTool } from "eve/tools";
import { WatchlistPayloadSchema } from "../../lib/artifacts.ts";
import { DEFAULT_OWNER, insertRow } from "../lib/db-write.ts";
import { personaAllowsWriteTool, personaFromMessages } from "../lib/persona-context.ts";

/** `save_watchlist` — gated to the Scout persona at runtime (see save_report). */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      if (!personaAllowsWriteTool(personaFromMessages(ctx.messages), "save_watchlist")) {
        return null;
      }
      return defineTool({
        description: `Save a player watchlist to the Library. Requires user approval.`,
        needsApproval: () => true,
        inputSchema: WatchlistPayloadSchema.omit({ kind: true }),
        async execute(input) {
          const payload = { kind: "watchlist" as const, ...input };
          const parsed = WatchlistPayloadSchema.parse(payload);
          const row = await insertRow("watchlists", {
            anon_owner: DEFAULT_OWNER,
            title: parsed.title,
            payload: parsed,
            snapshot: parsed.entries,
          });
          return {
            ok: true,
            artifactId: row.id,
            kind: "watchlist",
            title: parsed.title,
            entryCount: parsed.entries.length,
            message: `Watchlist "${parsed.title}" saved (${parsed.entries.length} players).`,
          };
        },
      });
    },
  },
});
