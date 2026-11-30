import type { InputHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "min-h-8 w-full rounded-[var(--radius-control)] border border-border bg-surface-raised px-3 text-sm text-foreground",
        "placeholder:text-muted-foreground disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export { Input };