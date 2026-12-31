import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { isVideoUrl } from '@/lib/domain/media';
export type MediaReceipt = { id: string; text_content: string | null; caption: string | null; mediaUrls: string[]; audioUrl: string | null; created_at?: string };
/** One player for personal and group receipts. No invisible hit zones over media. */
export function SealMedia({ post }: { post: MediaReceipt }) {
  const [index,setIndex] = useState(0); const [full,setFull] = useState(false); const [failed,setFailed] = useState(false); const [version,setVersion] = useState(0);
  const url = post.mediaUrls[Math.min(index,post.mediaUrls.length-1)];
  const visual = (expanded = false) => url && <div className={expanded ? 'relative h-[65dvh] overflow-hidden bg-secondary' : 'relative aspect-[4/5] max-h-[70dvh] overflow-hidden rounded-2xl border border-border bg-secondary'}>
    {isVideoUrl(url) ? <video key={`${url}-${version}`} aria-label="Receipt video" src={url} controls playsInline preload="none" className="h-full w-full object-contain" onError={() => setFailed(true)} /> : <img key={`${url}-${version}`} src={url} alt="Sealed progress" width={800} height={1000} fetchPriority="high" className="h-full w-full object-contain" onError={() => setFailed(true)} />}
  </div>;
  return <div className="space-y-3">{url && <>{visual()}{failed && <div role="alert" className="text-sm text-muted-foreground">Media couldn’t load. <Button variant="outline" onClick={() => { setFailed(false);setVersion(v => v+1); }}>Retry media</Button></div>}
    <div className="flex flex-wrap items-center justify-between gap-2"><Button variant="outline" size="sm" disabled={index === 0} aria-label="Previous attachment" onClick={() => { setIndex(v => v-1); setFailed(false); }}>←</Button><span className="text-sm">Attachment {index+1}/{post.mediaUrls.length}</span><Button variant="outline" size="sm" disabled={index >= post.mediaUrls.length-1} aria-label="Next attachment" onClick={() => { setIndex(v => v+1); setFailed(false); }}>→</Button>{!isVideoUrl(url) && <Button variant="ghost" size="sm" onClick={() => setFull(true)}>Full view</Button>}</div>
    <Dialog open={full} onOpenChange={setFull}><DialogContent className="max-w-3xl"><DialogTitle>Sealed progress · attachment {index+1}</DialogTitle>{visual(true)}</DialogContent></Dialog></>}
    {post.text_content && <p className={`whitespace-pre-wrap break-words ${url ? 'text-base leading-relaxed' : 'rounded-2xl border border-border bg-card p-7 font-display text-3xl leading-relaxed'}`}>{post.text_content}</p>}
    {post.audioUrl && <audio aria-label="Receipt voice note" key={post.audioUrl} controls preload="none" src={post.audioUrl} className="w-full" />}
    {post.caption && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{post.caption}</p>}
    {!url && !post.text_content && !post.audioUrl && !post.caption && <p className="rounded-xl border border-border p-5 text-sm text-muted-foreground">This receipt’s media is unavailable. Try reopening the reveal.</p>}
    {post.created_at && <time className="block text-xs text-muted-foreground">Accepted {new Date(post.created_at).toLocaleString()}</time>}
  </div>;
}
