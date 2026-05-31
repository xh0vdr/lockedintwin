import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Lock, Camera, FileText, Plus, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useCreateGoal, useMyGoals } from "@/lib/api/goals";
import { useCreatePost } from "@/lib/api/posts";

export const Route = createFileRoute("/create")({
  component: Create,
  head: () => ({
    meta: [
      { title: "Seal a Post — LOCKEDIN" },
      { name: "description", content: "Create a new lock, set a deadline, and seal a photo or text post. No previews until reveal day." },
      { property: "og:title", content: "Seal a Post — LOCKEDIN" },
      { property: "og:description", content: "Create a new lock, set a deadline, and seal a photo or text post. No previews until reveal day." },
      { property: "og:url", content: "https://vault-drop-time.lovable.app/create" },
    ],
    links: [
      { rel: "canonical", href: "https://vault-drop-time.lovable.app/create" },
    ],
  }),
});

const categories = ["Career", "Fitness", "Creative", "Academic", "Personal", "Side Hustle", "Mental Health"] as const;
const formats = [
  { id: "reel", label: "Reel", desc: "All posts unlock chronologically" },
  { id: "final", label: "Final Drop", desc: "Only your last post unlocks" },
  { id: "highlights", label: "Highlights", desc: "Pick which moments surface" },
] as const;
const postTypes = [
  { id: "photo", icon: Camera, label: "Photo" },
  { id: "text", icon: FileText, label: "Text" },
] as const;

function Create() {
  const nav = useNavigate();
  const myGoals = useMyGoals();
  const createGoal = useCreateGoal();
  const createPost = useCreatePost();

  const [step, setStep] = useState<"choose" | "post" | "newgoal" | "sealed">("choose");
  const [goalId, setGoalId] = useState<string | null>(null);
  const [postType, setPostType] = useState<"photo" | "text">("photo");
  const [caption, setCaption] = useState("");
  const [textContent, setTextContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState("");
  const [cat, setCat] = useState<typeof categories[number]>(categories[0]);
  const [fmt, setFmt] = useState<typeof formats[number]["id"]>("reel");
  const [days, setDays] = useState(7);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  if (step === "sealed") return <SealedConfirmation onDone={() => { resetAll(); nav({ to: "/" }); }} />;

  function resetAll() {
    setStep("choose"); setGoalId(null); setCaption(""); setTextContent(""); setFiles([]); setTitle(""); setErr(null);
  }

  async function handleCreateGoal() {
    setErr(null);
    try {
      const g = await createGoal.mutateAsync({ title, category: cat, deadlineDays: days, format: fmt });
      setGoalId(g.id);
      setStep("post");
    } catch (e: any) { setErr(e.message); }
  }

  async function handleSeal() {
    if (!goalId) return;
    setErr(null);
    try {
      if (postType === "photo" && files.length === 0) throw new Error("pick a photo first");
      if (postType === "text" && !textContent.trim()) throw new Error("write something first");
      await createPost.mutateAsync({
        goalId,
        contentType: postType,
        textContent: postType === "text" ? textContent : undefined,
        caption: caption || undefined,
        files: postType === "photo" ? files : null,
      });
      try { navigator.vibrate?.(200); } catch {}
      setStep("sealed");
    } catch (e: any) { setErr(e.message); }
  }


  return (
    <div>
      <TopBar title="Seal" subtitle={step === "newgoal" ? "name your lock" : step === "post" ? "seal a post" : "what are you locking?"} />

      <div className="px-5 pt-5">
        {step === "choose" && (
          <div className="flex flex-col gap-3">
            <p className="text-[12px] text-muted-foreground">Add to an existing lock or start a new one.</p>
            {myGoals.data.map(g => (
              <button
                key={g.id}
                onClick={() => { setGoalId(g.id); setStep("post"); }}
                className="surface flex items-center justify-between rounded-2xl px-4 py-4 text-left transition-colors hover:border-foreground/40"
              >
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{g.category}</div>
                  <div className="mt-0.5 font-display text-xl leading-tight">{g.title}</div>
                </div>
              </button>
            ))}
            <button
              onClick={() => setStep("newgoal")}
              className="mt-1 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border px-4 py-4 text-sm text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              <Plus className="h-4 w-4" /> New lock
            </button>
          </div>
        )}

        {step === "newgoal" && (
          <div className="flex flex-col gap-6">
            <Field label="Title">
              <input
                value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="Ship my portfolio…"
                className="w-full rounded-lg border border-border bg-input px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus:border-foreground"
              />
            </Field>
            <Field label="Category">
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button key={c} onClick={() => setCat(c)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[11px] transition-colors",
                      cat === c ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground"
                    )}>{c}</button>
                ))}
              </div>
            </Field>
            <Field label={`Deadline · ${days} day${days === 1 ? "" : "s"}`}>
              <input type="range" min={1} max={60} value={days} onChange={(e) => setDays(+e.target.value)} className="w-full accent-foreground" />
            </Field>
            <Field label="Reveal format">
              <div className="flex flex-col gap-2">
                {formats.map((f) => (
                  <button key={f.id} onClick={() => setFmt(f.id)}
                    className={cn(
                      "rounded-xl border px-4 py-3 text-left transition-colors",
                      fmt === f.id ? "border-foreground bg-foreground/5" : "border-border"
                    )}>
                    <div className="text-sm font-medium">{f.label}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">{f.desc}</div>
                  </button>
                ))}
              </div>
            </Field>
            {err && <p className="text-[12px] text-destructive">{err}</p>}
            <button disabled={!title || createGoal.isPending} onClick={handleCreateGoal}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary py-4 text-sm font-medium text-primary-foreground disabled:opacity-40">
              {createGoal.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create lock
            </button>
          </div>
        )}

        {step === "post" && (
          <div className="flex flex-col gap-5">
            <div className="surface rounded-2xl px-4 py-3">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Sealing for</div>
              <div className="mt-0.5 font-display text-lg">
                {myGoals.data.find(g => g.id === goalId)?.title ?? title}
              </div>
            </div>

            <div>
              <div className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">Post type</div>
              <div className="grid grid-cols-2 gap-2">
                {postTypes.map(p => {
                  const Icon = p.icon;
                  return (
                    <button key={p.id} onClick={() => setPostType(p.id)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-xl border py-3 transition-colors",
                        postType === p.id ? "border-foreground bg-foreground/5 text-foreground" : "border-border text-muted-foreground"
                      )}>
                      <Icon className="h-4 w-4" strokeWidth={1.8} />
                      <span className="text-[11px]">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {postType === "photo" ? (
              <div className="flex flex-col gap-2">
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setFiles((prev) => [...prev, f].slice(0, 10));
                    e.target.value = "";
                  }}
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    const list = Array.from(e.target.files ?? []);
                    if (list.length) setFiles((prev) => [...prev, ...list].slice(0, 10));
                    e.target.value = "";
                  }}
                />
                {files.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-3 gap-2">
                      {files.map((f, i) => (
                        <div key={i} className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted">
                          <img src={URL.createObjectURL(f)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                            className="absolute right-1 top-1 rounded-full bg-background/80 px-1.5 text-[10px] text-foreground backdrop-blur"
                            aria-label="Remove"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      {files.length < 10 && (
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                        >
                          <Plus className="h-5 w-5" />
                          <span className="text-[10px]">add</span>
                        </button>
                      )}
                    </div>
                    <p className="text-center text-[11px] text-muted-foreground">{files.length}/10 sealed</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => cameraRef.current?.click()}
                      className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-foreground/40 bg-foreground/5 text-foreground transition-colors hover:bg-foreground/10"
                    >
                      <Camera className="h-7 w-7" strokeWidth={1.6} />
                      <span className="text-[11px] font-medium">Shoot now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                    >
                      <FileText className="h-7 w-7" strokeWidth={1.4} />
                      <span className="text-[11px]">Pick from gallery</span>
                    </button>
                  </div>
                )}
              </div>

            ) : (
              <Field label="Text (sealed)">
                <textarea
                  value={textContent} onChange={(e) => setTextContent(e.target.value)}
                  placeholder="What's the receipt?"
                  rows={5}
                  className="w-full resize-none rounded-lg border border-border bg-input px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground"
                />
              </Field>
            )}

            <Field label="Caption (sealed with the post)">
              <textarea
                value={caption} onChange={(e) => setCaption(e.target.value)}
                placeholder="Future-me will read this at reveal…"
                rows={2}
                className="w-full resize-none rounded-lg border border-border bg-input px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:border-foreground"
              />
            </Field>

            {err && <p className="text-[12px] text-destructive">{err}</p>}

            <button onClick={handleSeal} disabled={createPost.isPending}
              className="flex items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-medium text-primary-foreground transition active:scale-[0.99] disabled:opacity-50">
              {createPost.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" strokeWidth={2} />}
              Seal it
            </button>
            <p className="text-center text-[11px] text-muted-foreground">
              Once sealed you can't edit, delete, or preview.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function SealedConfirmation({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-5 text-center">
      <Lock className="h-20 w-20 text-foreground animate-pulse-soft" strokeWidth={1} />
      <h1 className="mt-8 font-display text-5xl leading-none">Sealed.</h1>
      <p className="mt-4 max-w-xs text-[12px] text-muted-foreground">
        Nobody — not even you — sees this until reveal.
      </p>
      <button onClick={onDone} className="mt-10 rounded-full border border-border px-6 py-2.5 text-sm text-foreground hover:bg-foreground hover:text-background transition-colors">
        Back to vault
      </button>
    </div>
  );
}
