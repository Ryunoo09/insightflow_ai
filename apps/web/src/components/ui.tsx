import type { ReactNode } from "react";

import { cn } from "../lib/cn";
import { Badge } from "./shadcn/badge";
import { Button } from "./shadcn/button";
import { Input } from "./shadcn/input";
import { Label } from "./shadcn/label";

export { Badge, Button, Input };

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-[var(--radius-card)] border border-border bg-surface-raised p-5", className)}>
      {children}
    </section>
  );
}

export function KpiStrip({ items }: { items: { label: string; value: ReactNode; unit?: string }[] }) {
  return (
    <dl className="grid divide-y divide-border overflow-hidden rounded-[var(--radius-card)] border border-border sm:grid-cols-[repeat(auto-fit,minmax(0,1fr))] sm:divide-x sm:divide-y-0">
      {items.map((item) => (
        <div key={item.label} className="p-5">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="num mt-1 text-[28px] leading-none text-foreground">
            {item.value}
            {item.unit && <span className="ml-1 text-sm text-muted-foreground">{item.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyBlock({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[38px] items-center justify-center rounded-[var(--radius-card)] border border-dashed border-control px-4 py-3 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

const statusPillTone = {
  positive: "positive",
  negative: "negative",
  warning: "warning",
  neutral: "neutral",
} as const;

export function StatusPill({ tone = "neutral", children }: { tone?: keyof typeof statusPillTone; children: ReactNode }) {
  return <Badge variant={statusPillTone[tone]}>{children}</Badge>;
}

export function FormError({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} role="alert" className="text-sm text-danger">
      {children}
    </p>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return <Label htmlFor={htmlFor}>{children}</Label>;
}