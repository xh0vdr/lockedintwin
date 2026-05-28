import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { categories, goals, currentUser } from "@/lib/mockData";
import { Lock, Camera, Video, FileText, Mic, Calendar, Eye, Users, Globe, Sparkles } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/create")({ component: Create });

const formats = [
  { id: "reel", label: "Reel Mode", desc: "All posts unlock as a chronological reel" },
  { id: "final", label: "Final Drop", desc: "Only your last post unlocks. Rest stay sealed." },
  { id: "highlights", label: "Highlight Reel", desc: "Pick which timestamps surface (no preview)" },
] as const;

const visibilities = [
  { id: "public", icon: Globe, label: "Everyone" },
  { id: "followers", icon: Users, label: "Followers" },
  { id: "circle", icon: Eye, label: "Vault Circle" },
  { id: "self", icon: Lock, label: "Just Me" },
] as const;

const postTypes = [
  { id: "photo", icon: Camera, label: "Photo" },
  { id: "video", icon: Video, label: "Video" },
  { id: "text", icon: FileText, label: "Text" },
  { id: "voice", icon: Mic, label: "Voice" },
] as const;

function Create() {
  const nav = useNavigate();
  const [step, setStep] = useState<"choose" | "post" | "newgoal" | "sealed">("choose");
  const [goalId, setGoalId] = useState<string | null>(null);
  const [postType, setPostType] = useState<typeof postTypes[number]["id"]>("photo");
  const [caption, setCaption] = useState("");
  const [title, setTitle] = useState("");
  const [cat, setCat] = useState(categories[0]);
  const [fmt, setFmt] = useState<typeof formats[number]["id"]>("reel");
  const [vis, setVis] = useState<typeof visibilities[number]["id"]>("followers");
  const [days, setDays] = useState(7);
  const myGoals = goals.filter((g) => g.userId === "u0");

  if (step === "sealed") return <SealedConfirmation onDone={() => nav({ to: "/" })} />;

  return (
    <div>
      <TopBar title="LOCK IT" subtitle={step === "newgoal" ? "step 1 · name your lock" : step === "post" ? "seal a post" : "what are you locking?"} />

      <div className="px-5 pt-5">
        {step === "choose" && (
          <div className="flex flex-col gap-3">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              add to an existing lock or start a new one
            </p>
            {myGoals.map((g) => (
              <button
                key={g.id}
                onClick={() => { setGoalId(g.id); setStep("post"); }}
                className="frost-strong flex items-center justify-between rounded-xl px-4 py-4 text-left"
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-primary">{g.category}</div>
                  <div className="mt-0.5 font-display text-lg tracking-wide">{g.title}</div>
                </div>
                <div className="font-mono text-xs text-muted-foreground">{g.sealedCount} sealed</div>
              </button>
            ))}
            <button
              onClick={() => setStep("newgoal")}
              className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-dashed border-primary/50 bg-primary/5 px-4 py-5 font-display tracking-widest text-primary"
            >
              <Sparkles className="h-4 w-4" /> NEW LOCK
            </button>
          </div>
        )}

        {step === "newgoal" && (
          <div className="flex flex-col gap-6">
            <Field label="title your lock">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ship my portfolio, hit 75kg, finish the EP…"
                className="w-full rounded-lg border border-border bg-input px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus:border-primary"
              />
            </Field>
            <Field label="category">
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCat(c)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest",
                      cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </Field>
            <Field label={`deadline · ${days} day${days === 1 ? "" : "s"}`}>
              <input
                type="range" min={1} max={60} value={days}
                onChange={(e) => setDays(+e.target.value)}
                className="w-full accent-primary"
              />
              <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                <span>1d</span><span>30d</span><span>60d</span>
              </div>
            </Field>
            <Field label="reveal format">
              <div className="flex flex-col gap-2">
                {formats.map((f) => (
                  <button
                    key={f.id} onClick={() => setFmt(f.id)}
                    className={cn(
                      "rounded-xl border px-4 py-3 text-left transition-all",
                      fmt === f.id ? "border-primary bg-primary/5" : "border-border bg-secondary/30"
                    )}
                  >
                    <div className="font-display text-sm tracking-wide">{f.label}</div>
                    <div className="mt-0.5 font-mono text-[10px] uppercase text-muted-foreground">{f.desc}</div>
                  </button>
                ))}
              </div>
            </Field>
            <Field label="who sees the reveal">
              <div className="grid grid-cols-4 gap-2">
                {visibilities.map((v) => {
                  const Icon = v.icon;
                  return (
                    <button
                      key={v.id} onClick={() => setVis(v.id)}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-lg border py-3",
                        vis === v.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="font-mono text-[9px] uppercase tracking-widest">{v.label}</span>
                    </button>
                  );
                })}
              </div>
            </Field>
            <button
              disabled={!title}
              onClick={() => { setGoalId("new"); setStep("post"); }}
              className="rounded-xl bg-primary py-4 font-display tracking-[0.25em] text-primary-foreground disabled:opacity-40"
            >
              CREATE LOCK →
            </button>
          </div>
        )}

        {step === "post" && (
          <div className="flex flex-col gap-5">
            <div className="frost rounded-xl px-4 py-3">
              <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">sealing for</div>
              <div className="font-display text-base tracking-wide">
                {goalId === "new" ? title : myGoals.find((g) => g.id === goalId)?.title}
              </div>
            </div>

            <div>
              <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">post type</div>
              <div className="grid grid-cols-4 gap-2">
                {postTypes.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.id} onClick={() => setPostType(p.id)}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-lg border py-3",
                        postType === p.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="font-mono text-[9px] uppercase">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* fake media drop zone */}
            <div className="relative aspect-square overflow-hidden rounded-xl border border-dashed border-border bg-gradient-to-br from-muted to-card">
              <div className="absolute inset-0 grid-noise opacity-30" />
              <div className="relative flex h-full flex-col items-center justify-center gap-2">
                <Camera className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">tap to capture · {postType}</span>
              </div>
            </div>

            <Field label="caption (sealed with the post)">
              <textarea
                value={caption} onChange={(e) => setCaption(e.target.value)}
                placeholder="future-me will read this at reveal…"
                rows={3}
                className="w-full resize-none rounded-lg border border-border bg-input px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
              />
            </Field>

            <button
              onClick={() => setStep("sealed")}
              className="group relative overflow-hidden rounded-xl bg-primary py-5 font-display text-xl tracking-[0.3em] text-primary-foreground shadow-[0_0_40px_rgba(0,255,136,0.4)] transition active:scale-[0.98]"
            >
              <Lock className="mr-2 inline h-5 w-5" strokeWidth={3} />
              SEAL IT
            </button>
            <p className="text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              once sealed you can't edit, delete, or preview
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
      <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function SealedConfirmation({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-5 text-center">
      <div className="relative">
        <Lock className="h-32 w-32 text-primary animate-pulse-lock" strokeWidth={1.2} />
        <div className="absolute inset-0 -z-10 rounded-full bg-primary/20 blur-3xl" />
      </div>
      <h1 className="mt-6 font-display text-4xl tracking-[0.25em] text-glow">SEALED</h1>
      <p className="mt-3 max-w-xs font-mono text-xs uppercase tracking-widest text-muted-foreground">
        nobody — not even you — sees this until reveal
      </p>
      <button
        onClick={onDone}
        className="mt-10 rounded-xl border border-primary/40 bg-primary/10 px-6 py-3 font-display tracking-[0.25em] text-primary"
      >
        BACK TO VAULT
      </button>
    </div>
  );
}
