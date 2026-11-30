import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../../../components/shadcn/dialog";
import { Button, EmptyBlock, FieldLabel, FormError, Input } from "../../../components/ui";
import { ApiError } from "../../../lib/api";
import { formatRelativeTime } from "../../../lib/format";
import { dashboardsApi } from "../api";

/** Dashboard gallery (/app/:workspaceId/dashboards). */
export function DashboardsPage() {
  const { workspaceId = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const list = useQuery({
    queryKey: ["dashboards", workspaceId],
    queryFn: () => dashboardsApi.list(workspaceId),
    enabled: Boolean(workspaceId),
  });

  const create = useMutation({
    mutationFn: () => dashboardsApi.create(workspaceId, title.trim(), description.trim()),
    onSuccess: (dashboard) => {
      setOpen(false);
      setTitle("");
      setDescription("");
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ["dashboards", workspaceId] });
      navigate(`/app/${workspaceId}/dashboards/${dashboard.id}`);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Gagal membuat dashboard.");
    },
  });

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setError("Judul dashboard wajib diisi.");
      return;
    }
    setError(null);
    create.mutate();
  }

  const items = list.data?.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold leading-tight">Dashboard</h1>
        <Button onClick={() => setOpen(true)}>Buat dashboard</Button>
      </div>

      {list.isPending && <p className="text-sm text-muted-strong">Memuat...</p>}
      {list.isError && <p className="text-sm text-danger">Gagal memuat dashboard.</p>}
      {!list.isPending && !list.isError && items.length === 0 && (
        <EmptyBlock>
          Belum ada dashboard. Simpan temuan dari halaman{" "}
          <Link to={`/app/${workspaceId}/analysis`} className="ml-1 font-medium text-primary hover:underline">
            Analisis
          </Link>
          .
        </EmptyBlock>
      )}

      {items.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((dashboard) => (
            <li key={dashboard.id}>
              <Link
                to={`/app/${workspaceId}/dashboards/${dashboard.id}`}
                className="block h-full rounded-[var(--radius-card)] border border-border bg-surface-raised p-5 hover:border-control"
              >
                <h2 className="truncate font-medium text-foreground">{dashboard.title}</h2>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-strong">
                  {dashboard.description || "Tanpa deskripsi"}
                </p>
                <p className="mt-3 text-xs text-muted-strong">Diperbarui {formatRelativeTime(dashboard.updated_at)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Dashboard baru</DialogTitle>
          <DialogDescription>Beri nama dashboard, lalu simpan temuan analisis ke dalamnya.</DialogDescription>
          <form onSubmit={onSubmit} className="mt-4 space-y-3">
            <div>
              <FieldLabel htmlFor="dashboard-title">Judul</FieldLabel>
              <Input
                id="dashboard-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={200}
                autoFocus
              />
            </div>
            <div>
              <FieldLabel htmlFor="dashboard-description">Deskripsi (opsional)</FieldLabel>
              <Input
                id="dashboard-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={2000}
              />
            </div>
            {error && <FormError>{error}</FormError>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={create.isPending}>
                Batal
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? "Membuat..." : "Buat"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}