import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, Shield, Trash2, Save, ArrowLeft, Pin, PinOff, History, Snowflake, Gift, KeyRound } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { friendlyError } from "@/lib/connection-error";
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
  useResetFreezeCooldownAdmin,
  useGiveFreezeAdmin,
  useAdminResetPassword,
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
        <Link to="/" className="mt-6 inline-flex min-h-11 items-center text-sm underline">Back to vault</Link>
      </div>
    );
  }

  return (
    <div>
      <TopBar title="Admin" subtitle="manage the app" />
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
              className={`min-h-11 flex-1 whitespace-nowrap rounded-full px-3 text-sm capitalize ${
                tab === t ? "bg-surface-elevated text-foreground" : "text-muted-foreground"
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
  const resetCooldown = useResetFreezeCooldownAdmin();
  const giveFreeze = useGiveFreezeAdmin();
  const resetPw = useAdminResetPassword();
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
              <div className="flex flex-col gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span>{p.avatar_emoji ?? "🔒"}</span>
                    <span className="truncate font-mono text-sm">@{p.username}</span>
                    {p.id === currentUserId && (
                      <span className="rounded bg-primary/20 px-1.5 py-0.5 text-xs text-primary">you</span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {p.display_name} · score {p.vault_score} · streak {p.streak}
                    {(p as any).bonus_freezes > 0 && ` · ${(p as any).bonus_freezes} bonus freeze${(p as any).bonus_freezes > 1 ? 's' : ''}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => setEditing(p.id)}>Edit</Button>
                  <Button
                    size="sm"
                    variant="outline"
                    title="Give bonus freeze"
                    aria-label="Give bonus freeze"
                    onClick={() => giveFreeze.mutate(p.id)}
                  >
                    <Gift className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    title="Reset weekly cooldown"
                    aria-label="Reset weekly cooldown"
                    onClick={() => resetCooldown.mutate(p.id)}
                  >
                    <Snowflake className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    title="Reset password"
                    aria-label="Reset password"
                    onClick={async () => {
                      const pw = prompt(`Set new password for @${p.username} (min 6 chars). Share it with them so they can sign in and change it.`);
                      if (!pw || pw.length < 6) return;
                      try {
                        await resetPw.mutateAsync({ userId: p.id, newPassword: pw });
                        alert(`Password updated for @${p.username}.`);
                      } catch (e: any) {
                        alert(`Failed: ${friendlyError(e)}`);
                      }
                    }}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                  </Button>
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
              <p className="truncate text-xs text-muted-foreground">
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
      <p className="text-sm text-muted-foreground">What people seal is private. You can remove a seal, not read it.</p>
      {(data ?? []).map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">@{pmap[p.user_id]?.username ?? p.user_id.slice(0, 6)}</p>
            <p className="truncate text-xs text-muted-foreground">
              {p.content_type} · {new Date(p.created_at).toLocaleString()}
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

function CommentsPanel() {
  const { data, isLoading } = useAllRevealComments();
  const { data: profiles } = useAllProfiles();
  const del = useDeleteCommentAdmin();
  if (isLoading) return <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin" />;
  const pmap = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]));
  return (
    <div className="space-y-2">
      {(data ?? []).length === 0 && (
        <p className="mt-6 text-center text-xs text-muted-foreground">No comments yet.</p>
      )}
      {(data ?? []).map((c) => (
        <div key={c.id} className="flex items-start justify-between gap-2 rounded-lg border border-border bg-card p-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm">{c.body}</p>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              @{pmap[c.user_id]?.username ?? c.user_id.slice(0, 6)} · on goal {c.goal_id.slice(0, 8)} · {new Date(c.created_at).toLocaleString()}
            </p>
          </div>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => confirm("Delete this comment?") && del.mutate(c.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
    </div>
  );
}

const LOG_TABLES = ["all", "goals", "sealed_posts", "friend_requests", "hype_reactions", "reveal_comments", "profiles"] as const;

function DeletionLogPanel() {
  const [filter, setFilter] = useState<string>("all");
  const { data, isLoading } = useDeletionLog(filter);
  const { data: profiles } = useAllProfiles();
  const pmap = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]));
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <History className="h-3.5 w-3.5" />
        Audit trail · last 200
      </div>
      <div className="flex flex-wrap gap-1">
        {LOG_TABLES.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`min-h-11 rounded-full border px-3 text-xs transition-colors ${
              filter === t ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      {isLoading ? (
        <Loader2 className="mx-auto mt-8 h-5 w-5 animate-spin" />
      ) : (data ?? []).length === 0 ? (
        <p className="mt-6 text-center text-xs text-muted-foreground">Nothing deleted yet.</p>
      ) : (
        <div className="space-y-2">
          {(data ?? []).map((row) => {
            const who = row.deleted_by ? pmap[row.deleted_by]?.username ?? row.deleted_by.slice(0, 6) : "system";
            const owner = row.row_user_id ? pmap[row.row_user_id]?.username ?? row.row_user_id.slice(0, 6) : "—";
            const preview =
              (row.row_data?.title as string) ??
              (row.row_data?.body as string) ??
              (row.row_data?.caption as string) ??
              (row.row_data?.username as string) ??
              (row.row_data?.text_content as string) ??
              "";
            return (
              <details key={row.id} className="rounded-lg border border-border bg-card p-3">
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-xs">
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono">{row.table_name}</span>
                  {row.deleted_by_is_admin && (
                    <span className="rounded bg-primary/20 px-1.5 py-0.5 text-xs text-primary">admin</span>
                  )}
                  <span className="truncate text-muted-foreground">
                    by @{who} · owner @{owner} · {new Date(row.deleted_at).toLocaleString()}
                  </span>
                  {preview && <span className="truncate text-foreground/80">— {preview.slice(0, 80)}</span>}
                </summary>
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-muted/40 p-2 text-xs leading-snug text-muted-foreground">
                  {JSON.stringify(row.row_data, null, 2)}
                </pre>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
