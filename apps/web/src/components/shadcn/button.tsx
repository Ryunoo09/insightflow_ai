import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

const buttonVariants = cva(
  "inline-flex min-h-8 items-center justify-center gap-2 rounded-[var(--radius-control)] px-3 text-sm font-medium transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-primary-fill text-primary-foreground hover:opacity-90",
        secondary: "border border-control bg-surface-raised text-foreground hover:bg-raised",
        ghost: "bg-transparent text-foreground hover:bg-raised",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

function Button({ className, variant, asChild = false, type = "button", ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp {...(asChild ? {} : { type })} className={cn(buttonVariants({ variant }), className)} {...props} />
  );
}

export { Button, buttonVariants };