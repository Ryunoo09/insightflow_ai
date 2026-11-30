import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../../../components/shadcn/dialog";
import { Button, FieldLabel, FormError, Input } from "../../../components/ui";
import { ApiError } from "../../../lib/api";
import { dashboardsApi, type ChartDocument } from "../api";

const NEW_DASHBOARD = "__new__";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  /** Saved widget title (usually the chart title). */
  title: string;
  /** Stored tool call; must include `dataset_id` so rerun can resolve the version. */
  querySpec: Record<string, unknown>;
  chartDocument: ChartDocument;
  widgetType: string;
};

/** Saves one analysis result onto an existing or brand-new dashboard. */
export function SaveFindingModal({
  open,
  onOpenChange,
  workspaceId,
  title,
  querySpec,
  chartDocument,
  widgetType,
}: Props) {
  const queryClient = useQueryClient();
  const [target, setTarget] = useState(NEW_DASHBOARD);
  const [newTitle, setNewTitle] = useState(title);
  const [error, setError] = useState<string | null>(null);

  const dashboards = useQuery({
    queryKey: ["dashboards", workspaceId],
    queryFn: () => dashboardsApi.list(workspaceId),
    enabled: open && Boolean(workspaceId),
  });

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNewTitle(title);
    setTarget(dashboards.data?.data[0]?.id ?? NEW_DASHBOARD);
  }, [open, title, dashboards.data]);

  const save = useMutation({
    mutationFn: async () => {
      const dashboardId =
        target === NEW_DASHBOARD
          ? (await dashboardsApi.create(workspaceId, newTitle.trim(), "")).id
          : target;
      return dashboardsApi.addWidget(dashboardId, {
        title,
        widget_type: widgetType,
        query_spec_json: querySpec,
        chart_spec_json: chartDocument,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["dashboards", workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onOpenChange(false);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Gagal menyimpan temuan.");
    },
  });

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (target === NEW_DASHBOARD && !newTitle.trim()) {
      setError("Judul dashboard baru wajib diisi.");
      return;
    }
    setError(null);
    save.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Simpan ke dashboard</DialogTitle>
        <DialogDescription>Pilih dashboard yang ada, atau buat dashboard baru.</DialogDescription>
        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <div>
            <FieldLabel htmlFor="save-dashboard">Dashboard</FieldLabel>
            <select
              id="save-dashboard"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              className="min-h-8 w-full rounded-[var(--radius-control)] border border-control bg-surface-raised px-3 text-sm text-foreground"
            >
              {(dashboards.data?.data ?? []).map((dashboard) => (
                <option key={dashboard.id} value={dashboard.id}>
                  {dashboard.title}
                </option>
              ))}
              <option value={NEW_DASHBOARD}>+ Dashboard baru</option>
            </select>
          </div>
          {target === NEW_DASHBOARD && (
            <div>
              <FieldLabel htmlFor="save-dashboard-title">Judul dashboard baru</FieldLabel>
              <Input
                id="save-dashboard-title"
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                maxLength={200}
              />
            </div>
          )}
          {error && <FormError>{error}</FormError>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={save.isPending}>
              Batal
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}