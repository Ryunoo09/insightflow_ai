import { cn } from "../../../lib/cn";
import type { DashboardWidget, LayoutItem, WidgetSize } from "../api";
import { WidgetCard } from "./WidgetCard";

const SPAN: Record<WidgetSize, string> = {
  small: "md:col-span-2 lg:col-span-4",
  medium: "md:col-span-3 lg:col-span-6",
  full: "md:col-span-6 lg:col-span-12",
};

export function widthToSize(width: number): WidgetSize {
  if (width >= 12) return "full";
  if (width >= 6) return "medium";
  return "small";
}

type Props = {
  workspaceId: string;
  dashboardId: string;
  widgets: DashboardWidget[];
  layout: LayoutItem[];
  onResize: (widgetId: string, size: WidgetSize) => void;
};

/**
 * 12-column desktop / 6-column tablet / single-column mobile grid (PLAN-007
 * TASK-703). CSS grid flow keeps it dependency-free: `x`/`y` are persisted for
 * the API shape, but visual order follows the layout array.
 */
export function DashboardGrid({ workspaceId, dashboardId, widgets, layout, onResize }: Props) {
  const order = new Map(layout.map((item, index) => [item.widget_id, index]));
  const widths = new Map(layout.map((item) => [item.widget_id, item.w]));
  const ordered = [...widgets].sort((a, b) => {
    const ai = order.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const bi = order.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    return ai - bi;
  });

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12">
      {ordered.map((widget) => {
        const width = widths.get(widget.id) ?? 6;
        return (
          <div key={widget.id} className={cn("min-w-0", SPAN[widthToSize(width)])}>
            <WidgetCard
              workspaceId={workspaceId}
              dashboardId={dashboardId}
              widget={widget}
              width={width}
              onResize={(size) => onResize(widget.id, size)}
            />
          </div>
        );
      })}
    </div>
  );
}