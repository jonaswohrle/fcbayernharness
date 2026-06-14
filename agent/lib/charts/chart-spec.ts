import { z } from "zod";

export const ChartCellValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const ChartDatumSchema = z.record(z.string(), ChartCellValueSchema);

export const ChartValueFormatSchema = z.union([
  z.enum(["number", "compact", "currency", "percent", "millions"]),
  z.object({
    style: z.enum(["decimal", "currency", "percent"]).optional(),
    currency: z.string().min(3).max(3).optional(),
    maximumFractionDigits: z.number().int().min(0).max(8).optional(),
  }),
]);

export const FootballChartSpecSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  type: z.enum(["bar", "column", "line", "area", "pie", "radar", "scatter"]),
  title: z.string().min(1).max(180),
  subtitle: z.string().min(1).max(500).optional(),
  data: z.array(ChartDatumSchema).min(1).max(100),
  xKey: z.string().min(1).max(80),
  yKey: z.string().min(1).max(80).optional(),
  seriesKey: z.string().min(1).max(80).optional(),
  color: z.string().min(1).max(80).optional(),
  horizontal: z.boolean().optional(),
  stacked: z.boolean().optional(),
  height: z.number().int().min(180).max(600).optional(),
  valueFormat: ChartValueFormatSchema.optional(),
  showTooltip: z.boolean().optional(),
  showLabels: z.boolean().optional(),
});

export type FootballChartSpec = z.infer<typeof FootballChartSpecSchema>;

export function normalizeChartSpec(input: FootballChartSpec): FootballChartSpec {
  const parsed = FootballChartSpecSchema.parse(input);
  return {
    ...parsed,
    id: parsed.id ?? `chart-${parsed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`,
    showTooltip: parsed.showTooltip ?? true,
  };
}
