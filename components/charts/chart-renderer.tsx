"use client";

/**
 * Renders the agent's declarative {@link FootballChartSpec} into Recharts with
 * the Transfermarkt theme. This is the only place that turns a chart spec into
 * pixels — the agent never ships rendering code, just data + intent.
 *
 * Two conventions worth knowing: `type: "bar"` means a horizontal bar layout
 * (category on the Y axis) while `type: "column"` is the vertical one, matching
 * common charting vocabulary; and bars are coloured by sign (TM up/down green/
 * red) when the series contains negatives, so deltas read at a glance.
 */
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { FootballChartSpec } from "@/lib/final-answer";
import { formatCell } from "@/lib/final-answer";
import { cn } from "@/lib/utils";

// Transfermarkt chart palette — kept in sync with the --tm-* design tokens in
// globals.css (recharts needs literal colors, so these mirror the token values).
const TM_NAVY = "#00193F"; // --tm-navy
const TM_BLUE = "#5CA6FF"; // --tm-blue-bright
const TM_GRID = "#E4E6E8"; // --tm-cell-border
const TM_AXIS = "#5B5D60"; // --tm-text-muted
const TM_UP = "#1C7D1C"; // --tm-value-up
const TM_DOWN = "#D4000A"; // --tm-value-down
const DEFAULT_COLOR = TM_NAVY;
const PIE_COLORS = [TM_NAVY, TM_BLUE, "#1D75A3", "#4384A8", "#9CC4E4", "#051455"];

const AXIS_TICK = { fontSize: 12, fill: TM_AXIS } as const;

function tickFormatter(valueFormat?: FootballChartSpec["valueFormat"]) {
  return (v: unknown) => formatCell(typeof v === "number" ? v : Number(v), valueFormat);
}

function barFill(value: unknown, base: string): string {
  // Colour signed deltas with Transfermarkt up/down colours; otherwise the
  // boxy navy/accent-blue brand colour.
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isFinite(n) && n < 0) return TM_DOWN;
  if (Number.isFinite(n) && n > 0 && base === "signed") return TM_UP;
  return base;
}

/**
 * Width (px) reserved for a vertical-layout category axis. Sized to the longest
 * label so bars start just past the labels — no dead left gutter — while still
 * capping long names. ~6.2px per character is a good monospace-free estimate.
 */
function categoryAxisWidth(labels: readonly string[]): number {
  const longest = labels.reduce((max, label) => Math.max(max, label.length), 0);
  return Math.round(Math.min(118, Math.max(44, longest * 6.2 + 14)));
}

export function ChartRenderer({ spec }: { readonly spec: FootballChartSpec }) {
  const height = spec.height ?? 320;
  const color = spec.color ?? DEFAULT_COLOR;
  const data = spec.data as Record<string, unknown>[];
  const yKey = spec.yKey ?? "value";
  const xKey = spec.xKey;
  const hasNegative = data.some((d) => {
    const v = d[yKey];
    return typeof v === "number" && v < 0;
  });
  const barBase = hasNegative ? "signed" : color;
  // Tight category-axis width for vertical (horizontal-bar) layouts so the
  // visualization fills the panel instead of leaving a wide left gutter.
  const catAxisWidth = categoryAxisWidth(data.map((d) => String(d[xKey] ?? "")));

  return (
    <div className="w-full min-w-0 overflow-hidden border border-[var(--tm-border)] bg-[var(--tm-box-bg)] p-4">
      <div className="mb-3 border-b border-[var(--tm-border)] pb-2">
        <h4 className="font-bold text-[13px] uppercase tracking-wide text-[var(--tm-navy)]">
          {spec.title}
        </h4>
        {spec.subtitle ? (
          <p className="text-[var(--tm-text-muted)] text-[11px]">{spec.subtitle}</p>
        ) : null}
      </div>
      <div className="w-full min-w-0" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={1}>
          {spec.type === "pie" ? (
            <PieChart>
              <Pie data={data} dataKey={yKey} nameKey={xKey} cx="50%" cy="50%" outerRadius={100} label>
                {data.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              {spec.showTooltip !== false ? <Tooltip formatter={tickFormatter(spec.valueFormat)} /> : null}
              <Legend />
            </PieChart>
          ) : spec.type === "radar" ? (
            <RadarChart data={data}>
              <PolarGrid stroke={TM_GRID} />
              <PolarAngleAxis dataKey={xKey} tick={AXIS_TICK} />
              <PolarRadiusAxis tick={AXIS_TICK} />
              <Radar dataKey={yKey} stroke={TM_NAVY} fill={TM_BLUE} fillOpacity={0.35} />
              {spec.showTooltip !== false ? <Tooltip formatter={tickFormatter(spec.valueFormat)} /> : null}
            </RadarChart>
          ) : spec.type === "scatter" ? (
            <ScatterChart>
              <CartesianGrid stroke={TM_GRID} />
              <XAxis dataKey={xKey} tick={AXIS_TICK} stroke={TM_GRID} />
              <YAxis dataKey={yKey} tick={AXIS_TICK} stroke={TM_GRID} tickFormatter={tickFormatter(spec.valueFormat)} />
              {spec.showTooltip !== false ? <Tooltip formatter={tickFormatter(spec.valueFormat)} /> : null}
              <Scatter data={data} fill={TM_NAVY} />
            </ScatterChart>
          ) : spec.type === "line" || spec.type === "area" ? (
            spec.type === "area" ? (
              <AreaChart
                data={data}
                layout={spec.horizontal ? "vertical" : "horizontal"}
                margin={{ top: 4, right: 12, bottom: 4, left: 0 }}
              >
                <CartesianGrid stroke={TM_GRID} />
                {spec.horizontal ? (
                  <>
                    <XAxis type="number" tick={AXIS_TICK} stroke={TM_GRID} tickFormatter={tickFormatter(spec.valueFormat)} />
                    <YAxis type="category" dataKey={xKey} width={catAxisWidth} tick={AXIS_TICK} stroke={TM_GRID} />
                  </>
                ) : (
                  <>
                    <XAxis dataKey={xKey} tick={AXIS_TICK} stroke={TM_GRID} />
                    <YAxis tick={AXIS_TICK} stroke={TM_GRID} tickFormatter={tickFormatter(spec.valueFormat)} />
                  </>
                )}
                {spec.showTooltip !== false ? <Tooltip formatter={tickFormatter(spec.valueFormat)} /> : null}
                <Area type="linear" dataKey={yKey} stroke={TM_NAVY} fill={TM_BLUE} fillOpacity={0.25} />
              </AreaChart>
            ) : (
              <LineChart data={data}>
                <CartesianGrid stroke={TM_GRID} />
                <XAxis dataKey={xKey} tick={AXIS_TICK} stroke={TM_GRID} />
                <YAxis tick={AXIS_TICK} stroke={TM_GRID} tickFormatter={tickFormatter(spec.valueFormat)} />
                {spec.showTooltip !== false ? <Tooltip formatter={tickFormatter(spec.valueFormat)} /> : null}
                <Line type="linear" dataKey={yKey} stroke={TM_NAVY} strokeWidth={2} dot={false} />
              </LineChart>
            )
          ) : (
            <BarChart
              data={data}
              layout={spec.horizontal || spec.type === "bar" ? "vertical" : "horizontal"}
              margin={{ top: 4, right: 12, bottom: 4, left: 0 }}
            >
              <CartesianGrid stroke={TM_GRID} />
              {spec.horizontal || spec.type === "bar" ? (
                <>
                  <XAxis type="number" tick={AXIS_TICK} stroke={TM_GRID} tickFormatter={tickFormatter(spec.valueFormat)} />
                  <YAxis type="category" dataKey={xKey} width={catAxisWidth} tick={AXIS_TICK} stroke={TM_GRID} />
                </>
              ) : (
                <>
                  <XAxis dataKey={xKey} tick={AXIS_TICK} stroke={TM_GRID} />
                  <YAxis tick={AXIS_TICK} stroke={TM_GRID} tickFormatter={tickFormatter(spec.valueFormat)} />
                </>
              )}
              {spec.showTooltip !== false ? <Tooltip formatter={tickFormatter(spec.valueFormat)} /> : null}
              <Bar dataKey={yKey} fill={color} radius={[0, 0, 0, 0]}>
                {data.map((d, i) => (
                  <Cell key={i} fill={barFill(d[yKey], barBase)} />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function ChartGrid({
  charts,
  className,
}: {
  readonly charts: readonly FootballChartSpec[];
  readonly className?: string;
}) {
  if (charts.length === 0) return null;
  return (
    <div
      className={cn(
        "grid gap-4 [&>*]:min-w-0",
        charts.length > 1 ? "md:grid-cols-2" : "grid-cols-1",
        className,
      )}
    >
      {charts.map((chart, i) => (
        <ChartRenderer key={chart.id ?? `${chart.title}-${i}`} spec={chart} />
      ))}
    </div>
  );
}
