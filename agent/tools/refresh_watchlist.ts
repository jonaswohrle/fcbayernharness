import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { WatchlistEntrySchema, WatchlistPayloadSchema } from "../../lib/artifacts.ts";
import { getRowById, getWriteSql, updateRow } from "../lib/db-write.ts";
import { runReadOnlyQuery, toJsonSafe } from "../lib/db.ts";
import { personaAllowsWriteTool, personaFromMessages } from "../lib/persona-context.ts";

/** `refresh_watchlist` — gated to the Scout persona at runtime (see save_report). */
export default defineDynamic({
  events: {
    "step.started": (_event, ctx) => {
      if (!personaAllowsWriteTool(personaFromMessages(ctx.messages), "refresh_watchlist")) {
        return null;
      }
      return defineTool({
        description: `Refresh a saved watchlist with current market values and show diffs vs last snapshot. Requires user approval.`,
        needsApproval: () => true,
        inputSchema: z.object({
          watchlistId: z.string().uuid(),
        }),
        async execute({ watchlistId }) {
          const existing = await getRowById("watchlists", watchlistId);
          if (!existing) return { ok: false, error: "Watchlist not found." };

          const payload = WatchlistPayloadSchema.parse(existing.payload);
          const priorSnapshot = Array.isArray(existing.snapshot)
            ? existing.snapshot
            : typeof existing.snapshot === "string"
              ? JSON.parse(existing.snapshot)
              : payload.entries;
          void priorSnapshot;

          if (!getWriteSql()) return { ok: false, error: "Database not configured." };

          const refreshed: z.infer<typeof WatchlistEntrySchema>[] = [];
          const diffs: Array<{ playerName: string; field: string; before: unknown; after: unknown }> = [];

          for (const entry of payload.entries) {
            let marketValueEur = entry.marketValueEur;
            if (entry.playerId) {
              const result = await runReadOnlyQuery(
                `select market_value_eur, club_name, position from players where id = '${entry.playerId.replace(/'/g, "''")}'`,
                1,
              );
              if (result.rows[0]) {
                const row = result.rows[0];
                const newVal = Number(row.market_value_eur ?? 0);
                if (entry.marketValueEur !== undefined && newVal !== entry.marketValueEur) {
                  diffs.push({
                    playerName: entry.playerName,
                    field: "marketValueEur",
                    before: entry.marketValueEur,
                    after: newVal,
                  });
                }
                marketValueEur = newVal;
                refreshed.push({
                  ...entry,
                  marketValueEur,
                  clubName: String(row.club_name ?? entry.clubName ?? ""),
                  position: String(row.position ?? entry.position ?? ""),
                });
                continue;
              }
            }
            refreshed.push(entry);
          }

          const nextPayload = { ...payload, entries: refreshed };
          await updateRow("watchlists", watchlistId, {
            payload: nextPayload,
            snapshot: refreshed,
          });

          return toJsonSafe({
            ok: true,
            watchlistId,
            title: payload.title,
            diffCount: diffs.length,
            diffs,
            entries: refreshed,
            message:
              diffs.length > 0
                ? `Watchlist refreshed — ${diffs.length} value change(s).`
                : "Watchlist refreshed — no value changes.",
          }) as {
            ok: boolean;
            watchlistId: string;
            title: string;
            diffCount: number;
            diffs: typeof diffs;
            entries: typeof refreshed;
            message: string;
          };
        },
      });
    },
  },
});
