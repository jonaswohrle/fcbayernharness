/**
 * The mandatory final step of every agent turn: hand the user-facing answer to
 * the UI as one structured payload (prose + charts + table + cards + optional
 * demo provenance). The UI keys all of its rich rendering off this single tool
 * call, so a turn that never reaches `finalize_answer` shows up as raw tool JSON
 * — see the thinking-disabled note in `agent.ts` for why that used to happen.
 */
import { defineTool } from "eve/tools";
import { z } from "zod";
import {
  FinalAnswerBaseInputSchema,
  buildFinalAnswerPayload,
} from "../lib/reporting/final-answer-payload.ts";

export default defineTool({
  description: `Finalize the user-facing answer with structured payload for rich UI rendering.

Always call this as the last step of every turn. The web UI renders:
- answer text (markdown)
- charts (from create_chart)
- table preview
- player/club/rumor cards
- demo panel: semanticRefs + infra + sql (demo mode)

In demo mode, populate semanticRefs (which YAML/MD files you read) and infra (AI Gateway, Eve, Sandbox, Supabase).
In customer mode, omit semanticRefs and infra.

If you mention a chart in the answer, include it in charts[].`,
  inputSchema: FinalAnswerBaseInputSchema,
  async execute(input) {
    if (!input.confidence) {
      return { ok: false, error: "confidence is required (high | medium | low)" };
    }
    if ((input.charts?.length ?? 0) > 0 && !input.answer) {
      return { ok: false, error: "answer text is required alongside charts" };
    }
    const payload = buildFinalAnswerPayload(input);
    return { ok: true, ...payload };
  },
});
