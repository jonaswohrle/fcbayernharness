# Workshop run-of-show

A 10–15 minute live demo for the Transfermarkt workshop. The story: **a world-class agent is mostly a
world-class data layer + a tiny toolset.**

## Setup (before you start)

- Open the app (`pnpm dev` locally, or the Vercel URL).
- Have the **mode toggle** visible (top-right). Start in **Customer** mode.
- Optional: a second tab on the Vercel **Agent Runs** tab to show traces.

## Act 1 — It just works (Customer mode)

Type these and let the answers land. Keep it conversational.

1. **"Who are the 10 most valuable U21 players in the Bundesliga right now?"**
   → a clean ranked table with values in €m.
2. **"Give me a scouting report on Florian Wirtz."**
   → snapshot, market-value trajectory, contract, output, verdict.
3. **"Compare Bayern München and Borussia Dortmund — squad value, age, and top players."**
   → side-by-side table + a one-line takeaway.

Talking point: *"Notice it never asked me to pick a table or a filter. It just answers."*

## Act 2 — Show the machine (Demo mode)

Flip the toggle to **Demo**. Re-ask one question, e.g.:

4. **"Which players are most likely to leave this window, and where to?"**

Now the answer ends with **🔍 How I found this** — point at it:

- **Grounding:** the semantic-layer files it read (`SCHEMA.md`, `clubs/*.md`).
- **Query:** the exact read-only SQL it ran against Supabase, and the row count.
- **Reasoning:** its assumptions (e.g. "ranked by probability_pct").

Scroll up through the streamed **tool calls** in the message: `grep`, `read_file`, `query_database`.
Talking point: *"This is the whole architecture — built-in shell/file tools over a documented data
layer, plus one SQL tool. No retrieval engine, no fifteen bespoke tools."*

## Act 3 — The "why" (the slide moment)

Tie it to Vercel's blog *"We removed 80% of our agent's tools"*:

- The old d0 had specialized tools for everything and was fragile at ~80% success.
- The new file-system agent — model + files + SQL — hit 100%, 3.5× faster, 37% fewer tokens.
- Football0 is that pattern for football: **the semantic layer is the product.** Show
  `agent/sandbox/workspace/semantic-layer/clubs/bayern-munich.md` and `SCHEMA.md` — *"this is what the
  agent reads."*

## Act 4 — Same agent, another channel (WhatsApp)

If Twilio is wired: text the WhatsApp number **"Top scorers in the Bundesliga?"** and show the same
agent answering on your phone. Then **"demo mode"** + the same question to show the explanation inline.

Talking point: *"One agent, one durable session model, many channels — Slack, WhatsApp, web — for free
from Eve."*

## Backup prompts (if asked)

- "Show me Bayern München's full squad." (reads the club file)
- "Which valuable players have contracts expiring in 2026?"
- "Average squad age for every club, most experienced first."
- "Who is the most valuable goalkeeper in the league?"
- "Is this real data?" → be honest: curated demo dataset, real club + marquee-player identities,
  synthesized depth and figures for 2025/26.

## If something breaks

- Empty/odd answer → check `DATABASE_URL` is set (or it falls back to files); check the model
  credential (AI Gateway/OIDC on Vercel).
- The agent should never invent players/values. If it does, that's a prompt bug — file it.
