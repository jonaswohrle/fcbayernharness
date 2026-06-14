import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-sm text-sm font-semibold whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Primary action — Transfermarkt accent-blue, white, uppercase, boxy.
        default:
          "bg-[var(--tm-blue)] text-white uppercase tracking-wide hover:bg-[var(--tm-blue)]/90",
        destructive:
          "bg-destructive text-white uppercase tracking-wide hover:bg-destructive/90 focus-visible:ring-destructive/20",
        // Secondary — white box with a navy border.
        outline:
          "border border-[var(--tm-navy)] bg-[var(--tm-box-bg)] text-[var(--tm-navy)] uppercase tracking-wide hover:bg-[var(--tm-table-header-bg)]",
        secondary:
          "border border-[var(--tm-navy)] bg-[var(--tm-box-bg)] text-[var(--tm-navy)] uppercase tracking-wide hover:bg-[var(--tm-table-header-bg)]",
        // Restrained gray hover keeps dense icon controls calm (TM does not use
        // bright blue for every hover).
        ghost: "text-[var(--tm-text)] hover:bg-[var(--tm-table-header-bg)] hover:text-[var(--tm-text)]",
        link: "tm-link font-bold underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
