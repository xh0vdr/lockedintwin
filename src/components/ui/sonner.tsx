import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

// Sonner's own rules outrank utility classes, so it is themed through its variables.
const theme = {
  "--normal-bg": "var(--popover)",
  "--normal-text": "var(--popover-foreground)",
  "--normal-border": "var(--field)",
  "--border-radius": "1rem",
  fontFamily: "var(--font-sans)",
} as CSSProperties;

const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="dark"
    position="top-center"
    offset={{ top: "calc(env(safe-area-inset-top) + 1rem)" }}
    mobileOffset={{ top: "calc(env(safe-area-inset-top) + 1rem)" }}
    style={theme}
    toastOptions={{
      style: { fontSize: "0.875rem" },
      classNames: {
        error: "[&_[data-icon]]:text-destructive",
        success: "[&_[data-icon]]:text-success",
      },
    }}
    {...props}
  />
);

export { Toaster };
