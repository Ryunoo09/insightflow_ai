/**
 * ChartSpec -> Recharts mapping helpers (PLAN-007 TASK-701).
 *
 * The engine emits a narrow spec and keeps the data in a ResultEnvelope; these
 * helpers resolve which result columns the chart should draw, so the JSX stays
 * about presentation only.
 */

export type ChartKind = "bar" | "line" | "scatter" | "pie" | "table";

/** Structural mirror of the engine ChartSpec (analysis feature owns the type). */
export type ChartSpec = {
  kind: ChartKind;
  x?: string | null;
  y?: string | null;
  series: string[];
  title: string;
  reason: string;
};

export type ChartResult = {
  columns: { name: string; type: string }[];
  rows: Record<string, unknown>[];
  row_count: number;
};

/**
 * One-hue analytics ramp + neutral comparison series (PLAN-014 §2). CSS vars
 * follow the light/dark theme, so Recharts needs no colour branching.
 */
export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "#93C5FD",
  "var(--muted)",
];

export type SeriesPoint = { label: string } & Record<string, string | number>;
export type ScatterPoint = { x: number; y: number; label: string };
export type PiePoint = { name: string; value: number };

/** Resolves the x column and the y series that actually exist in the result. */
export function chartAxes(chart: ChartSpec, result: ChartResult): { xKey: string | undefined; keys: string[] } {
  const names = new Set(result.columns.map((column) => column.name));
  const xKey = chart.x && names.has(chart.x) ? chart.x : result.columns[0]?.name;
  const requested = chart.series.length > 0 ? chart.series : chart.y ? [chart.y] : [];
  let keys = requested.filter((key) => names.has(key));
  if (keys.length === 0) {
    const fallback = result.columns[result.columns.length - 1]?.name;
    keys = fallback ? [fallback] : [];
  }
  return { xKey, keys };
}

/** Long-format rows for bar/line, one entry per result row. */
export function buildSeriesData(chart: ChartSpec, result: ChartResult): SeriesPoint[] {
  const { xKey, keys } = chartAxes(chart, result);
  if (!xKey || keys.length === 0) return [];
  const out: SeriesPoint[] = [];
  for (const row of result.rows) {
    const point: SeriesPoint = { label: String(row[xKey] ?? "—") };
    let hasValue = false;
    for (const key of keys) {
      const value = Number(row[key]);
      if (Number.isFinite(value)) {
        point[key] = value;
        hasValue = true;
      }
    }
    if (hasValue) out.push(point);
  }
  return out;
}

/** Scatter needs two numeric axes; non-numeric rows are dropped. */
export function buildScatterData(chart: ChartSpec, result: ChartResult): ScatterPoint[] {
  const { xKey, keys } = chartAxes(chart, result);
  const yKey = keys[0];
  if (!xKey || !yKey) return [];
  const out: ScatterPoint[] = [];
  for (const row of result.rows) {
    const x = Number(row[xKey]);
    const y = Number(row[yKey]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    out.push({ x, y, label: String(row[xKey] ?? "") });
  }
  // PRD §19 caps scatter at 2000 points server-side; keep the client safe too.
  return out.slice(0, 2000);
}

export function buildPieData(chart: ChartSpec, result: ChartResult): PiePoint[] {
  const { xKey, keys } = chartAxes(chart, result);
  const yKey = keys[0];
  if (!xKey || !yKey) return [];
  const out: PiePoint[] = [];
  for (const row of result.rows) {
    const value = Number(row[yKey]);
    if (!Number.isFinite(value)) continue;
    out.push({ name: String(row[xKey] ?? "—"), value });
    if (out.length === 50) break; // PRD §33.5 caps pie slices
  }
  return out;
}

/** Indonesian grouping with no trailing decimals, used by tooltips. */
export function formatMetric(value: number): string {
  return value.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

/**
 * Compact axis ticks ("1 jt", "500 rb"). Full grouping does not fit the narrow
 * Y-axis gutter of a small widget, and clipping the leading digit reads wrong.
 */
const COMPACT = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });

export function formatAxis(value: number): string {
  return Number.isFinite(value) ? COMPACT.format(value) : "";
}