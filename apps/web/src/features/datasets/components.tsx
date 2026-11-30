import { useRef, useState, type DragEvent } from "react";

import { cn } from "../../lib/cn";
import { Button, StatusPill } from "../../components/ui";

const STATUS_LABEL: Record<string, string> = {
  queued: "Menunggu",
  processing: "Memproses",
  ready: "Siap",
  failed: "Gagal",
};

const STATUS_TONE: Record<string, "neutral" | "warning" | "positive" | "negative"> = {
  queued: "neutral",
  processing: "warning",
  ready: "positive",
  failed: "negative",
};

export function StatusBadge({ status }: { status: string }) {
  return <StatusPill tone={STATUS_TONE[status] ?? "neutral"}>{STATUS_LABEL[status] ?? status}</StatusPill>;
}

export function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuenow={percent}>
      <div className="h-full bg-primary-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

type DropzoneProps = {
  onFile: (file: File) => void;
  disabled?: boolean;
};

/** Drag-and-drop (or click) picker restricted to CSV and XLSX. */
export function Dropzone({ onFile, disabled }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center",
        dragging ? "border-primary bg-surface" : "border-border bg-surface-raised",
      )}
    >
      <p className="text-sm text-muted-foreground">
        Seret file ke sini, atau pilih dari komputer.
      </p>
      <p className="text-xs text-muted-foreground">CSV (maks. 50 MB) atau XLSX (maks. 20 MB)</p>
      <Button variant="ghost" disabled={disabled} onClick={() => inputRef.current?.click()}>
        Pilih file
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
