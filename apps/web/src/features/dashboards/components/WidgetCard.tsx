import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, MoreHorizontal, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";

import { ChartRenderer } from "../../../components/charts/ChartRenderer";
import type { ChartResult } from "../../../components/charts/chartUtils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../components/shadcn/dropdown-menu";
import { Badge, Button, Card } from "../../../components/ui";
import { formatNumber, formatRelativeTime } from "../../../lib/format";
import { WIDGET_WIDTH, dashboardsApi, readChartDocument, type DashboardWidget, type WidgetSize } from "../api";
import { useWidgetRerun } from "../hooks/useWidgetRerun";

type Props = {
  workspaceId: string;
  dashboardId: string;
  widget: DashboardWidget;
  width: number;
  onResize: (size: WidgetSize) => void;
};

const SIZES: { size: WidgetSize; label: string }[] = [
  { size: "small", label: "Ukuran kecil" },
  { size: "medium", label: "Ukuran sedang" },
  { size: "full", label: "Lebar penuh" },
];

export function WidgetCard({ workspaceId, dashboardId, widget, width, onResize }: Props) {
  const queryClient = useQueryClient();
  const { rerun, isPending, warning } = useWidgetRerun(dashboardId);
  const document = readChartDocument(widget.chart_spec_json);
  const kind = document?.chart_spec.kind as string | undefined;
  const datasetId = widget.query_spec_json?.dataset_id;

  const remove = useMutation({
    mutationFn: () => dashboardsApi.deleteWidget(dashboardId, widget.id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["dashboard", dashboardId] }),
  });

  return (
    <Card className="flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-medium text-foreground">{widget.title}</h3>
          <Badge variant="outline" className="mt-1">
            {widget.widget_type}
          </Badge>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Aksi widget ${widget.title}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-muted-strong hover:bg-active hover:text-foreground"
          >
            <MoreHorizontal size={16} strokeWidth={1.5} aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {SIZES.map(({ size, label }) => (
              <DropdownMenuItem
                key={size}
                onSelect={() => onResize(size)}
                className={width === WIDGET_WIDTH[size] ? "text-accent-ink" : undefined}
              >
                {label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem
              className="text-danger"
              onSelect={() => {
                if (window.confirm("Hapus widget ini dari dashboard?")) remove.mutate();
              }}
            >
              Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-3 flex-1">
        {document && kind && kind !== "table" && kind !== "kpi" ? (
          <ChartRenderer chart={document.chart_spec} result={document.result} height={200} />
        ) : document ? (
          <MetricValue result={document.result} />
        ) : (
          <p className="py-6 text-center text-sm text-muted-strong">Belum ada data. Jalankan kalkulasi ulang.</p>
        )}
      </div>

      {warning && (
        <p role="status" className="mt-2 rounded-[var(--radius-control)] bg-pill-warning-bg px-2 py-1 text-xs text-pill-warning-ink">
          {warning}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-rule pt-2 text-xs text-muted-strong">
        <span>Diperbarui {formatRelativeTime(widget.updated_at)}</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" className="h-7 px-2 text-xs" onClick={() => rerun(widget.id)} disabled={isPending}>
            {isPending ? (
              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw size={12} aria-hidden="true" />
            )}
            Kalkulasi ulang
          </Button>
          {datasetId && (
            <Link
              to={`/app/${workspaceId}/datasets/${datasetId}`}
              className="inline-flex items-center gap-1 rounded-[var(--radius-control)] px-2 py-1 font-medium text-accent-ink hover:bg-raised"
            >
              <ExternalLink size={12} strokeWidth={1.5} aria-hidden="true" />
              Buka sumber
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}

/** Big number used when a widget is a KPI rather than a chart. */
function MetricValue({ result }: { result: ChartResult }) {
  const first = result.rows[0];
  const column = result.columns.find((candidate) => Number.isFinite(Number(first?.[candidate.name])));
  const value = column ? Number(first?.[column.name]) : Number.NaN;
  if (!column || !Number.isFinite(value)) {
    return <p className="py-6 text-center text-sm text-muted-strong">Data tidak dapat divisualisasikan.</p>;
  }
  return (
    <div className="py-4">
      <p className="num text-[32px] leading-none text-foreground">{formatNumber(value)}</p>
      <p className="mt-1 text-xs text-muted-strong">
        {column.name} · {result.row_count.toLocaleString("id-ID")} baris
      </p>
    </div>
  );
}