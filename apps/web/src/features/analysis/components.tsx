import { useState } from "react";

import { ChartRenderer } from "../../components/charts/ChartRenderer";
import { Button } from "../../components/ui";
import { cn } from "../../lib/cn";
import type { AnalysisPlan, ChartSpec, ResultEnvelope } from "./api";

/** The four stages the engine reports through `stage_start` (Plan 06 §5). */
export const STAGES: { key: string; label: string }[] = [
  { key: "planning", label: "Menyusun rencana" },
  { key: "computing", label: "Menghitung data" },
  { key: "narrating", label: "Menyusun ringkasan" },
  { key: "done", label: "Selesai" },
];

export type RunStatus = "idle" | "running" | "done" | "failed";

/** Vertical progress list. Reads the current stage name from an SSE frame. */
export function StageIndicator({ stage, status }: { stage: string | null; status: RunStatus }) {
  const current = status === "done" ? STAGES.length : Math.max(0, STAGES.findIndex((s) => s.key === stage));
  return (
    <ol className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-label="Progres analisis">
      {STAGES.map((item, index) => {
        const done = status === "done" || index < current;
        const active = status === "running" && index === current;
        const failed = status === "failed" && index === current;
        return (
          <li key={item.key} className="flex items-center gap-2">
            <span
              aria-hidden
              className={cn(
                "inline-block h-2.5 w-2.5 rounded-full",
                done && "bg-success",
                active && "motion-safe:animate-pulse bg-accent",
                failed && "bg-danger",
                !done && !active && !failed && "bg-border",
              )}
            />
            <span
              className={cn(
                "text-muted-foreground",
                (done || active) && "text-foreground",
                failed && "text-danger",
              )}
              aria-current={active ? "step" : undefined}
            >
              {item.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Accordion exposing the exact plan behind a computed answer (Plan 06 §9 risk 5). */
export function PlanPanel({ plan, repairAttempts }: { plan: AnalysisPlan; repairAttempts?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-md border border-border bg-surface text-sm">
      <button
        type="button"
        className="flex w-full items-center justify-between px-3 py-2 text-left font-medium"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>Rencana perhitungan</span>
        <span className="text-muted-foreground">{open ? "Tutup" : "Lihat"}</span>
      </button>
      {open && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-border px-3 py-2">
          <Row label="Tool" value={plan.tool} />
          <Row label="Kolom" value={plan.column} />
          <Row label="Agregasi" value={plan.aggregation} />
          {plan.group_by && <Row label="Kelompok" value={plan.group_by} />}
          {plan.bucket && <Row label="Bucket" value={plan.bucket} />}
          {plan.filters && Object.keys(plan.filters).length > 0 && (
            <Row
              label="Filter"
              value={Object.entries(plan.filters)
                .map(([key, value]) => `${key} = ${value}`)
                .join(", ")}
            />
          )}
          <Row label="Maksud" value={plan.intent} />
          {repairAttempts !== undefined && repairAttempts > 1 && (
            <Row label="Perbaikan" value={`${repairAttempts - 1}x retry`} />
          )}
        </dl>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words text-foreground">{value}</dd>
    </>
  );
}

/** Popover with the aggregate rows the narrative was derived from. */
export function EvidenceViewer({ result }: { result: ResultEnvelope }) {
  const [open, setOpen] = useState(false);
  const columns = result.columns.map((column) => column.name);
  return (
    <div className="rounded-md border border-border bg-surface text-sm">
      <button
        type="button"
        className="flex w-full items-center justify-between px-3 py-2 text-left font-medium"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>Bukti data ({result.row_count} baris)</span>
        <span className="text-muted-foreground">{open ? "Tutup" : "Lihat"}</span>
      </button>
      {open && (
        <div className="max-h-72 overflow-auto border-t border-border">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 bg-surface-raised">
              <tr>
                {columns.map((name) => (
                  <th key={name} scope="col" className="border-b border-border px-3 py-2 text-left font-medium">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, index) => (
                <tr key={index}>
                  {columns.map((name) => (
                    <td key={name} className="border-b border-border px-3 py-1.5 tabular-nums">
                      {formatCell(row[name])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") return value.toLocaleString("id-ID", { maximumFractionDigits: 4 });
  return String(value);
}

/** Deterministic chart renderer. The engine picks `kind`; Recharts draws it. */
export function ChartCard({ chart, result }: { chart: ChartSpec; result: ResultEnvelope }) {
  if (chart.kind === "table") return null;
  return (
    <figure className="rounded-md border border-border bg-surface p-3">
      <figcaption className="mb-2 text-sm font-medium">{chart.title}</figcaption>
      <ChartRenderer chart={chart} result={result} />
      <p className="mt-2 text-xs text-muted-foreground">{chart.reason}</p>
    </figure>
  );
}

/** Signature element: the three-step trail that lets a reader check where an answer came from. */
export function EvidenceTrail({ plan, result, grounded }: { plan?: AnalysisPlan; result?: ResultEnvelope; grounded?: boolean }) {
  const steps = [
    { label: "Rencana", value: plan ? <span className="font-mono text-accent-ink">{plan.tool}</span> : "—" },
    { label: "Hasil", value: result ? `${result.row_count.toLocaleString("id-ID")} baris` : "—" },
    {
      label: "Grounding",
      value:
        grounded === undefined ? "—" : grounded ? "Terverifikasi" : "Perlu dicek",
    },
  ];
  return (
    <ol className="grid grid-cols-3 divide-x divide-rule overflow-hidden rounded-[var(--radius-card)] border border-rule bg-raised text-xs">
      {steps.map((step) => (
        <li key={step.label} className="px-3 py-2">
          <span className="block text-muted-foreground">{step.label}</span>
          <span className={cn("mt-0.5 block truncate", step.label === "Grounding" && grounded === false ? "text-warning" : "text-foreground")}>
            {step.value}
          </span>
        </li>
      ))}
    </ol>
  );
}

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  result?: ResultEnvelope;
  chart?: ChartSpec;
  plan?: AnalysisPlan;
  repairAttempts?: number;
  grounded?: boolean;
  streaming?: boolean;
};

/** One conversation turn. Assistant turns carry the answer, its trail, chart, and evidence. */
export function MessageItem({
  message,
  onSave,
}: {
  message: ChatMessage;
  onSave?: (message: ChatMessage) => void;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[34rem] rounded-[var(--radius-card)] bg-raised px-4 py-3 text-sm text-foreground">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <article className="max-w-[46rem] space-y-3">
      <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground">{message.content}</p>
      {(message.plan || message.result) && (
        <EvidenceTrail plan={message.plan} result={message.result} grounded={message.grounded} />
      )}
      {message.chart && message.result && <ChartCard chart={message.chart} result={message.result} />}
      {message.result && <EvidenceViewer result={message.result} />}
      {message.plan && <PlanPanel plan={message.plan} repairAttempts={message.repairAttempts} />}
      {onSave && message.chart && message.result && message.plan && !message.streaming && (
        <Button variant="secondary" onClick={() => onSave(message)}>
          Simpan ke dashboard
        </Button>
      )}
    </article>
  );
}
