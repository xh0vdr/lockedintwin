import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, Shield, Trash2, Save, ArrowLeft, Pin, PinOff, History } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import {
  useIsAdmin,
  useAllProfiles,
  useAllGoals,
  useAllSealedPosts,
  useUpdateProfileAdmin,
  useDeleteGoalAdmin,
  useDeletePostAdmin,
  useDeleteUserAdmin,
  useDeletionLog,
  useAllRevealComments,
  useDeleteCommentAdmin,
  useTogglePinAdmin,
} from "@/lib/api/admin";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => ({
    meta: [
      { title: "Admin Console — LOCKEDIN" },
      { name: "description", content: "Internal admin console for LOCKEDIN — manage users, goals, and sealed posts." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

type Tab = "users" | "goals" | "posts" | "comments" | "log";

function AdminPage() {
  const { user, loading } = useAuth();
  const isAdmin = useIsAdmin();
  const [tab, setTab] = useState<Tab>("users");

  if (loading || isAdmin.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !isAdmin.data) {
    return (
      <div className="px-6 py-16 text-center">
        <Shield className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
        <h1 className="font-display text-2xl">Admins only</h1>
        <p className="mt-2 text-xs text-muted-foreground">You don't have access to this console.</p>
        <Link to="/" className="mt-6 inline-block text-xs underline">Back to vault</Link>
      </div>
    );
  }

  return (
    <div>
      <TopBar title="Admin" subtitle="god mode" />
      <div className="px-4 pt-2">
        <div className="mb-3 flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          <h1 className="font-display text-xl">Admin Console</h1>
        </div>
        <div className="mb-4 flex gap-1 overflow-x-auto rounded-full border border-border bg-card p-1">
          {(["users", "goals", "posts", "comments", "log"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs capitalize ${
                tab === t ? "bg-foreground text-background" : "text-muted-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "users" && <UsersPanel currentUserId={user.id} />}
        {tab === "goals" && <GoalsPanel />}
        {tab === "posts" && <PostsPanel />}
        {tab === "comments" && <CommentsPanel />}
        {tab === "log" && <DeletionLogPanel />}
      </div>
    </div>
  );
}

function UsersPanel({ currentUserId }: { currentUserId: string }) {
  const { data, isLoading } = useAllProfiles();
  const update = useUpdateProfileAdmin();
  const del = useDeleteUserAdmin();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<any>({});

  if (isLoading) return <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin" />;

  return (
    <div className="space-y-3">
      {(data ?? []).map((p) => {
        const isEditing = editing === p.id;
        return (
          <div key={p.id} className="rounded-lg border border-border bg-card p-3">
            {isEditing ? (
              <div className="space-y-2">
                <Input
                  placeholder="username"
                  defaultValue={p.username}
                  onChange={(e) => setForm((f: any) => ({ ...f, username: e.target.value }))}
                />
                <Input
                  placeholder="display name"
                  defaultValue={p.display_name ?? ""}
                  onChange={(e) => setForm((f: any) => ({ ...f, display_name: e.target.value }))}
                />
                <div className="flex gap-2">
                  <Input
                    placeholder="emoji"
                    defaultValue={p.avatar_emoji ?? ""}
                    onChange={(e) => setForm((f: any) => ({ ...f, avatar_emoji: e.target.value }))}
                  />
                  <Input
                    type="number"
                    placeholder="score"
                    defaultValue={p.vault_score}
                    onChange={(e) => setForm((f: any) => ({ ...f, vault_score: Number(e.target.value) }))}
                  />
                  <Input
                    type="number"
                    placeholder="streak"
                    defaultValue={p.streak}
                    onChange={(e) => setForm((f: any) => ({ ...f, streak: Number(e.target.value) }))}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      await update.mutateAsync({ id: p.id, ...form });
                      setEditing(null);
                      setForm({});
                    }}
                  >
                    <Save className="mr-1 h-3.5 w-3.5" /> Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(null); setForm({}); }}>
                    <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span>{p.avatar_emoji ?? "🔒"}</span>
                    <span className="truncate font-mono text-sm">@{p.username}</span>
                    {p.id === currentUserId && (
                      <span className="rounded bg-primary/20 px-1.5 py-0.5 text-[10px] text-primary">you</span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {p.display_name} · score {p.vault_score} · streak {p.streak}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => setEditing(p.id)}>Edit</Button>
                  {p.id !== currentUserId && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        if (confirm(`Delete @${p.username} permanently? This wipes all their data.`)) {
                          del.mutate(p.id);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function GoalsPanel() {
  const { data, isLoading } = useAllGoals();
  const { data: profiles } = useAllProfiles();
  const del = useDeleteGoalAdmin();
  const togglePin = useTogglePinAdmin();
  if (isLoading) return <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin" />;
  const pmap = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]));
  return (
    <div className="space-y-2">
      {(data ?? []).map((g) => {
        const pinned = (g as { pinned?: boolean }).pinned ?? false;
        return (
          <div key={g.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{g.title}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                @{pmap[g.user_id]?.username ?? g.user_id.slice(0, 6)} · {g.category} · {g.status}
                {pinned && " · pinned"}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => togglePin.mutate({ id: g.id, pinned: !pinned })}
              title={pinned ? "Unpin from profile" : "Pin to profile"}
            >
              {pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => confirm("Delete this goal?") && del.mutate(g.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}

function PostsPanel() {
  const { data, isLoading } = useAllSealedPosts();
  const { data: profiles } = useAllProfiles();
  const del = useDeletePostAdmin();
  if (isLoading) return <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin" />;
  const pmap = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]));
  return (
    <div className="space-y-2">
      {(data ?? []).map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">{p.caption ?? <span className="text-muted-foreground">(no caption)</span>}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              @{pmap[p.user_id]?.username ?? p.user_id.slice(0, 6)} · {p.content_type}
            </p>
          </div>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => confirm("Delete this sealed post?") && del.mutate(p.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
    </div>
  );
}
