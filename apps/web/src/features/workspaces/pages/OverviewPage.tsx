import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Button, Card, EmptyBlock, KpiStrip } from "../../../components/ui";
import { ApiError } from "../../../lib/api";
import { formatNumber, formatRelativeTime } from "../../../lib/format";
import { analysisApi } from "../../analysis/api";
import { StatusBadge } from "../../datasets/components";
import { datasetsApi } from "../../datasets/api";
import { workspacesApi } from "../api";

/** Workspace landing screen: what is here, and what to do next. */
export function OverviewPage() {
  const { workspaceId = "" } = useParams();
  const navigate = useNavigate();
  const workspace = useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: () => workspacesApi.get(workspaceId),
  });
  const datasets = useQuery({
    queryKey: ["datasets", workspaceId, "overview"],
    queryFn: () => datasetsApi.list(workspaceId, { perPage: 5, sort: "updated_at", order: "desc" }),
    enabled: Boolean(workspaceId),
  });
  const ready = useQuery({
    queryKey: ["datasets", workspaceId, "overview-ready"],
    queryFn: () => datasetsApi.list(workspaceId, { status: "ready", perPage: 1 }),
    enabled: Boolean(workspaceId),
  });
  const sessions = useQuery({
    queryKey: ["analysis-sessions", workspaceId],
    queryFn: () => analysisApi.list(workspaceId),
    enabled: Boolean(workspaceId),
  });

  if (workspace.isPending) {
    return <p className="text-sm text-muted-foreground">Memuat...</p>;
  }

  if (workspace.error) {
    const notFound = workspace.error instanceof ApiError && workspace.error.status === 404;
    return (
      <Card className="space-y-2">
        <h1 className="text-[22px] font-semibold">Ruang kerja tidak tersedia</h1>
        <p className="text-sm text-muted-foreground">
          {notFound ? "Ruang kerja tidak ditemukan atau kamu tidak punya akses." : "Gagal memuat ruang kerja."}
        </p>
        <Link to="/app" className="text-sm font-medium text-primary hover:underline">
          Pilih ruang kerja lain
        </Link>
      </Card>
    );
  }

  const items = datasets.data?.data ?? [];
  const totalDatasets = datasets.data?.meta.total ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold leading-tight">{workspace.data.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {totalDatasets > 0
              ? `${formatNumber(totalDatasets)} dataset di ruang kerja ini. Lanjutkan dari dataset terakhir.`
              : "Belum ada data di ruang kerja ini. Unggah satu file untuk memulai."}
          </p>
        </div>
        <Button onClick={() => navigate(`/app/${workspaceId}/datasets/new`)}>Unggah dataset</Button>
      </div>

      <KpiStrip
        items={[
          { label: "Dataset", value: formatNumber(datasets.data?.meta.total) },
          { label: "Siap dianalisis", value: formatNumber(ready.data?.meta.total) },
          { label: "Sesi analisis", value: formatNumber(sessions.data?.meta.total) },
          { label: "Run 7 hari", value: <span className="text-sm text-muted-foreground">—</span> },
        ]}
      />
      <p className="-mt-3 text-xs text-muted-foreground">Belum tersedia.</p>

      <Card>
        <h2 className="text-base font-semibold">Langkah berikutnya</h2>
        {totalDatasets === 0 ? (
          <div className="mt-3 space-y-4">
            <p className="text-sm text-muted-foreground">
              Unggah CSV atau XLSX, periksa kualitasnya, lalu ajukan pertanyaan dalam bahasa sehari-hari.
            </p>
            <ol className="grid gap-3 sm:grid-cols-3">
              {["Unggah dataset", "Jelajahi isinya", "Tanya dengan bahasa biasa"].map((step, index) => (
                <li key={step} className="flex items-baseline gap-2.5">
                  <span className="num text-xs font-semibold text-accent-ink">{index + 1}</span>
                  <span className="text-sm text-foreground">{step}</span>
                </li>
              ))}
            </ol>
            <div className="border-t border-rule pt-3">
              <Link to={`/app/${workspaceId}/datasets`} className="text-sm font-medium text-primary hover:underline">
                Kelola dataset
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{items[0]?.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatNumber(items[0]?.current_version.row_count)} baris ·{" "}
                {formatNumber(items[0]?.current_version.column_count)} kolom · diperbarui{" "}
                {items[0] ? formatRelativeTime(items[0].updated_at) : "—"}
              </p>
            </div>
            <Button asChild variant="secondary">
              <Link to={`/app/${workspaceId}/analysis`}>Analisis</Link>
            </Button>
          </div>
        )}
      </Card>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Terakhir dibuka</h2>
        {items.length === 0 ? (
          <EmptyBlock>
            <Link to={`/app/${workspaceId}/datasets`} className="font-medium text-primary hover:underline">
              Unggah dataset pertama
            </Link>
          </EmptyBlock>
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-surface-raised">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-active text-xs text-muted-strong">
                  <th scope="col" className="px-4 py-2 text-left font-normal">Nama</th>
                  <th scope="col" className="px-4 py-2 text-left font-normal">Status</th>
                  <th scope="col" className="num px-4 py-2 font-normal">Baris</th>
                  <th scope="col" className="px-4 py-2 text-left font-normal">Diperbarui</th>
                  <th scope="col" className="px-4 py-2 text-right font-normal">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((dataset) => (
                  <tr key={dataset.id} className="border-t border-rule hover:bg-active">
                    <td className="px-4 py-3">
                      <Link to={`/app/${workspaceId}/datasets/${dataset.id}`} className="font-medium hover:underline">
                        {dataset.name}
                      </Link>
                      <span className="ml-2 font-mono text-xs text-muted-strong">{dataset.id.slice(0, 8)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={dataset.status} />
                    </td>
                    <td className="num px-4 py-3 text-muted-strong">{formatNumber(dataset.current_version.row_count)}</td>
                    <td className="px-4 py-3 text-muted-strong">{formatRelativeTime(dataset.updated_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/app/${workspaceId}/datasets/${dataset.id}`} className="text-sm font-medium text-primary hover:underline">
                        Buka
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}