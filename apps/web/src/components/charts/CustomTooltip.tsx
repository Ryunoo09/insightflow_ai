import type { ReactElement } from "react";

import { formatMetric } from "./chartUtils";

type TooltipEntry = {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
};

type Props = {
  active?: boolean;
  label?: string | number;
  payload?: TooltipEntry[];
};

/** Recharts tooltip body: same tokens as the rest of the sheet, no shadow. */
export function CustomTooltip({ active, label, payload }: Props): ReactElement | null {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-xs text-foreground">
      {label !== undefined && <p className="mb-1 font-medium">{label}</p>}
      <ul className="space-y-0.5">
        {payload.map((entry, index) => (
          <li key={index} className="flex items-center gap-2">
            <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: entry.color }} />
            <span className="text-muted-strong">{entry.name ?? entry.dataKey}</span>
            <span className="num ml-auto tabular-nums">
              {typeof entry.value === "number" ? formatMetric(entry.value) : String(entry.value ?? "")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}