/**
 * Validates a chart spec for the agent before it lands in `finalize_answer`.
 * This is purely a schema/normalization gate — it never renders; the client
 * chart renderer draws the returned spec. Catching a malformed chart here lets
 * the model fix it mid-turn rather than shipping a broken visual to the canvas.
 */
import { defineTool } from "eve/tools";
import { z } from "zod";
import { FootballChartSpecSchema, normalizeChartSpec } from "../lib/charts/chart-spec.ts";

export default defineTool({
  description: `Validate and canonicalize a chart spec for the chat UI (Recharts).

Call this before putting charts into finalize_answer. Supported types: bar, column, line, area, pie, radar, scatter.

Data rules:
- Keep data aggregated and compact (≤100 rows).
- Use xKey for category/label axis; yKey for numeric values.
- For currency values (market values, fees), set valueFormat to "millions" or { style: "currency", currency: "EUR" }.
- title is required; subtitle optional.`,
  inputSchema: FootballChartSpecSchema,
  async execute(input) {
    try {
      const chart = normalizeChartSpec(input);
      return { ok: true, chart };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  },
});
