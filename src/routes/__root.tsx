import { Link, Outlet, createRootRouteWithContext, useRouter, useRouterState, HeadContent, Scripts, type ErrorComponentProps } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { BottomNav } from "@/components/BottomNav";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { AuthScreen } from "@/components/AuthScreen";
import { ConnectionGuard, OutageScreen } from "@/components/ConnectionGuard";
import { LoadingState } from "@/components/ui/state";
import { Button } from "@/components/ui/button";
import { useFirstVisitTimezone } from "@/lib/api/settings";
import { Toaster } from "@/components/ui/sonner";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "LOCKEDIN — Post to commit, not perform" },
      { name: "description", content: "Sealed-until-you-earn-it social accountability. Your grind, your timer, your reveal." },
      { name: "theme-color", content: "#0A0A0A" },
      { name: "apple-mobile-web-app-title", content: "LOCKEDIN" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { property: "og:title", content: "LOCKEDIN — Post to commit, not perform" },
      { name: "twitter:title", content: "LOCKEDIN — Post to commit, not perform" },
      { property: "og:description", content: "Sealed-until-you-earn-it social accountability. Your grind, your timer, your reveal." },
      { name: "twitter:description", content: "Sealed-until-you-earn-it social accountability. Your grind, your timer, your reveal." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/0ced70df-96f3-40f8-88ea-02879f49e77c" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/0ced70df-96f3-40f8-88ea-02879f49e77c" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: ErrorBoundary,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head><HeadContent /></head>
      <body className="dark">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AuthGate />
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function AuthGate() {
  const { user, loading, unreachable, recheck } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isChat = path.startsWith("/messages/") && path !== "/messages";
  function tapHaptic(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return;
    const clickable = target.closest("button:not(:disabled), a[href], [role='button'], input, textarea, select, summary");
    if (!clickable) return;
    try { navigator.vibrate?.(25); } catch {}
  }
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingState label="Opening LockedIn" />
      </div>
    );
  }
  if (!user && unreachable) return <OutageScreen onRetry={recheck} />;
  if (!user) return <AuthScreen />;
  return (
    <div
      key={user.id}
      className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background lg:max-w-none lg:pl-56"
      onPointerDownCapture={(e) => tapHaptic(e.target)}
    >
      <main className={isChat ? "min-w-0 flex-1 lg:mx-auto lg:w-full lg:max-w-4xl" : "min-w-0 flex-1 pb-28 lg:mx-auto lg:w-full lg:max-w-4xl lg:pb-10"}>
        <ConnectionGuard>
          <Outlet />
        </ConnectionGuard>
      </main>
      <BottomNav />
      <FirstVisit />
    </div>
  );
}

function FirstVisit() {
  useFirstVisitTimezone();
  return null;
}

function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
      <div>
        <h1 className="font-display text-7xl text-primary">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">This page doesn't exist.</p>
        <Button asChild className="mt-5"><Link to="/">Back to your vault</Link></Button>
      </div>
    </div>
  );
}

function ErrorBoundary({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
      <div>
        <h1 className="font-display text-3xl leading-tight">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">This screen didn't load. Please try again.</p>
        <Button onClick={() => { router.invalidate(); reset(); }} className="mt-5">
          Try again
        </Button>
      </div>
    </div>
  );
}
