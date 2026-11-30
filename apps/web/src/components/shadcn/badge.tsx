import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";

import { cn } from "../../lib/cn";

const badgeVariants = cva(
  "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        outline: "border border-border text-muted-foreground",
        neutral: "bg-pill-neutral-bg text-pill-neutral-ink",
        positive: "bg-pill-positive-bg text-pill-positive-ink",
        negative: "bg-pill-negative-bg text-pill-negative-ink",
        warning: "bg-pill-warning-bg text-pill-warning-ink",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);

type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };