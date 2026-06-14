import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { editorialReview } from "@/workflows/editorial-review";
import { getStoreSql } from "@/lib/server/artifact-store";

export const runtime = "nodejs";

/**
 * Cron poller: pick up newly-credible transfer rumours and kick off the
 * editorial workflow for each. Idempotent — claiming a rumour stamps
 * `drafted_at` in the same UPDATE, so a rumour is never double-drafted even if
 * the cron overlaps. Only rumours at >= 60% probability are auto-drafted.
 */

const MAX_PER_RUN = 5;

async function poll() {
  const sql = getStoreSql();
  if (!sql) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL is not configured." },
      { status: 503 },
    );
  }

  try {
    // Atomically claim eligible rumours (stamp drafted_at) so concurrent polls
    // never pick the same row twice.
    const claimed = (await sql.unsafe(
      `update public.transfer_rumors
          set drafted_at = now()
        where id in (
          select id from public.transfer_rumors
          where drafted_at is null and probability_pct >= 60
          order by date desc nulls last
          limit ${MAX_PER_RUN}
        )
        returning id, player_name, linked_club`,
    )) as Array<{ id: string; player_name: string | null; linked_club: string | null }>;

    const started: Array<{ rumorId: string; runId: string }> = [];
    for (const row of claimed) {
      const run = await start(editorialReview, [String(row.id)]);
      started.push({ rumorId: String(row.id), runId: run.runId });
    }

    return NextResponse.json({
      ok: true,
      claimed: claimed.length,
      started,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}

export async function GET() {
  return poll();
}

export async function POST() {
  return poll();
}
