import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, GalleryHorizontalEnd, LayoutGrid, Mic, Play, Type } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { SealMedia, type MediaReceipt } from '@/components/SealMedia';
import { collageTiles } from '@/lib/domain/reveal';
import { isVideoUrl } from '@/lib/domain/media';
import { cn } from '@/lib/utils';
export type PlayerReceipt = MediaReceipt & { author?: string };
const day = (iso: string) => new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
/** Plays revealed receipts as a reel or a collage. It opens in the style the owner chose; the viewer may switch. */
export function RevealPlayer<T extends PlayerReceipt>({ posts, format, footer }: { posts: T[]; format: string; footer?: (post: T) => ReactNode }) {
  const [view, setView] = useState<'reel' | 'collage'>(format === 'collage' ? 'collage' : 'reel');
  const [index, setIndex] = useState(0); const [opened, setOpened] = useState<{ id: string; start: number } | null>(null);
  const current = posts[Math.min(index, posts.length - 1)];
  const tiles = collageTiles(posts); const openPost = posts.find(p => p.id === opened?.id);
  if (!current) return null;
  return <div className="space-y-5">
    {tiles.length > 1 && <div role="group" aria-label="How to view this reveal" className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1">
      {([['reel', 'Reel', GalleryHorizontalEnd], ['collage', 'Collage', LayoutGrid]] as const).map(([key, label, Icon]) => <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)} className={cn('press flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium', view === key ? 'bg-background text-foreground' : 'text-muted-foreground hover:text-foreground')}><Icon className="h-4 w-4" aria-hidden />{label}</button>)}
    </div>}
    {view === 'reel' ? <section aria-label="Reel" className="space-y-4">
      {posts.length > 1 && <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1" aria-hidden>{posts.map((p, i) => <span key={p.id} className={cn('h-1 flex-1 rounded-full transition-colors', i <= index ? 'bg-primary' : 'bg-secondary')} />)}</div>
        <p className="shrink-0 font-mono text-xs text-muted-foreground" aria-live="polite"><span className="sr-only">Receipt </span>{index + 1} / {posts.length}</p>
      </div>}
      <div key={current.id} className="animate-reveal">{current.author && <p className="mb-3 text-sm font-medium">@{current.author}</p>}<SealMedia post={current} /></div>
      {footer?.(current)}
      {posts.length > 1 && <div className="grid grid-cols-2 gap-3"><Button variant="outline" disabled={index === 0} onClick={() => setIndex(i => i - 1)}><ChevronLeft />Previous</Button><Button disabled={index >= posts.length - 1} onClick={() => setIndex(i => i + 1)}>Next<ChevronRight /></Button></div>}
    </section> : <section aria-label="Collage" className="grid grid-cols-2 gap-2">
      {tiles.map(({ key, post, url, attachment, wide }, i) => <button key={key} type="button" onClick={() => setOpened({ id: post.id, start: attachment })}
        aria-label={`Open ${url ? (isVideoUrl(url) ? 'video' : 'photo') : post.text_content ? 'note' : 'voice note'} sealed ${day(post.created_at)}${post.author ? ` by ${post.author}` : ''}`}
        style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
        className={cn('press animate-reveal relative overflow-hidden rounded-xl border border-border bg-card text-left', wide ? 'col-span-2 aspect-[16/10]' : 'aspect-square')}>
        {!url ? <span className="flex h-full flex-col p-4 pb-9">{post.text_content || post.caption
            ? <span className={cn('overflow-hidden font-display leading-snug', wide ? 'line-clamp-5 text-2xl' : 'line-clamp-5 text-lg')}>{post.text_content ?? post.caption}</span>
            : <Mic className="m-auto h-8 w-8 text-primary" aria-hidden />}</span>
          : isVideoUrl(url) ? <><video src={`${url}#t=0.1`} muted playsInline preload="metadata" tabIndex={-1} aria-hidden className="h-full w-full object-cover" /><span className="absolute inset-0 flex items-center justify-center"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-background/80"><Play className="h-5 w-5" aria-hidden /></span></span></>
          : <img src={url} alt="" width={600} height={600} loading={i < 4 ? 'eager' : 'lazy'} className="h-full w-full object-cover" />}
        <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-background/75 px-3 py-1.5 text-xs"><span className="min-w-0 truncate">{post.author ? `@${post.author} · ` : ''}{day(post.created_at)}</span>{url && post.text_content && <Type className="ml-auto h-3.5 w-3.5 shrink-0 text-primary" aria-label="with a note" />}{post.audioUrl && (url || post.text_content) && <Mic className={cn('h-3.5 w-3.5 shrink-0 text-primary', !(url && post.text_content) && 'ml-auto')} aria-label="with a voice note" />}</span>
      </button>)}
    </section>}
    <Dialog open={!!openPost} onOpenChange={open => { if (!open) setOpened(null); }}><DialogContent className="max-h-[92dvh] max-w-lg overflow-y-auto" aria-describedby={undefined}><DialogTitle>{openPost?.author ? `@${openPost.author} · ` : 'Receipt '}{openPost && `${posts.indexOf(openPost) + 1} of ${posts.length}`}</DialogTitle>{openPost && opened && <><SealMedia key={`${opened.id}-${opened.start}`} post={openPost} start={opened.start} />{footer?.(openPost)}</>}</DialogContent></Dialog>
  </div>;
}
