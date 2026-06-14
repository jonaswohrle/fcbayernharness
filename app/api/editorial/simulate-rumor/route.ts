import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { start } from "workflow/api";
import { editorialReview } from "@/workflows/editorial-review";
import { insertRow, getStoreSql } from "@/lib/server/artifact-store";

export const runtime = "nodejs";

/**
 * Insert a demo transfer rumour, then kick off the durable editorial-review
 * workflow for it. The workflow drafts an article (status in_review) and
 * suspends awaiting a human decision via `app/api/editorial/review`.
 */

const DEMO_RUMORS: ReadonlyArray<{
  player_name: string;
  current_club: string;
  linked_club: string;
  type: string;
  fee_estimate_eur: number;
  probability_pct: number;
  status: string;
  summary: string;
}> = [
  {
    player_name: "Florian Wirtz",
    current_club: "Bayer Leverkusen",
    linked_club: "Bayern München",
    type: "transfer",
    fee_estimate_eur: 130_000_000,
    probability_pct: 68,
    status: "advanced",
    summary:
      "Bayern have reopened talks for Wirtz, with personal terms said to be close as Leverkusen brace for a club-record sale.",
  },
  {
    player_name: "Jonathan Tah",
    current_club: "Bayer Leverkusen",
    linked_club: "Borussia Dortmund",
    type: "transfer",
    fee_estimate_eur: 25_000_000,
    probability_pct: 44,
    status: "concrete",
    summary:
      "Dortmund are weighing a move for the Germany centre-back as they reshape their defence for next season.",
  },
  {
    player_name: "Xavi Simons",
    current_club: "RB Leipzig",
    linked_club: "Bayern München",
    type: "loan-to-buy",
    fee_estimate_eur: 60_000_000,
    probability_pct: 35,
    status: "speculative",
    summary:
      "Speculative links place Simons on Bayern's shortlist, though Leipzig insist no negotiations are underway.",
  },
];

export async function POST() {
  if (!getStoreSql()) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL is not configured." },
      { status: 503 },
    );
  }

  const seed = DEMO_RUMORS[Math.floor(Math.random() * DEMO_RUMORS.length)];
  const rumorId = `sim-${nanoid(10)}`;

  try {
    await insertRow("transfer_rumors", {
      id: rumorId,
      player_name: seed.player_name,
      current_club: seed.current_club,
      linked_club: seed.linked_club,
      type: seed.type,
      fee_estimate_eur: seed.fee_estimate_eur,
      probability_pct: seed.probability_pct,
      status: seed.status,
      source: "Transfermarkt simulation",
      date: new Date().toISOString().slice(0, 10),
      summary: seed.summary,
      // Stamp so the cron poller never double-drafts a simulated rumour.
      drafted_at: new Date().toISOString(),
    });

    const run = await start(editorialReview, [rumorId]);

    return NextResponse.json({
      ok: true,
      rumorId,
      runId: run.runId,
      rumor: seed,
      message: `Started editorial workflow for ${seed.player_name} → ${seed.linked_club}.`,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
