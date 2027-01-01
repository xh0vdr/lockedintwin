import { useEffect, useRef, useState } from 'react';
import { X, Mic, Square, Play, Pause, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
export function MediaPreview({ file, onRemove }: { file: File; onRemove: () => void }) {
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
          src={url || undefined}
          controls
          playsInline
          className="absolute inset-0 h-full w-full object-contain"
        />
      ) : (
        <img src={url || undefined} alt="Attachment preview" className="absolute inset-0 h-full w-full object-contain" />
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

export function VoiceRecorder({ value, onChange }: { value: Blob | null; onChange: (b: Blob | null) => void }) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const tickRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = value ? URL.createObjectURL(value) : null;
    setAudioUrl(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [value]);
  useEffect(() => () => {
    if (tickRef.current) clearInterval(tickRef.current);
    const rec = recRef.current;
    if (rec) { rec.onstop = null; if (rec.state !== 'inactive') rec.stop(); rec.stream.getTracks().forEach(t => t.stop()); }
  }, []);

  async function start() {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("Recording isn’t supported here. Choose an audio file instead.");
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
      setError(e?.name === "NotAllowedError" ? "Microphone access was denied. Allow it in browser settings, or choose an audio file instead." : "Recording couldn’t start. Choose an audio file instead.");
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

  if (value) {
    return <div className="rounded-2xl border border-border p-3">
      <p className="mb-2 text-sm text-muted-foreground">Voice note ready · {(value.size / 1048576).toFixed(1)} MB</p>
      {audioUrl && <audio aria-label="Preview voice note" controls src={audioUrl} className="w-full" preload="metadata" />}
      <button type="button" onClick={clear} className="tap mt-2 text-sm text-muted-foreground" aria-label="Remove voice note"><Trash2 className="mr-2 h-4 w-4" />Remove</button>
    </div>;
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

