import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { Button, EmptyBlock, FieldLabel, FormError, Input } from "../../../components/ui";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../../components/shadcn/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../../components/shadcn/dropdown-menu";
import { ApiError } from "../../../lib/api";
import { formatNumber, formatRelativeTime } from "../../../lib/format";
import type { Dataset } from "../api";
import { datasetsApi } from "../api";
import { StatusBadge } from "../components";

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "Semua status" },
  { value: "queued", label: "Menunggu" },
  { value: "processing", label: "Memproses" },
  { value: "ready", label: "Siap" },
  { value: "failed", label: "Gagal" },
];

const SORT_OPTIONS: { value: string; label: string; sort: string; order: "asc" | "desc" }[] = [
  { value: "updated_at:desc", label: "Terbaru", sort: "updated_at", order: "desc" },
  { value: "name:asc", label: "Nama A–Z", sort: "name", order: "asc" },
  { value: "name:desc", label: "Nama Z–A", sort: "name", order: "desc" },
  { value: "created_at:desc", label: "Terlama", sort: "created_at", order: "asc" },
];

type DatasetAction = { kind: "rename" | "delete" | "reprocess"; dataset: Dataset } | null;

/** Server-side dataset list with rename/reprocess/delete actions. */
export function DatasetsPage() {
  const { workspaceId = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const sort = searchParams.get("sort") ?? "updated_at";
  const order = searchParams.get("order") === "asc" ? "asc" : "desc";

  const [dialog, setDialog] = useState<DatasetAction>(null);
  const [term, setTerm] = useState(q);

  // Keep the box in sync when the URL changes (back/forward).
  useEffect(() => setTerm(q), [q]);

  function setParams(patch: Record<string, string>, resetPage = true) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (resetPage) next.delete("page");
    setSearchParams(next, { replace: true });
  }

  // Debounce the search box into the URL.
  useEffect(() => {
    if (term === q) return;
    const timer = setTimeout(() => setParams({ q: term }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const { data, isPending, isError } = useQuery({
    queryKey: ["datasets", workspaceId, { page, q, status, sort, order }],
    queryFn: () => datasetsApi.list(workspaceId, { page, q, status, sort, order, perPage: 20 }),
  });

  const items = data?.data ?? [];
  const meta = data?.meta;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.per_page)) : 1;
  const sortValue = `${sort}:${order}`;

  function closeDialog() {
    setDialog(null);
    void queryClient.invalidateQueries({ queryKey: ["datasets", workspaceId] });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold leading-tight">Dataset</h1>
        <Button onClick={() => navigate(`/app/${workspaceId}/datasets/new`)}>Unggah dataset</Button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1">
          <FieldLabel htmlFor="dataset-search">Cari nama</FieldLabel>
          <Input
            id="dataset-search"
            placeholder="Cari dataset..."
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="dataset-status">Status</FieldLabel>
          <select
            id="dataset-status"
            className="min-h-8 w-full rounded-[var(--radius-control)] border border-border bg-surface-raised px-3 text-sm text-foreground"
            value={status}
            onChange={(event) => setParams({ status: event.target.value })}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor="dataset-sort">Urutkan</FieldLabel>
          <select
            id="dataset-sort"
            className="min-h-8 w-full rounded-[var(--radius-control)] border border-border bg-surface-raised px-3 text-sm text-foreground"
            value={sortValue}
            onChange={(event) => {
              const option = SORT_OPTIONS.find((item) => item.value === event.target.value);
              if (option) setParams({ sort: option.sort, order: option.order });
            }}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {meta && <p className="text-sm text-muted-foreground">{formatNumber(meta.total)} dataset</p>}

      <div className="rounded-[var(--radius-card)] border border-border bg-surface-raised">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-active text-xs text-muted-strong">
              <th scope="col" className="px-4 py-2 text-left font-normal">Nama</th>
              <th scope="col" className="px-4 py-2 text-left font-normal">Status</th>
              <th scope="col" className="num px-4 py-2 font-normal">Baris</th>
              <th scope="col" className="num hidden px-4 py-2 font-normal md:table-cell">Kolom</th>
              <th scope="col" className="hidden px-4 py-2 text-left font-normal md:table-cell">Format</th>
              <th scope="col" className="hidden px-4 py-2 text-left font-normal md:table-cell">Diperbarui</th>
              <th scope="col" className="px-4 py-2 text-right font-normal">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-sm text-muted-foreground">Memuat dataset...</td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-sm text-danger">Gagal memuat dataset.</td>
              </tr>
            )}
            {!isPending && !isError && items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-4">
                  <EmptyBlock>
                    {q || status ? "Tidak ada dataset yang cocok." : "Belum ada dataset."}{" "}
                    <Link to={`/app/${workspaceId}/datasets/new`} className="ml-1 font-medium text-primary hover:underline">
                      Unggah dataset pertama
                    </Link>
                  </EmptyBlock>
                </td>
              </tr>
            )}
            {items.map((dataset) => (
              <tr key={dataset.id} className="h-12 border-t border-rule hover:bg-active">
                <td className="px-4">
                  <Link
                    to={`/app/${workspaceId}/datasets/${dataset.id}`}
                    className="font-medium text-foreground hover:underline"
                  >
                    {dataset.name}
                  </Link>
                </td>
                <td className="px-4">
                  <StatusBadge status={dataset.status} />
                </td>
                <td className="num px-4 text-muted-strong">{formatNumber(dataset.current_version.row_count)}</td>
                <td className="num hidden px-4 text-muted-strong md:table-cell">{formatNumber(dataset.current_version.column_count)}</td>
                <td className="hidden px-4 text-muted-strong md:table-cell">{dataset.file_format.toUpperCase()}</td>
                <td className="hidden px-4 text-muted-strong md:table-cell">{formatRelativeTime(dataset.updated_at)}</td>
                <td className="px-4">
                  <div className="flex items-center justify-end gap-2">
                    {dataset.status === "failed" && (
                      <button
                        type="button"
                        className="text-sm font-medium text-primary hover:underline"
                        onClick={() => setDialog({ kind: "reprocess", dataset })}
                      >
                        Proses ulang
                      </button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Aksi untuk ${dataset.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-muted-foreground hover:bg-raised hover:text-foreground"
                        >
                          <MoreHorizontal size={16} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        {[
                          { kind: "rename" as const, label: "Ubah nama" },
                          { kind: "reprocess" as const, label: "Proses ulang" },
                          { kind: "delete" as const, label: "Hapus" },
                        ].map((action) => (
                          <DropdownMenuItem key={action.kind} onSelect={() => setDialog({ kind: action.kind, dataset })}>
                            {action.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta && meta.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>
            {formatNumber((meta.page - 1) * meta.per_page + 1)}–
            {formatNumber(Math.min(meta.page * meta.per_page, meta.total))} dari {formatNumber(meta.total)}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setParams({ page: String(page - 1) }, false)}
            >
              Sebelumnya
            </Button>
            <Button
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => setParams({ page: String(page + 1) }, false)}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      )}

      {dialog && <DatasetDialog dialog={dialog} onClose={closeDialog} />}
    </div>
  );
}

function DatasetDialog({ dialog, onClose }: { dialog: NonNullable<DatasetAction>; onClose: () => void }) {
  const { workspaceId = "" } = useParams();
  const queryClient = useQueryClient();
  const [name, setName] = useState(dialog.dataset.name);
  const [error, setError] = useState<string | null>(null);

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ["datasets", workspaceId] });
    void queryClient.invalidateQueries({ queryKey: ["dataset", dialog.dataset.id] });
  }

  const rename = useMutation({
    mutationFn: () => datasetsApi.rename(dialog.dataset.id, name.trim()),
    onSuccess: () => {
      invalidate();
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === "DATASET_NAME_TAKEN") {
        setError("Nama dataset sudah dipakai di ruang kerja ini.");
        return;
      }
      setError(err instanceof ApiError ? err.message : "Gagal mengubah nama.");
    },
  });

  const remove = useMutation({
    mutationFn: () => datasetsApi.remove(dialog.dataset.id),
    onSuccess: () => {
      invalidate();
      onClose();
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : "Gagal menghapus dataset."),
  });

  const reprocess = useMutation({
    mutationFn: () => datasetsApi.reprocess(dialog.dataset.id),
    onSuccess: () => {
      invalidate();
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === "DATASET_BUSY") {
        setError("Dataset sedang diproses. Tunggu sampai selesai lalu coba lagi.");
        return;
      }
      setError(err instanceof ApiError ? err.message : "Gagal memproses ulang dataset.");
    },
  });

  const pending = rename.isPending || remove.isPending || reprocess.isPending;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        {dialog.kind === "rename" && (
          <>
            <DialogTitle>Ubah nama dataset</DialogTitle>
            <div className="mt-4 space-y-3">
              <div>
                <FieldLabel htmlFor="rename-input">Nama baru</FieldLabel>
                <Input
                  id="rename-input"
                  maxLength={200}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              {error && <FormError>{error}</FormError>}
            </div>
            <DialogActions
              pending={pending}
              confirmLabel="Simpan"
              confirmDisabled={!name.trim()}
              onCancel={onClose}
              onConfirm={() => {
                setError(null);
                rename.mutate();
              }}
            />
          </>
        )}

        {dialog.kind === "delete" && (
          <>
            <DialogTitle>Hapus dataset</DialogTitle>
            <DialogDescription>
              Dataset <span className="text-foreground">{dialog.dataset.name}</span> akan dihapus beserta
              berkasnya setelah masa tenggang. Tindakan ini tidak bisa dibatalkan.
            </DialogDescription>
            {error && <FormError>{error}</FormError>}
            <DialogActions
              pending={pending}
              confirmLabel="Hapus"
              onCancel={onClose}
              onConfirm={() => {
                setError(null);
                remove.mutate();
              }}
            />
          </>
        )}

        {dialog.kind === "reprocess" && (
          <>
            <DialogTitle>Proses ulang dataset</DialogTitle>
            <DialogDescription>
              Memproses ulang <span className="text-foreground">{dialog.dataset.name}</span> akan membuat versi
              baru dari berkas sumber yang sama. Versi lama tetap tersimpan.
            </DialogDescription>
            {error && <FormError>{error}</FormError>}
            <DialogActions
              pending={pending}
              confirmLabel="Proses ulang"
              onCancel={onClose}
              onConfirm={() => {
                setError(null);
                reprocess.mutate();
              }}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DialogActions({
  pending,
  confirmLabel,
  confirmDisabled,
  onCancel,
  onConfirm,
}: {
  pending: boolean;
  confirmLabel: string;
  confirmDisabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}): ReactNode {
  return (
    <div className="mt-6 flex justify-end gap-2">
      <Button variant="secondary" disabled={pending} onClick={onCancel}>
        Batal
      </Button>
      <Button disabled={pending || confirmDisabled} onClick={onConfirm}>
        {pending ? "Memproses..." : confirmLabel}
      </Button>
    </div>
  );
}
