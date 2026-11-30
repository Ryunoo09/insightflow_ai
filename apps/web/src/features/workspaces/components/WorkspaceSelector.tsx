import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../components/shadcn/dropdown-menu";
import { cn } from "../../../lib/cn";
import { workspacesApi, type Workspace } from "../api";

type Props = {
  value: string | null;
  onChange: (workspace: Workspace) => void;
  /** Visible label text; null renders no label (sidebar use, trigger carries an aria-label). */
  label?: string | null;
};

/** Lists the caller's workspaces; picking one drives the active tenant. */
export function WorkspaceSelector({ value, onChange, label = "Ruang kerja" }: Props) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["workspaces"],
    queryFn: workspacesApi.list,
  });

  if (isPending) {
    return <p className="text-sm text-chrome-muted">Memuat ruang kerja...</p>;
  }
  if (isError) {
    return <p className="text-sm text-danger">Gagal memuat ruang kerja.</p>;
  }

  const items = data?.data ?? [];
  if (items.length === 0) {
    return <p className="text-sm text-chrome-muted">Belum ada ruang kerja.</p>;
  }

  const current = items.find((ws) => ws.id === value);

  return (
    <div className="text-sm">
      {label !== null && <span className="mb-1 block font-medium text-chrome-text">{label}</span>}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={label ?? "Ruang kerja"}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md border border-chrome-border bg-chrome-raised px-3 text-left text-chrome-text hover:bg-chrome-active"
        >
          <span className="truncate">{current ? `${current.name} (${current.role})` : "Pilih ruang kerja"}</span>
          <ChevronDown size={16} strokeWidth={1.5} className="shrink-0 text-chrome-muted" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-[var(--radix-dropdown-menu-trigger-width)] border-chrome-border bg-chrome-raised"
        >
          {items.map((ws) => (
            <DropdownMenuItem
              key={ws.id}
              onSelect={() => onChange(ws)}
              className={cn(
                "gap-2 text-chrome-text data-[highlighted]:bg-chrome-active",
                ws.id === value && "text-chrome-accent",
              )}
            >
              <Check
                size={16}
                strokeWidth={1.5}
                aria-hidden="true"
                className={cn("shrink-0", ws.id === value ? "opacity-100" : "opacity-0")}
              />
              <span className="truncate">
                {ws.name} ({ws.role})
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
