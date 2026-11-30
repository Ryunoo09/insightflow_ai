import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  CHART_COLORS,
  buildPieData,
  buildScatterData,
  buildSeriesData,
  chartAxes,
  formatAxis,
  type ChartResult,
  type ChartSpec,
} from "./chartUtils";
import { CustomTooltip } from "./CustomTooltip";

type Props = {
  chart: ChartSpec;
  result: ChartResult;
  height?: number;
  className?: string;
};

const TICK = { fill: "var(--muted)", fontSize: 11 } as const;
const GRID = { stroke: "var(--border)", strokeDasharray: "3 3" } as const;
const MARGIN = { top: 8, right: 8, bottom: 0, left: 0 } as const;

/**
 * Renders the engine's ChartSpec with Recharts (PLAN-007 TASK-701). One entry
 * point for analysis and dashboard widgets; `table` is the caller's fallback.
 */
export function ChartRenderer({ chart, result, height = 220, className }: Props) {
  if (chart.kind === "table") return null;
  const { keys } = chartAxes(chart, result);
  if (keys.length === 0) return <ChartFallback />;

  return (
    <div className={className} style={{ height }} role="img" aria-label={chart.title || "Diagram data"}>
      {chart.kind === "pie" ? (
        <PieBody chart={chart} result={result} />
      ) : chart.kind === "scatter" ? (
        <ScatterBody chart={chart} result={result} />
      ) : chart.kind === "line" ? (
        <LineBody chart={chart} result={result} />
      ) : (
        <BarBody chart={chart} result={result} />
      )}
    </div>
  );
}

function BarBody({ chart, result }: { chart: ChartSpec; result: ChartResult }) {
  const { keys } = chartAxes(chart, result);
  const data = buildSeriesData(chart, result);
  if (data.length === 0) return <ChartFallback />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={MARGIN}>
        <CartesianGrid {...GRID} vertical={false} />
        <XAxis dataKey="label" tick={TICK} stroke="var(--border)" tickLine={false} />
        <YAxis
          tick={TICK}
          stroke="var(--border)"
          tickLine={false}
          width={52}
          tickFormatter={(value) => formatAxis(Number(value))}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "var(--active)" }} />
        {keys.map((key, index) => (
          <Bar
            key={key}
            dataKey={key}
            name={key}
            fill={CHART_COLORS[index % CHART_COLORS.length]}
            radius={[3, 3, 0, 0]}
            maxBarSize={48}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

function LineBody({ chart, result }: { chart: ChartSpec; result: ChartResult }) {
  const { keys } = chartAxes(chart, result);
  const data = buildSeriesData(chart, result);
  if (data.length === 0) return <ChartFallback />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={MARGIN}>
        <CartesianGrid {...GRID} vertical={false} />
        <XAxis dataKey="label" tick={TICK} stroke="var(--border)" tickLine={false} />
        <YAxis
          tick={TICK}
          stroke="var(--border)"
          tickLine={false}
          width={52}
          tickFormatter={(value) => formatAxis(Number(value))}
        />
        <Tooltip content={<CustomTooltip />} />
        {keys.map((key, index) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            name={key}
            stroke={CHART_COLORS[index % CHART_COLORS.length]}
            strokeWidth={2}
            dot={{ r: 2 }}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

function ScatterBody({ chart, result }: { chart: ChartSpec; result: ChartResult }) {
  const data = buildScatterData(chart, result);
  if (data.length === 0) return <ChartFallback />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={MARGIN}>
        <CartesianGrid {...GRID} />
        <XAxis
          type="number"
          dataKey="x"
          name={chart.x ?? "x"}
          tick={TICK}
          stroke="var(--border)"
          tickLine={false}
          tickFormatter={(value) => formatAxis(Number(value))}
        />
        <YAxis
          type="number"
          dataKey="y"
          name={chart.y ?? "y"}
          tick={TICK}
          stroke="var(--border)"
          tickLine={false}
          width={52}
          tickFormatter={(value) => formatAxis(Number(value))}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: "3 3" }} />
        <Scatter data={data} fill={CHART_COLORS[0]} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

type PieLabelProps = {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  percent?: number;
};

function pieLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }: PieLabelProps): ReactNode {
  if (cx === undefined || cy === undefined || midAngle === undefined) return null;
  if (innerRadius === undefined || outerRadius === undefined || !percent) return null;
  if (percent < 0.05) return null;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const angle = (-midAngle * Math.PI) / 180;
  return (
    <text
      x={cx + radius * Math.cos(angle)}
      y={cy + radius * Math.sin(angle)}
      fill="#ffffff"
      fontSize={10}
      textAnchor="middle"
      dominantBaseline="middle"
    >
      {`${Math.round(percent * 100)}%`}
    </text>
  );
}

function PieBody({ chart, result }: { chart: ChartSpec; result: ChartResult }) {
  const data = buildPieData(chart, result);
  if (data.length === 0) return <ChartFallback />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          verticalAlign="bottom"
          height={24}
          iconType="circle"
          wrapperStyle={{ fontSize: 12, color: "var(--muted-strong)" }}
        />
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="52%"
          outerRadius="78%"
          paddingAngle={1}
          label={pieLabel}
          labelLine={false}
        >
          {data.map((entry, index) => (
            <Cell key={`${entry.name}-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}

/** Used when a stored spec no longer matches its data, or the data is empty. */
export function ChartFallback() {
  return (
    <p className="rounded-[var(--radius-control)] border border-dashed border-control px-3 py-6 text-center text-sm text-muted-strong">
      Data tidak dapat divisualisasikan.
    </p>
  );
}
