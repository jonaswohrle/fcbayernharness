import { defineAgent } from "eve";

// NOTE: Anthropic extended thinking is intentionally left OFF.
// With thinking enabled, multi-step tool-loop turns accumulate assistant
// `reasoning` parts carrying thinking `signature`s. Some of those replayed
// parts arrive without a `text` field, and ai@7 canary's `ModelMessage[]`
// schema requires `reasoning.text: string`. That made `standardizePrompt`
// reject the replayed history mid-turn, so `finalize_answer` never ran and the
// UI got stuck on raw tool JSON. Dropping thinking removes the reasoning replay
// entirely; multi-step turns now validate and reach finalize. Demo transparency
// is preserved via tool-call disclosure + the Demo Insight Panel.
export default defineAgent({
  model: "anthropic/claude-opus-4.8",
});
