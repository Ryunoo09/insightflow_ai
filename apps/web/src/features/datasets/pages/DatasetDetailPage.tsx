import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Button, Card, FormError, KpiStrip } from "../../../components/ui";
import { ApiError } from "../../../lib/api";
import { formatNumber } from "../../../lib/format";
import { analysisApi } from "../../analysis/api";
import { datasetsApi } from "../api";
import { StatusBadge } from "../components";

/** Dataset detail with live status polling (/app/:workspaceId/datasets/:datasetId). */
export function DatasetDetailPage() {
  const { workspaceId = "", datasetId = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isPending, error } = useQuery({
    queryKey: ["dataset", datasetId],
    queryFn: () => datasetsApi.get(datasetId),
    // Keep polling until the pipeline reaches a terminal state.
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "queued" || status === "processing" ? 2000 : false;
    },
  });

  const busy = data?.status === "queued" || data?.status === "processing";

  const reprocess = useMutation({
    mutationFn: () => datasetsApi.reprocess(datasetId),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ["dataset", datasetId] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === "DATASET_BUSY") {
        setActionError("Dataset sedang diproses. Tunggu sampai selesai lalu coba lagi.");
        return;
      }
      setActionError(err instanceof ApiError ? err.message : "Gagal memproses ulang dataset.");
    },
  });

  const startAnalysis = useMutation({
    mutationFn: () => analysisApi.create(workspaceId, datasetId, `Analisis ${data?.name ?? "dataset"}`.slice(0, 200)),
    onSuccess: (session) => navigate(`/app/${workspaceId}/analysis/${session.id}`),
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : "Gagal memulai analisis.");
    },
  });

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Memuat...</p>;
  }

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <Card className="space-y-2">
        <h1 className="text-xl font-semibold">Dataset tidak tersedia</h1>
        <p className="text-sm text-muted-foreground">
          {notFound ? "Dataset tidak ditemukan atau kamu tidak punya akses." : "Gagal memuat dataset."}
        </p>
        <Link to={`/app/${workspaceId}/datasets`} className="text-sm font-medium text-primary hover:underline">
          Kembali ke daftar dataset
        </Link>
      </Card>
    );
  }

  const version = data.current_version;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-muted-foreground">
          <Link to={`/app/${workspaceId}/datasets`} className="hover:underline">
            Dataset
          </Link>
          <span aria-hidden="true"> / </span>
          {data.name}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-[22px] font-semibold leading-tight">{data.name}</h1>
          <StatusBadge status={data.status} />
          <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">{data.file_format.toUpperCase()}</span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              disabled={busy || reprocess.isPending}
              onClick={() => {
                setActionError(null);
                reprocess.mutate();
              }}
            >
              {reprocess.isPending ? "Memproses..." : "Proses ulang"}
            </Button>
            <Link
              to={`/app/${workspaceId}/datasets/${datasetId}/explorer`}
              className="inline-flex min-h-8 items-center rounded-[var(--radius-control)] border border-control px-3 text-sm font-medium text-foreground hover:bg-raised"
            >
              Explorer
            </Link>
            {data.status === "ready" && (
              <Button
                disabled={startAnalysis.isPending}
                onClick={() => {
                  setActionError(null);
                  startAnalysis.mutate();
                }}
              >
                {startAnalysis.isPending ? "Membuka..." : "Analisis AI"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {actionError && <FormError>{actionError}</FormError>}

      {data.status === "failed" && version.error && (
        <Card className="border-danger">
          <h2 className="text-base font-semibold text-danger">Pemrosesan gagal</h2>
          <p className="mt-1 text-sm text-muted-foreground">{version.error.message}</p>
          <p className="mt-1 text-xs text-muted-foreground">Kode: {version.error.code}</p>
        </Card>
      )}

      <KpiStrip
        items={[
          { label: "Baris", value: formatNumber(version.row_count) },
          { label: "Kolom", value: formatNumber(version.column_count) },
          {
            label: "Skor kualitas",
            value: typeof data.quality_score === "number" ? Math.round(data.quality_score) : "—",
            unit: typeof data.quality_score === "number" ? "/ 100" : undefined,
          },
        ]}
      />

      <Card>
        <h2 className="text-base font-semibold">Detail berkas</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <Detail label="Nama berkas asli" value={data.original_filename} />
          <Detail label="Versi" value={`v${version.version_no}`} />
          <Detail label="Ukuran sumber" value={formatBytes(version.source_size_bytes)} />
          <Detail label="Diunggah" value={new Date(data.created_at).toLocaleString("id-ID")} />
        </dl>
        {(data.status === "queued" || data.status === "processing") && (
          <p className="mt-4 text-sm text-muted-foreground">
            Sedang diproses. Halaman ini memperbarui otomatis.
          </p>
        )}
      </Card>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-foreground">{value}</dd>
    </div>
  );
}

function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
