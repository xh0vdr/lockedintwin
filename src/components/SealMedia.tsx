import { useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { isVideoUrl } from '@/lib/domain/media';
export type MediaReceipt = { id: string; text_content: string | null; caption: string | null; mediaUrls: string[]; audioUrl: string | null; created_at: string };
/** One player for personal, group and sample receipts. No invisible hit zones over media. */
export function SealMedia({ post, start = 0 }: { post: MediaReceipt; start?: number }) {
  const [index, setIndex] = useState(start); const [full, setFull] = useState(false); const [failed, setFailed] = useState(false); const [version, setVersion] = useState(0);
  const total = post.mediaUrls.length;
  const url = post.mediaUrls[Math.min(index, total - 1)];
  const show = (next: number) => { setIndex(next); setFailed(false); };
  const label = `Progress photo ${index + 1} of ${total}${post.caption ? `: ${post.caption}` : ''}`;
  const visual = (expanded = false) => url && <div className={expanded ? 'h-[70dvh] overflow-hidden rounded-xl bg-secondary' : 'relative aspect-[4/5] max-h-[70dvh] w-full overflow-hidden rounded-2xl border border-border bg-secondary'}>
    {isVideoUrl(url)
      ? <video key={`${url}-${version}`} aria-label={`Progress video ${index + 1} of ${total}`} src={url} controls playsInline preload="metadata" className="h-full w-full object-contain" onError={() => setFailed(true)} />
      : <img key={`${url}-${version}`} src={url} alt={label} width={800} height={1000} fetchPriority="high" className="h-full w-full object-contain" onError={() => setFailed(true)} />}
  </div>;
  return <div className="space-y-4">{url && <>{visual()}
    {failed && <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">This file couldn’t load.<Button variant="outline" size="sm" onClick={() => { setFailed(false); setVersion(v => v + 1); }}>Try again</Button></div>}
    {(total > 1 || !isVideoUrl(url)) && <div className="flex flex-wrap items-center justify-between gap-2">
      {total > 1 ? <div className="flex items-center gap-2"><Button variant="outline" size="icon" disabled={index === 0} aria-label="Previous attachment" onClick={() => show(index - 1)}><ChevronLeft /></Button><span className="text-sm text-muted-foreground" aria-live="polite">Attachment {index + 1} of {total}</span><Button variant="outline" size="icon" disabled={index >= total - 1} aria-label="Next attachment" onClick={() => show(index + 1)}><ChevronRight /></Button></div> : <span />}
      {!isVideoUrl(url) && <Button variant="ghost" size="sm" onClick={() => setFull(true)}><Maximize2 />Full view</Button>}
    </div>}
    <Dialog open={full} onOpenChange={setFull}><DialogContent className="max-w-3xl" aria-describedby={undefined}><DialogTitle>Attachment {index + 1} of {total}</DialogTitle>{visual(true)}</DialogContent></Dialog></>}
    {post.text_content && <p className={`whitespace-pre-wrap break-words ${url ? 'text-base leading-relaxed' : 'rounded-2xl border border-border bg-card p-7 font-display text-3xl leading-snug'}`}>{post.text_content}</p>}
    {post.audioUrl && <audio aria-label="Voice note" key={post.audioUrl} controls preload="metadata" src={post.audioUrl} className="w-full" />}
    {post.caption && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{post.caption}</p>}
    {!url && !post.text_content && !post.audioUrl && !post.caption && <p className="rounded-xl border border-border p-5 text-sm text-muted-foreground">What was sealed here couldn’t be loaded. Try reopening the reveal.</p>}
    <time dateTime={post.created_at} className="block text-xs text-muted-foreground">Sealed {new Date(post.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</time>
  </div>;
}
