import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { Card, EmptyBlock } from "../../../components/ui";
import { ApiError } from "../../../lib/api";
import { WIDGET_WIDTH, dashboardsApi, type DashboardWidget, type LayoutItem, type WidgetSize } from "../api";
import { DashboardGrid } from "../components/DashboardGrid";

/** One dashboard's widget grid (/app/:workspaceId/dashboards/:dashboardId). */
export function DashboardDetailPage() {
  const { workspaceId = "", dashboardId = "" } = useParams();
  const { data, isPending, error } = useQuery({
    queryKey: ["dashboard", dashboardId],
    queryFn: () => dashboardsApi.get(dashboardId),
    enabled: Boolean(dashboardId),
  });

  const [layout, setLayout] = useState<LayoutItem[]>([]);
  const dirty = useRef(false);

  // Server layout is the source of truth; local state only diverges on resize.
  useEffect(() => {
    if (!data) return;
    dirty.current = false;
    setLayout(normalizeLayout(data.widgets, data.layout_json));
  }, [data]);

  const { mutate: saveLayout, isPending: saving, isError: saveFailed } = useMutation({
    mutationFn: (next: LayoutItem[]) => dashboardsApi.updateLayout(dashboardId, next),
    onSuccess: () => {
      dirty.current = false;
    },
  });

  // Debounced 1 second after the last resize (PLAN-007 TASK-703).
  useEffect(() => {
    if (!dirty.current) return;
    const timer = window.setTimeout(() => saveLayout(layout), 1000);
    return () => window.clearTimeout(timer);
  }, [layout, saveLayout]);

  function resize(widgetId: string, size: WidgetSize) {
    dirty.current = true;
    setLayout((current) =>
      current.map((item) => (item.widget_id === widgetId ? { ...item, w: WIDGET_WIDTH[size] } : item)),
    );
  }

  if (isPending) return <p className="text-sm text-muted-strong">Memuat...</p>;

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <Card className="space-y-2">
        <h1 className="text-xl font-semibold">Dashboard tidak tersedia</h1>
        <p className="text-sm text-muted-strong">
          {notFound ? "Dashboard tidak ditemukan atau kamu tidak punya akses." : "Gagal memuat dashboard."}
        </p>
        <Link to={`/app/${workspaceId}/dashboards`} className="text-sm font-medium text-primary hover:underline">
          Kembali ke daftar dashboard
        </Link>
      </Card>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold leading-tight">{data.title}</h1>
          {data.description && <p className="mt-1 text-sm text-muted-strong">{data.description}</p>}
        </div>
        <Link to={`/app/${workspaceId}/dashboards`} className="text-sm font-medium text-primary hover:underline">
          Semua dashboard
        </Link>
      </div>

      {saveFailed && <p className="text-sm text-danger">Tata letak gagal disimpan. Coba ubah ukuran lagi.</p>}
      {saving && <p className="text-xs text-muted-strong">Menyimpan tata letak...</p>}

      {data.widgets.length === 0 ? (
        <EmptyBlock>
          Belum ada widget. Simpan temuan dari halaman{" "}
          <Link to={`/app/${workspaceId}/analysis`} className="ml-1 font-medium text-primary hover:underline">
            Analisis
          </Link>
          .
        </EmptyBlock>
      ) : (
        <DashboardGrid
          workspaceId={workspaceId}
          dashboardId={dashboardId}
          widgets={data.widgets}
          layout={layout}
          onResize={resize}
        />
      )}
    </div>
  );
}

/** Ensures every widget has a layout entry and drops stale ids. */
function normalizeLayout(widgets: DashboardWidget[], raw: LayoutItem[]): LayoutItem[] {
  const persisted = new Map((Array.isArray(raw) ? raw : []).map((item) => [item.widget_id, item]));
  return widgets.map((widget, index) => {
    const item = persisted.get(widget.id);
    return item ?? { widget_id: widget.id, x: 0, y: index * 4, w: WIDGET_WIDTH.medium, h: 4 };
  });
}