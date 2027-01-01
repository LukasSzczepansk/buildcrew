import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[var(--bc-radius)] border text-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bc-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bc-canvas)] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--bc-bottle)] text-white hover:bg-[#17543f] dark:bg-[var(--bc-lime)] dark:text-[var(--bc-on)] dark:hover:bg-[#d3fa8c]",
        secondary:
          "border-transparent bg-[var(--bc-accent)] text-[var(--bc-on)] hover:bg-[#aee648] dark:bg-[var(--bc-surface-2)] dark:text-[var(--bc-ink)] dark:hover:bg-[var(--bc-surface-hover)]",
        outline:
          "border-[var(--bc-line-strong)] bg-[var(--bc-surface)] text-[var(--bc-ink)] hover:bg-[var(--bc-surface-2)]",
        ghost:
          "border-transparent bg-transparent text-[var(--bc-muted)] hover:bg-[var(--bc-surface-2)] hover:text-[var(--bc-ink)] dark:hover:bg-white/[0.06] dark:hover:text-[var(--bc-ink)]",
        destructive: "border-red-700 bg-red-700 text-white shadow-[var(--bc-shadow-sm)] hover:bg-red-800",
        link: "h-auto border-transparent bg-transparent p-0 text-[var(--bc-ink)] underline decoration-[var(--bc-line-strong)] underline-offset-4 hover:decoration-[var(--bc-ink)]",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-9 px-3.5 text-[14px]",
        lg: "h-11 px-5 text-[15px]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
