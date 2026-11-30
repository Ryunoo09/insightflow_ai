import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Button, Card, EmptyBlock, FieldLabel, FormError, Input } from "../../../components/ui";
import { ApiError } from "../../../lib/api";
import { formatRelativeTime } from "../../../lib/format";
import { datasetsApi } from "../../datasets/api";
import { analysisApi } from "../api";

/** Lists a workspace's analysis sessions and starts a new one. */
export function AnalysisListPage() {
  const { workspaceId = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [datasetId, setDatasetId] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);

  const sessions = useQuery({
    queryKey: ["analysis-sessions", workspaceId],
    queryFn: () => analysisApi.list(workspaceId),
    enabled: Boolean(workspaceId),
  });

  const datasets = useQuery({
    queryKey: ["datasets", workspaceId, "ready"],
    queryFn: () => datasetsApi.list(workspaceId, { status: "ready", perPage: 100 }),
    enabled: Boolean(workspaceId),
  });

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!datasetId) {
      setError("Pilih dataset yang akan dianalisis.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const session = await analysisApi.create(workspaceId, datasetId, title);
      await queryClient.invalidateQueries({ queryKey: ["analysis-sessions", workspaceId] });
      navigate(`/app/${workspaceId}/analysis/${session.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal membuat sesi analisis.");
    } finally {
      setCreating(false);
    }
  }

  const ready = datasets.data?.data ?? [];
  const items = sessions.data?.data ?? [];
  const showComposer = composerOpen || (!sessions.isPending && items.length === 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold leading-tight">Analisis</h1>
        {!showComposer && <Button onClick={() => setComposerOpen(true)}>Sesi baru</Button>}
      </div>

      {showComposer && (
        <Card>
          <h2 className="text-base font-semibold">Sesi baru</h2>
          <form onSubmit={onCreate} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="analysis-dataset">Dataset</FieldLabel>
                <select
                  id="analysis-dataset"
                  value={datasetId}
                  onChange={(event) => setDatasetId(event.target.value)}
                  className="min-h-8 w-full rounded-[var(--radius-control)] border border-border bg-surface-raised px-3 text-sm text-foreground"
                >
                  <option value="">Pilih dataset...</option>
                  {ready.map((dataset) => (
                    <option key={dataset.id} value={dataset.id}>
                      {dataset.name}
                    </option>
                  ))}
                </select>
                {ready.length === 0 && !datasets.isPending && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Belum ada dataset siap.{" "}
                    <Link to={`/app/${workspaceId}/datasets`} className="font-medium text-primary hover:underline">
                      Unggah dataset
                    </Link>{" "}
                    terlebih dahulu.
                  </p>
                )}
              </div>
              <div>
                <FieldLabel htmlFor="analysis-title">Judul sesi (opsional)</FieldLabel>
                <Input
                  id="analysis-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={200}
                  placeholder="Analisis penjualan"
                />
              </div>
            </div>
            {error && <FormError>{error}</FormError>}
            <div className="flex items-center gap-2">
              <Button type="submit" disabled={creating}>
                {creating ? "Membuat..." : "Mulai analisis"}
              </Button>
              {composerOpen && (
                <Button type="button" variant="ghost" onClick={() => setComposerOpen(false)}>
                  Batal
                </Button>
              )}
            </div>
          </form>
        </Card>
      )}

      <section className="space-y-2">
        {sessions.isPending && <p className="text-sm text-muted-foreground">Memuat...</p>}
        {sessions.isError && <p className="text-sm text-danger">Gagal memuat sesi analisis.</p>}
        {!sessions.isPending && !sessions.isError && items.length === 0 && (
          <EmptyBlock>
            Belum ada sesi. Mulai dari{" "}
            <Link to={`/app/${workspaceId}/datasets`} className="ml-1 font-medium text-primary hover:underline">
              dataset
            </Link>
            .
          </EmptyBlock>
        )}
        {items.length > 0 && (
          <ul className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface-raised">
            {items.map((session) => (
              <li key={session.id} className="border-b border-rule last:border-b-0">
                <Link
                  to={`/app/${workspaceId}/analysis/${session.id}`}
                  className="flex min-h-14 items-center gap-3 px-4 text-sm hover:bg-raised"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-foreground">{session.title}</span>
                    <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
                      {session.dataset_id.slice(0, 8)}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatRelativeTime(session.updated_at)}</span>
                  <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}