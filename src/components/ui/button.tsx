import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { triggerHaptic, type HapticIntensity } from "@/hooks/useHaptic";

const buttonVariants = cva(
  // base: 150ms transitions, press scale, 44px min touch target via min-h-11
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold cursor-pointer transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary/90",
        primary:
          "bg-primary text-primary-foreground hover:bg-primary/90",
        // Secondary — outlined
        secondary:
          "bg-transparent text-foreground border border-field hover:border-muted-foreground hover:bg-secondary",
        outline:
          "bg-transparent text-foreground border border-field hover:border-muted-foreground hover:bg-secondary",
        // Tertiary — text only
        tertiary:
          "bg-transparent text-muted-foreground hover:text-foreground",
        ghost:
          "bg-transparent text-foreground hover:bg-secondary",
        link: "text-primary underline underline-offset-4 hover:text-foreground",
        destructive:
          "border border-destructive/60 bg-destructive/10 text-destructive hover:bg-destructive/20",
      },
      size: {
        default: "min-h-11 px-4 py-3",
        sm: "min-h-11 px-3.5 py-2",
        lg: "min-h-12 px-6 py-3 text-base",
        icon: "h-11 w-11 min-h-11 min-w-11 rounded-full",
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
  /** Shows a spinner and blocks repeat presses. The label stays, so say what is happening. Not with asChild. */
  loading?: boolean;
  /** Override the haptic preset. Pass `false` to disable. */
  haptic?: HapticIntensity | false;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, haptic, onClick, disabled, children, ...props }, ref) => {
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
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {asChild ? children : <>{loading && <Loader2 className="animate-spin" aria-hidden />}{children}</>}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
