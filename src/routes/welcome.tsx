import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { Lock, Receipt, LockOpen } from 'lucide-react';
import { TopBar } from '@/components/TopBar';
import { BackButton } from '@/components/BackButton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RevealPlayer, type PlayerReceipt } from '@/components/RevealPlayer';
import before from '@/assets/sample-1-before.jpg.asset.json';
import parts from '@/assets/sample-2-parts.jpg.asset.json';
import sanded from '@/assets/sample-3-sanded.jpg.asset.json';
import painted from '@/assets/sample-4-painted.jpg.asset.json';
import assembled from '@/assets/sample-5-assembled.jpg.asset.json';
import restored from '@/assets/sample-6-restored.jpg.asset.json';
export const Route = createFileRoute('/welcome')({ component: Welcome,
  head: () => ({ meta: [{ title: 'How it works — LOCKEDIN' }, { name: 'description', content: 'Try a sample commitment: lock it, seal a receipt, open the reveal.' }, { property: 'og:title', content: 'How LOCKEDIN works' }, { property: 'og:description', content: 'Try a sample commitment: lock it, seal a receipt, open the reveal.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
const receipt = (n: number, day: number, url: string | null, text: string | null, caption: string | null): PlayerReceipt => ({ id: `sample-${n}`, text_content: text, caption, mediaUrls: url ? [url] : [], audioUrl: null, created_at: `2026-06-${String(day).padStart(2, '0')}T17:30:00` });
const sample: PlayerReceipt[] = [
  receipt(1, 1, before.url, null, 'Day one. It hasn’t moved in years.'), receipt(2, 3, parts.url, 'Forty-one parts. I drew a map so I can put it back together.', null),
  receipt(3, 6, null, 'Nearly gave up today. Did twenty minutes anyway.', null), receipt(4, 8, sanded.url, null, 'Sanding. So much sanding.'),
  receipt(5, 10, painted.url, null, 'Second coat is on.'), receipt(6, 13, assembled.url, null, 'It looks like a bike again.'), receipt(7, 14, restored.url, 'Rode it home.', null),
];
const steps = [
  { icon: Lock, name: 'Lock', title: 'Say what you will do, and by when.', text: 'A lock is a commitment with a deadline. Once it starts, the goal, the deadline and how it will be revealed can’t be changed.', action: 'Lock it in' },
  { icon: Receipt, name: 'Seal', title: 'Add proof while you work.', text: 'Each seal is a receipt: a photo, video, voice note or a few words. People you chose can see that you sealed something, but not what.', action: 'Seal a receipt' },
  { icon: LockOpen, name: 'Reveal', title: 'At the deadline, it opens.', text: 'Only the people you chose can look. Then you say how it really went: completed, partly, or not this time.', action: 'Jump to the deadline' },
] as const;
function Welcome() {
  const [step, setStep] = useState(0); const [view, setView] = useState<'reel' | 'collage'>('collage'); const done = step === 3; const current = steps[Math.min(step, 2)];
  return <div><TopBar title="How it works" subtitle="A one-minute sample" right={<BackButton fallback="/" />} /><div className="mx-auto max-w-2xl px-5 py-7">
    <ol className="grid grid-cols-3 gap-2" aria-label="Steps">{steps.map((s, i) => <li key={s.name} aria-current={i === step ? 'step' : undefined} className={`border-t-2 pt-2 text-sm ${i < step || i === step ? 'border-primary text-foreground' : 'border-border text-muted-foreground'}`}>{i + 1}. {s.name}</li>)}</ol>
    {!done ? <section className="mt-8" aria-live="polite"><h2 className="font-display text-4xl leading-tight">{current.title}</h2><p className="mt-3 text-base leading-relaxed text-muted-foreground">{current.text}</p>
      <article className="mt-8 rounded-2xl border border-border bg-card p-6"><div className="flex items-center justify-between gap-2"><Badge variant="secondary">Sample · fictional</Badge><Badge variant={step === 0 ? 'outline' : 'active'}>{step === 0 ? 'Draft' : 'In progress'}</Badge></div><h3 className="mt-4 font-display text-3xl">Restore the old bicycle in two weeks</h3>
        {step === 0 ? <dl className="mt-4 space-y-2 text-sm"><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Opens</dt><dd>In 14 days</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Who can open it</dt><dd>Two friends</dd></div><div className="flex justify-between gap-4"><dt className="text-muted-foreground">Reveal</dt><dd>Collage</dd></div></dl>
          : <ul className="mt-4 space-y-2">{sample.slice(0, step === 1 ? 1 : 7).map((r, i) => <li key={r.id} className="animate-reveal flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm" style={{ animationDelay: `${i * 70}ms` }}><span className="flex items-center gap-2"><Lock className="h-4 w-4 text-primary" aria-hidden />Receipt {i + 1}</span><span className="text-muted-foreground">Sealed</span></li>)}</ul>}
      </article>
      <div className="mt-6 flex flex-wrap gap-2"><Button size="lg" onClick={() => setStep(v => v + 1)}><current.icon />{current.action}</Button><Button asChild size="lg" variant="ghost"><Link to="/">Skip</Link></Button></div>
    </section> : <section className="mt-8"><Badge variant="secondary">Sample · fictional</Badge><h2 className="mt-3 font-display text-4xl leading-tight">Restore the old bicycle in two weeks</h2><p className="mb-6 mt-3 text-sm text-muted-foreground">This is a reveal. Switch between Reel and Collage, and tap any tile to open its receipt.</p>
      <RevealPlayer key={view} posts={sample} format={view} />
      <div className="mt-10 rounded-2xl border border-primary/30 bg-primary/5 p-6"><h3 className="font-display text-3xl">Your turn.</h3><p className="mt-2 text-sm text-muted-foreground">Pick something that matters. A five-minute lock is a fine way to begin.</p><div className="mt-4 flex flex-wrap gap-2"><Button asChild><Link to="/create">Start a real lock</Link></Button><Button variant="outline" onClick={() => { setView('collage'); setStep(0); }}>Replay the sample</Button></div></div>
    </section>}
  </div></div>;
}
