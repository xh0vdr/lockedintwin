import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { triggerHaptic, type HapticIntensity } from "@/hooks/useHaptic";

const buttonVariants = cva(
  // base: 150ms transitions, press scale, 44px min touch target via min-h-11
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold cursor-pointer transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Primary CTA — vivid green with dark text
        default:
          "bg-primary text-primary-foreground shadow-[0_4px_12px_-4px_oklch(0.88_0.24_152/0.45)] hover:bg-primary/90",
        primary:
          "bg-primary text-primary-foreground shadow-[0_4px_12px_-4px_oklch(0.88_0.24_152/0.45)] hover:bg-primary/90",
        // Secondary — outlined
        secondary:
          "bg-transparent text-foreground border border-border hover:border-[var(--color-border-active)] hover:bg-[var(--color-surface-raised)]",
        outline:
          "bg-transparent text-foreground border border-border hover:border-[var(--color-border-active)] hover:bg-[var(--color-surface-raised)]",
        // Tertiary — text only
        tertiary:
          "bg-transparent text-[var(--color-text-secondary)] hover:text-foreground",
        ghost:
          "bg-transparent text-foreground hover:bg-[var(--color-surface-raised)]",
        link: "text-primary underline-offset-4 hover:underline",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      size: {
        default: "min-h-11 px-4 py-3",
        sm: "min-h-9 px-3 py-2 text-xs",
        lg: "min-h-12 px-6 py-3 text-base",
        icon: "h-11 w-11 min-h-11 min-w-11 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const DEFAULT_HAPTIC: Record<string, HapticIntensity> = {
  default: "light",
  primary: "light",
  secondary: "light",
  outline: "light",
  tertiary: "tap",
  ghost: "tap",
  destructive: "medium",
  link: "tap",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Override the haptic preset. Pass `false` to disable. */
  haptic?: HapticIntensity | false;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, haptic, onClick, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      const intensity = haptic === undefined ? DEFAULT_HAPTIC[variant ?? "default"] ?? "light" : haptic;
      if (intensity) triggerHaptic(intensity);
      onClick?.(e);
    };
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        onClick={handleClick}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
