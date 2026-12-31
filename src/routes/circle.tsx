import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { CircleFriends } from "@/components/CircleFriends";
import { CircleChallenges } from "@/components/CircleChallenges";
import { useFriendRequests } from "@/lib/api/friends";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/circle")({
  validateSearch: (search: Record<string, unknown>): { tab?: string; q?: string } => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
  }),
  component: CirclePage,
  head: () => ({ meta: [
    { title: "Circle — LOCKEDIN" },
    { name: "description", content: "Your trusted friends, requests and shared challenges, together in one place." },
    { property: "og:title", content: "Circle — LOCKEDIN" },
    { property: "og:description", content: "Your trusted friends, requests and shared challenges, together in one place." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function CirclePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useAuth();
  const requests = useFriendRequests();
  const pending = requests.data?.filter((r) => r.status === "pending" && r.receiver_id === user?.id).length ?? 0;
  const tab = ["friends", "requests", "challenges"].includes(search.tab ?? "") ? search.tab! : "friends";
  return <div>
    <TopBar title="Circle" subtitle="Progress is better with people you trust." right={
      <Link to="/messages" aria-label="Messages" className="tap rounded-full border border-border text-muted-foreground"><MessageSquare className="h-5 w-5" /></Link>
    } />
    <nav aria-label="Circle sections" className="mx-5 mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-secondary p-1">
      {(["friends", "requests", "challenges"] as const).map((value) => <Link
        key={value} to="/circle" search={{ ...search, tab: value }}
        aria-current={tab === value ? "page" : undefined}
        className={cn("flex min-h-11 items-center justify-center gap-1 rounded-xl text-sm font-medium press", tab === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}
      >{value === "friends" ? "Friends" : value === "requests" ? `Requests${pending ? ` · ${pending}` : ""}` : "Challenges"}</Link>)}
    </nav>
    {tab === "challenges" ? <CircleChallenges /> : <CircleFriends tab={tab} query={search.q ?? ""} onQueryChange={(q) => navigate({ to: "/circle", search: { ...search, q }, replace: true, resetScroll: false })} />}
  </div>;
}