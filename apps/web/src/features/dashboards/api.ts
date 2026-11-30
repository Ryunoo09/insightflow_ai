import type { ChartResult, ChartSpec } from "../../components/charts/chartUtils";
import { api } from "../../lib/api";

/** One widget's persisted chart plus the data it was drawn from. */
export type ChartDocument = { chart_spec: ChartSpec; result: ChartResult };

export type LayoutItem = { widget_id: string; x: number; y: number; w: number; h: number };

/** Grid widths on the 12-column desktop layout. */
export const WIDGET_WIDTH = { small: 4, medium: 6, full: 12 } as const;
export type WidgetSize = keyof typeof WIDGET_WIDTH;

export type DashboardWidget = {
  id: string;
  dashboard_id: string;
  title: string;
  widget_type: string;
  /** Stored tool call; `dataset_id` lets the server resolve the active version. */
  query_spec_json: Record<string, unknown> & { dataset_id?: string };
  /** Either a ChartDocument, or a bare ChartSpec from older payloads. */
  chart_spec_json: unknown;
  created_at: string;
  updated_at: string;
};

export type Dashboard = {
  id: string;
  workspace_id: string;
  title: string;
  description: string;
  layout_json: LayoutItem[];
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type DashboardDetail = Dashboard & { widgets: DashboardWidget[] };

export type AddWidgetInput = {
  title: string;
  widget_type: string;
  query_spec_json: Record<string, unknown>;
  chart_spec_json: ChartDocument;
};

export type RerunResult = {
  widget: DashboardWidget;
  warning?: { code: string; message: string };
};

/** Reads a widget's chart payload, tolerating a bare ChartSpec. */
export function readChartDocument(raw: unknown): ChartDocument | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const chart = (obj.chart_spec ?? raw) as ChartSpec;
  const result = (obj.result ?? null) as ChartResult | null;
  if (!chart || !chart.kind || !result) return null;
  return { chart_spec: chart, result };
}

export const dashboardsApi = {
  list: (workspaceId: string) =>
    api<{ data: Dashboard[]; meta: { total: number } }>(
      `/dashboards?workspace_id=${encodeURIComponent(workspaceId)}`,
    ),

  create: (workspaceId: string, title: string, description = "") =>
    api<Dashboard>("/dashboards", { method: "POST", body: { workspace_id: workspaceId, title, description } }),

  get: (dashboardId: string) => api<DashboardDetail>(`/dashboards/${dashboardId}`),

  updateLayout: (dashboardId: string, layout: LayoutItem[]) =>
    api<Dashboard>(`/dashboards/${dashboardId}/layout`, { method: "PUT", body: { layout_json: layout } }),

  addWidget: (dashboardId: string, input: AddWidgetInput) =>
    api<DashboardWidget>(`/dashboards/${dashboardId}/widgets`, { method: "POST", body: input }),

  deleteWidget: (dashboardId: string, widgetId: string) =>
    api<void>(`/dashboards/${dashboardId}/widgets/${widgetId}`, { method: "DELETE" }),

  rerunWidget: (dashboardId: string, widgetId: string) =>
    api<RerunResult>(`/dashboards/${dashboardId}/widgets/${widgetId}/rerun`, { method: "POST" }),
};