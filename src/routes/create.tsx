import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TopBar } from "@/components/TopBar";
import { Lock, Camera, FileText, Plus, Loader2, Mic, Square, Trash2, Play, Pause, Video, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { friendlyError } from "@/lib/connection-error";
import { useCreateGoal, useMyGoals } from "@/lib/api/goals";
import { useCreatePost } from "@/lib/api/posts";
import { useTeamChallengeDetail } from "@/lib/api/teams";

export const Route = createFileRoute("/create")({
  component: Create,
  validateSearch: (s: Record<string, unknown>) => ({ challenge: typeof s.challenge === "string" ? s.challenge : undefined }),
  head: () => ({
    meta: [
      { title: "Seal a Post — LOCKEDIN" },
      { name: "description", content: "Create a new lock, set a deadline, and seal photos, text and a voice note in one post." },
      { property: "og:title", content: "Seal a Post — LOCKEDIN" },
      { property: "og:description", content: "Create a new lock, set a deadline, and seal photos, text and a voice note in one post." },
      { property: "og:url", content: "https://vault-drop-time.lovable.app/create" },
    ],
    links: [
      { rel: "canonical", href: "https://vault-drop-time.lovable.app/create" },
    ],
  }),
});

const categories = ["Career", "Fitness", "Creative", "Academic", "Personal", "Side Hustle", "Mental Health"] as const;
const formats = [
  { id: "reel", label: "Reel", desc: "Friends see every seal, in order" },
  { id: "final", label: "Final Drop", desc: "Friends see only your last seal" },
  { id: "highlights", label: "Highlights", desc: "Friends see only the seals you mark" },
] as const;

function Create() {
  const nav = useNavigate();
  const { challenge: challengeId } = Route.useSearch();
  const myGoals = useMyGoals();
  const createGoal = useCreateGoal();
  const createPost = useCreatePost();
  const teamDetail = useTeamChallengeDetail(challengeId);

  const [step, setStep] = useState<"choose" | "post" | "newgoal" | "sealed">(challengeId ? "post" : "choose");
  const [goalId, setGoalId] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [textContent, setTextContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [audio, setAudio] = useState<Blob | null>(null);
  const [title, setTitle] = useState("");
  const [cat, setCat] = useState<typeof categories[number]>(categories[0]);
  const [fmt, setFmt] = useState<typeof formats[number]["id"]>("reel");
  const [days, setDays] = useState(7);
  const [isHighlight, setIsHighlight] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const videoCamRef = useRef<HTMLInputElement>(null);

  const picksHighlights =
    !challengeId && (myGoals.data.find((g) => g.id === goalId)?.format ?? fmt) === "highlights";

  if (step === "sealed") return <SealedConfirmation onDone={() => { resetAll(); nav({ to: challengeId ? "/group" : "/" }); }} />;

  function resetAll() {
    setStep("choose"); setGoalId(null); setCaption(""); setTextContent(""); setFiles([]); setAudio(null); setTitle(""); setIsHighlight(false); setErr(null);
  }

  async function handleCreateGoal() {
    setErr(null);
    try {
      const g = await createGoal.mutateAsync({ title, category: cat, deadlineDays: days, format: fmt });
      setGoalId(g.id);
      setStep("post");
    } catch (e: any) { setErr(friendlyError(e)); }
  }

  async function handleSeal() {
    if (!goalId && !challengeId) return;
    setErr(null);
    // Block sealing if the lock has already been revealed
    const selectedGoal = goalId ? myGoals.data.find(g => g.id === goalId) : null;
    if (selectedGoal && new Date(selectedGoal.deadline).getTime() <= Date.now()) {
      setErr("This lock has been revealed — you can't add more seals to it.");
      return;
    }
    if (challengeId && teamDetail.data?.challenge && new Date(teamDetail.data.challenge.deadline).getTime() <= Date.now()) {
      setErr("This challenge has been revealed — you can't add more seals.");
      return;
    }
    const hasPhoto = files.length > 0;
    const hasText = !!textContent.trim();
    const hasAudio = !!audio;
    if (!hasPhoto && !hasText && !hasAudio) {
      setErr("Add a photo, some text, or a voice note before sealing.");
      return;
    }
    const contentType = hasPhoto && (hasText || hasAudio)
      ? "mixed"
      : hasPhoto ? "photo" : hasText ? "text" : "voice";
    try {
      await createPost.mutateAsync({
        goalId: goalId ?? undefined,
        challengeId: challengeId ?? undefined,
        contentType,
        textContent: hasText ? textContent : undefined,
        caption: caption || undefined,
        files: hasPhoto ? files : null,
        audio: hasAudio ? audio : null,
        isHighlight: picksHighlights && isHighlight,
      });
      try { navigator.vibrate?.(200); } catch {}
      setStep("sealed");
    } catch (e: any) { setErr(friendlyError(e)); }
  }


  return (
    <div>
      <TopBar title="Seal" subtitle={step === "newgoal" ? "name your lock" : step === "post" ? "seal a post" : "what are you locking?"} />

      <div className="px-5 pt-5">
        {step === "choose" && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">Add to an existing lock or start a new one.</p>
            {myGoals.data
              .filter(g => new Date(g.deadline).getTime() > Date.now())
              .map(g => (
              <button
                key={g.id}
                onClick={() => { setGoalId(g.id); setStep("post"); }}
                className="surface flex items-center justify-between rounded-2xl px-4 py-4 text-left transition-colors hover:border-foreground/40"
              >
                <div>
                  <div className="label-meta">{g.category}</div>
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
                className="w-full rounded-lg border border-field bg-input px-4 py-3 text-base placeholder:text-subtle-foreground focus:border-primary"
              />
            </Field>
            <Field label="Category">
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button key={c} onClick={() => setCat(c)}
                    className={cn(
                      "min-h-11 rounded-full border px-4 text-sm transition-colors",
                      cat === c ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground"
                    )}>{c}</button>
                ))}
              </div>
            </Field>
            <Field label={`Deadline · ${days} day${days === 1 ? "" : "s"}`}>
              <input type="range" min={1} max={60} value={days} onChange={(e) => setDays(+e.target.value)} className="w-full accent-primary min-h-11" />
            </Field>
            <Field label="Reveal format">
              <div className="flex flex-col gap-2">
                {formats.map((f) => (
                  <button key={f.id} onClick={() => setFmt(f.id)}
                    className={cn(
                      "rounded-xl border px-4 py-3 text-left transition-colors",
                      fmt === f.id ? "border-primary bg-primary/10" : "border-border"
                    )}>
                    <div className="text-sm font-medium">{f.label}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{f.desc}</div>
                  </button>
                ))}
              </div>
            </Field>
            <p className="text-sm text-muted-foreground">
              The title, deadline and reveal format can't be changed once you create this lock.
            </p>
            {err && <p className="text-sm text-destructive">{err}</p>}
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
              <div className="label-meta">
                {challengeId ? "Sealing for team" : "Sealing for"}
              </div>
              <div className="mt-0.5 font-display text-lg leading-tight">
                {challengeId
                  ? (teamDetail.data?.challenge.title ?? "Team challenge")
                  : (myGoals.data.find(g => g.id === goalId)?.title ?? title)}
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Combine photos, text, and a voice note in one seal. Anything you add stays sealed until reveal.
            </p>

            {/* Photos & Video */}
            <Field label="Photos & video (optional)">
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
                accept="image/*,video/*"
                multiple
                hidden
                onChange={(e) => {
                  const list = Array.from(e.target.files ?? []);
                  if (list.length) setFiles((prev) => [...prev, ...list].slice(0, 10));
                  e.target.value = "";
                }}
              />
              <input
                ref={videoCamRef}
                type="file"
                accept="video/*"
                capture="environment"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setFiles((prev) => [...prev, f].slice(0, 10));
                  e.target.value = "";
                }}
              />
              <input
                ref={videoRef}
                type="file"
                accept="video/*"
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
                      <MediaPreview
                        key={i}
                        file={f}
                        onRemove={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      />
                    ))}
                    {files.length < 10 && (
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                      >
                        <Plus className="h-5 w-5" />
                        <span className="text-xs">Add</span>
                      </button>
                    )}
                  </div>
                  <p className="text-center text-xs text-muted-foreground">{files.length}/10 sealed</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => cameraRef.current?.click()}
                    className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-foreground/40 bg-foreground/5 text-foreground transition-colors hover:bg-foreground/10"
                  >
                    <Camera className="h-7 w-7" strokeWidth={1.6} />
                    <span className="text-xs font-medium">Shoot photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => videoCamRef.current?.click()}
                    className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-foreground/40 bg-foreground/5 text-foreground transition-colors hover:bg-foreground/10"
                  >
                    <Video className="h-7 w-7" strokeWidth={1.6} />
                    <span className="text-xs font-medium">Record video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                  >
                    <FileText className="h-7 w-7" strokeWidth={1.4} />
                    <span className="text-xs">Pick photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => videoRef.current?.click()}
                    className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                  >
                    <Video className="h-7 w-7" strokeWidth={1.4} />
                    <span className="text-xs">Pick video</span>
                  </button>
                </div>
              )}
            </Field>


            {/* Text */}
            <Field label="Text (optional)">
              <textarea
                value={textContent} onChange={(e) => setTextContent(e.target.value)}
                placeholder="What's the receipt?"
                rows={4}
                className="w-full resize-none rounded-lg border border-field bg-input px-4 py-3 text-base placeholder:text-subtle-foreground focus:border-primary"
              />
            </Field>

            {/* Voice note */}
            <Field label="Voice note (optional)">
              <VoiceRecorder value={audio} onChange={setAudio} />
            </Field>

            <Field label="Caption (sealed with the post)">
              <textarea
                value={caption} onChange={(e) => setCaption(e.target.value)}
                placeholder="Future-me will read this at reveal…"
                rows={2}
                className="w-full resize-none rounded-lg border border-field bg-input px-4 py-3 text-base placeholder:text-subtle-foreground focus:border-primary"
              />
            </Field>

            {picksHighlights && (
              <label className="flex min-h-11 items-center justify-between gap-4 rounded-2xl border border-border px-4 py-3">
                <span>
                  <span className="block text-sm font-medium">Show in Highlights</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    Friends see only the seals you mark. You can change this later.
                  </span>
                </span>
                <Switch checked={isHighlight} onCheckedChange={setIsHighlight} />
              </label>
            )}

            {err && <p className="text-sm text-destructive">{err}</p>}

            <button onClick={handleSeal} disabled={createPost.isPending}
              className="flex items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-base font-medium text-primary-foreground transition active:scale-[0.99] disabled:opacity-50">
              {createPost.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" strokeWidth={2} />}
              Seal it
            </button>
            <p className="text-center text-xs text-muted-foreground">
              Once sealed you can't edit, delete, or preview from the feed.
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
      <div className="mb-2 label-section">{label}</div>
      {children}
    </div>
  );
}

function MediaPreview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState<string>("");
  const isVideo = file.type.startsWith("video/") || /\.(mp4|webm|mov|ogv|ogg|m4v)$/i.test(file.name);
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted">
      {isVideo ? (
        <video
          src={url}
          controls
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {isVideo && (
        <div className="pointer-events-none absolute left-1 top-1 rounded bg-background/80 px-1.5 py-0.5 text-xs text-foreground backdrop-blur">
          Video
        </div>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="tap absolute right-0 top-0 z-10 text-foreground"
        aria-label="Remove"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-background/80"><X className="h-4 w-4" /></span>
      </button>
    </div>
  );
}

function VoiceRecorder({ value, onChange }: { value: Blob | null; onChange: (b: Blob | null) => void }) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const tickRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    if (value) {
      urlRef.current = URL.createObjectURL(value);
    } else {
      urlRef.current = null;
    }
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, [value]);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        onChange(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
      setElapsed(0);
      tickRef.current = window.setInterval(() => setElapsed((s) => s + 1), 1000) as unknown as number;
    } catch (e: any) {
      setError(e?.message ?? "Mic permission denied");
    }
  }

  function stop() {
    recRef.current?.stop();
    recRef.current = null;
    setRecording(false);
    if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null; }
  }

  function clear() {
    onChange(null);
    setPlaying(false);
  }

  function toggle() {
    const el = audioRef.current;
    if (!el) return;
    if (playing) { el.pause(); setPlaying(false); }
    else { el.play(); setPlaying(true); }
  }

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-muted/40 px-3 py-2.5">
        <button
          type="button"
          onClick={toggle}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground"
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <div className="flex-1 text-xs text-muted-foreground">Voice note ready · sealed at upload</div>
        <button
          type="button"
          onClick={clear}
          className="tap rounded-full text-muted-foreground hover:text-destructive"
          aria-label="Remove voice note"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        {urlRef.current && (
          <audio ref={audioRef} src={urlRef.current} onEnded={() => setPlaying(false)} hidden />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={recording ? stop : start}
        className={cn(
          "flex items-center justify-center gap-2 rounded-2xl border py-4 text-sm transition-colors",
          recording
            ? "border-destructive/60 bg-destructive/10 text-destructive"
            : "border-border text-foreground hover:border-foreground/60"
        )}
      >
        {recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
        {recording ? `Recording… ${formatTime(elapsed)} · tap to stop` : "Record voice note"}
      </button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function formatTime(s: number) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const r = (s % 60).toString().padStart(2, "0");
  return `${m}:${r}`;
}

function SealedConfirmation({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-5 text-center">
      <Lock className="h-20 w-20 text-foreground animate-pulse-soft" strokeWidth={1} />
      <h1 className="mt-8 font-display text-5xl leading-none">Sealed.</h1>
      <p className="mt-4 max-w-xs text-sm text-muted-foreground">
        Nobody else sees this until reveal. You can peek at your own vault from your profile.
      </p>
      <button onClick={onDone} className="mt-10 min-h-11 rounded-full border border-field px-6 text-sm text-foreground hover:bg-secondary transition-colors">
        Back to vault
      </button>
    </div>
  );
}
