import { createFileRoute, Link, useBlocker } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { DeadlineField, localInput } from '@/components/DeadlineField';
import { REVEAL_FORMATS, revealFormat, type RevealFormat } from '@/lib/domain/reveal';
import { Lock, Plus, ArrowUp, ArrowDown, Camera, Video } from 'lucide-react';
import { TopBar } from '@/components/TopBar';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { EmptyState, LoadingState } from '@/components/ui/state';
import { MediaPreview, VoiceRecorder } from '@/components/SealRecording';
import { CountdownTimer } from '@/components/CountdownTimer';
import { useCreateGoal, useMyGoals, useProfiles } from '@/lib/api/goals';
import { useCreatePost } from '@/lib/api/posts';
import { useTeamChallengeDetail } from '@/lib/api/teams';
import { useFriendIds } from '@/lib/api/friends';
import { useDraft, useSaveDraft } from '@/lib/api/drafts';
import { useSettings } from '@/lib/api/settings';
import { useServerClock } from '@/hooks/useServerClock';
import { commitmentState } from '@/lib/domain/commitment';
import { validateMedia } from '@/lib/domain/media';
import { friendlyError } from '@/lib/connection-error';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
export const Route = createFileRoute('/create')({
  validateSearch: (s: Record<string, unknown>): { goal?: string; challenge?: string; followup?: string } => ({
    ...(typeof s['goal'] === 'string' ? { goal: s['goal'] } : {}), ...(typeof s['challenge'] === 'string' ? { challenge: s['challenge'] } : {}),
    ...(typeof s['followup'] === 'string' ? { followup: s['followup'] } : {}),
  }), component: Create,
  head: () => ({ meta: [{ title: 'Seal — LOCKEDIN' }, { name: 'description', content: 'Start a commitment or seal honest progress for an existing one.' },
    { property: 'og:title', content: 'Seal — LOCKEDIN' }, { property: 'og:description', content: 'Your work, your deadline, your trusted audience.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
});
const categories = ['Career','Fitness','Creative','Academic','Personal','Side Hustle','Mental Health'];
function Create() {
  const search = Route.useSearch(); const nav = Route.useNavigate(); const now = useServerClock();
  const myGoals = useMyGoals(); const team = useTeamChallengeDetail(search.challenge); const settings = useSettings();
  const friends = useFriendIds(); const cards = useProfiles(friends.data); const create = useCreateGoal(); const seal = useCreatePost();
  const draft = useDraft('composer'); const saveDraft = useSaveDraft('composer');
  const [step, setStep] = useState<'choose'|'lock'|'review'|'post'|'receipt'>(search.challenge || search.goal ? 'post' : search.followup ? 'lock' : 'choose');
  const [goalId, setGoalId] = useState(search.goal ?? ''); const [title, setTitle] = useState(search.followup ?? '');
  const [category, setCategory] = useState('Personal'); const [why, setWhy] = useState(''); const [description, setDescription] = useState(''); const [criterion, setCriterion] = useState('');
  const [deadline, setDeadline] = useState(''); const [startsAt, setStartsAt] = useState(''); const [rhythm, setRhythm] = useState('daily'); const [format, setFormat] = useState('reel');
  const [audience, setAudience] = useState('me'); const [viewers, setViewers] = useState<string[]>([]); const [partners, setPartners] = useState<string[]>([]);
  const [text, setText] = useState(''); const [caption, setCaption] = useState(''); const [files, setFiles] = useState<File[]>([]); const [audio, setAudio] = useState<Blob | null>(null); const [highlight, setHighlight] = useState(false);
  const [reviewSeal, setReviewSeal] = useState(false); const [err, setErr] = useState(''); const [progress, setProgress] = useState({ phase: '', completed: 0, total: 0 });
  const [receipt, setReceipt] = useState<{ id: string; created_at: string } | null>(null); const request = useRef(''); const fileRef = useRef<HTMLInputElement>(null); const photoRef = useRef<HTMLInputElement>(null); const videoRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setDeadline(localInput(Date.now() + 7 * 86400000)); }, []);
  const audienceChosen = useRef(false);
  useEffect(() => { if (settings.data && !audienceChosen.current) setAudience(settings.data.default_audience); }, [settings.data]);
  useEffect(() => { if (search.goal) { setGoalId(search.goal); setStep('post'); } else if (search.challenge) setStep('post'); }, [search.goal, search.challenge]);
  // Set just before leaving on purpose, when the draft has already become a commitment.
  const leaving = useRef(false);
  useEffect(() => { if (!search.goal && !search.challenge && !search.followup) setStep(v => v === 'post' || v === 'receipt' ? 'choose' : v); }, [search.goal, search.challenge, search.followup]);
  const dirty = step !== 'receipt' && !!(title || text || caption || files.length || audio);
  const blocker = useBlocker({ shouldBlockFn: () => !leaving.current && (dirty || seal.isPending), enableBeforeUnload: dirty || seal.isPending, withResolver: true });
  const selected = myGoals.data.find(g => g.id === goalId); const destination = search.challenge ? team.data?.challenge : selected;
  const open = destination && commitmentState(destination, now) === 'active'; const destinationTitle = destination?.title ?? title;
  const summaryDate = (value: string) => new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  const toggle = (id: string, list: string[], set: (v: string[]) => void) => set(list.includes(id) ? list.filter(v => v !== id) : [...list, id]);
  async function addFiles(list: File[]) { try { if (files.length + list.length > 10) throw new Error('A receipt can hold up to 10 attachments.'); for (const f of list) await validateMedia(f); setFiles(v => [...v, ...list]); setErr(''); } catch (e) { setErr(friendlyError(e)); } }
  async function storeDraft() { try { await saveDraft.mutateAsync({ title, category, why, description, criterion, deadline, startsAt, rhythm, format, audience, viewers, partners, goalId, text, caption, highlight, step, challenge: search.challenge ?? '' }); toast.success('Text draft saved. Keep this page open to retain attachments.'); } catch (e) { setErr(friendlyError(e)); } }
  function restore() { const d = draft.data; if (!d) return;
    const str = (key: string) => typeof d[key] === 'string' ? d[key] as string : '';
    setTitle(str('title')); setCategory(str('category') || 'Personal'); setWhy(str('why')); setDescription(str('description')); setCriterion(str('criterion')); setDeadline(str('deadline')); setStartsAt(str('startsAt')); setRhythm(str('rhythm') || 'daily'); setFormat(str('format') || 'reel'); audienceChosen.current = true; setAudience(str('audience') || 'me'); setViewers(Array.isArray(d['viewers']) ? d['viewers'] as string[] : []); setPartners(Array.isArray(d['partners']) ? d['partners'] as string[] : []); setText(str('text')); setCaption(str('caption')); setGoalId(str('goalId')); setHighlight(!!d['highlight']);
    if (str('challenge')) { leaving.current = true; nav({ to: '/create', search: { challenge: str('challenge') } }).finally(() => { leaving.current = false; }); }
    setStep(str('step') === 'post' ? 'post' : 'lock'); toast.message('Text draft restored. Reattach any photos or recordings.');
  }
  function validateLock() { if (!title.trim()) return 'Give your commitment a title.'; if (!deadline || +new Date(deadline) <= now) return 'Choose a deadline in the future.'; if (startsAt && +new Date(startsAt) >= +new Date(deadline)) return 'The deadline must be after the start.'; if (audience === 'selected' && !viewers.length && !partners.length) return 'Choose a trusted friend or use Only me.'; return ''; }
  async function startLock() { const problem = validateLock(); if (problem) { setErr(problem); setStep('lock'); return; } try {
    const id = await create.mutateAsync({ title, category, why, description, successCriterion: criterion, deadline: new Date(deadline).toISOString(), startsAt: startsAt ? new Date(startsAt).toISOString() : undefined, format, audience, checkinEvery: rhythm, viewers, partners });
    await saveDraft.mutateAsync(null).catch(() => {}); leaving.current = true; toast.success('Your commitment has started.'); nav({ to: '/lock/$id', params: { id } });
  } catch (e) { setErr(friendlyError(e)); } }
  async function acceptSeal() { if (!open || seal.isPending) return; setErr(''); if (!request.current) request.current = crypto.randomUUID();
    try { const r = await seal.mutateAsync({ requestId: request.current, goalId: search.challenge ? undefined : goalId, challengeId: search.challenge, textContent: text, caption, files, audio, isHighlight: highlight, onProgress: (phase, completed, total) => setProgress({ phase, completed, total }) });
      setReceipt(r); setStep('receipt'); setReviewSeal(false); await saveDraft.mutateAsync(null).catch(() => {});
    } catch (e) { setErr(friendlyError(e)); setProgress({ phase: 'Failed — your draft is still here', completed: 0, total: 0 }); }
  }
  if (step === 'receipt' && receipt) return <div className="px-5 py-12 text-center"><Lock className="mx-auto h-16 w-16 animate-lock-seal text-primary" /><h1 className="mt-6 font-display text-5xl">Sealed. Recorded.</h1><p className="mt-3 text-sm text-muted-foreground">The server accepted your progress for {destinationTitle}.</p><dl className="mx-auto mt-8 max-w-md space-y-4 rounded-2xl border border-border p-5 text-left text-sm"><div><dt className="text-muted-foreground">Receipt</dt><dd className="break-all font-mono">{receipt.id}</dd></div><div><dt className="text-muted-foreground">Accepted</dt><dd>{summaryDate(receipt.created_at)}</dd></div><div><dt className="text-muted-foreground">Opens</dt><dd>{destination && summaryDate(destination.deadline)}</dd></div></dl><Button asChild className="mt-6">{search.challenge ? <Link to="/group/$id" params={{ id: search.challenge }}>Back to challenge</Link> : <Link to="/lock/$id" params={{ id: goalId }}>Back to commitment</Link>}</Button></div>;
  return <div><TopBar title="Seal" subtitle={step === 'choose' ? 'Commit, then document the work.' : step === 'post' ? 'A receipt for your progress' : 'Start a meaningful commitment'} />
    <div className="space-y-5 px-5 py-6">
      {step === 'choose' && <>
        <Button className="w-full" onClick={() => setStep('lock')}><Plus />Start a new commitment</Button>
        {draft.data && <Button variant="outline" className="w-full" onClick={restore}>Restore saved draft</Button>}
        <h2 className="font-display text-2xl">Or add progress</h2>
        {myGoals.isLoading ? <LoadingState /> : myGoals.isError ? <Button variant="outline" onClick={() => myGoals.refetch()}>Retry commitments</Button> : myGoals.data.filter(g => commitmentState(g, now) === 'active').length === 0 ? <EmptyState message="No open commitments yet. Start one above." /> : myGoals.data.filter(g => commitmentState(g, now) === 'active').map(g => <Button key={g.id} variant="outline" className="h-auto w-full justify-between whitespace-normal text-left" onClick={() => { setGoalId(g.id); setStep('post'); request.current = ''; }}><span className="font-display text-xl">{g.title}</span><CountdownTimer target={+new Date(g.deadline)} size="sm" /></Button>)}
      </>}
      {step === 'lock' && <form className="space-y-5" onSubmit={e => { e.preventDefault(); const problem = validateLock(); setErr(problem); if (!problem) setStep('review'); }}>
        <Field label="Commitment title"><Input value={title} onChange={e => setTitle(e.target.value)} maxLength={120} placeholder="Finish the first draft of my portfolio" required /></Field>
        <Field label="Category"><Select value={category} onValueChange={setCategory}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></Field>
        <DeadlineField value={deadline} onChange={setDeadline} now={now} />
        <Field label="Audience" hint="Friends means the people in your circle when you start. Adding a friend later does not share old locks."><Select value={audience} onValueChange={v => { audienceChosen.current = true; setAudience(v); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="me">Only me</SelectItem><SelectItem value="friends">My current friends</SelectItem><SelectItem value="selected">Selected trusted friends</SelectItem></SelectContent></Select></Field>
        {audience === 'selected' && <FriendPicker title="Choose who can open it" ids={viewers} toggle={id => toggle(id, viewers, setViewers)} friends={cards.data} loading={friends.isLoading || cards.isLoading} />}
        <fieldset><legend className="mb-2 text-sm font-medium">How should it be revealed?</legend><div className="grid gap-2 sm:grid-cols-2">{(Object.keys(REVEAL_FORMATS) as RevealFormat[]).map(key => <button key={key} type="button" aria-pressed={format === key} onClick={() => setFormat(key)} className={cn('press flex items-start gap-4 rounded-xl border p-4 text-left', format === key ? 'border-primary bg-primary/10' : 'border-border hover:border-field')}><FormatSketch format={key} /><span><span className="block font-display text-xl">{REVEAL_FORMATS[key].name}</span><span className="mt-1 block text-sm text-muted-foreground">{REVEAL_FORMATS[key].explains}</span></span></button>)}</div></fieldset>
        <p className="text-sm text-muted-foreground">Others see that you sealed, not the proof, until the deadline. Only you can preview your own receipts. If you choose Highlights and mark none, others see nothing.</p>
        <details><summary className="min-h-11 cursor-pointer text-sm text-primary">Make it personal · optional details</summary><div className="space-y-4 pt-3">
          <Field label="Why does this matter to you?"><Textarea value={why} onChange={e => setWhy(e.target.value)} maxLength={1000} /></Field>
          <Field label="Description"><Textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={1000} /></Field>
          <Field label="What would success look like?"><Input value={criterion} onChange={e => setCriterion(e.target.value)} maxLength={300} /></Field>
          <Field label="Start date and time (optional)"><Input type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} /></Field>
          <Field label="Check-in rhythm"><Select value={rhythm} onValueChange={setRhythm}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{[['none','When I choose'],['daily','Every day'],['every_other','Every other day'],['weekly','Weekly']].map(([id,label]) => <SelectItem value={id} key={id}>{label}</SelectItem>)}</SelectContent></Select></Field>
          <FriendPicker title="Accountability partners · progress only unless also in the audience" ids={partners} toggle={id => toggle(id, partners, setPartners)} friends={cards.data} loading={friends.isLoading || cards.isLoading} />
        </div></details>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}<div className="flex flex-wrap gap-2"><Button>Review commitment</Button><Button type="button" variant="outline" loading={saveDraft.isPending} onClick={storeDraft}>Save draft</Button><Button type="button" variant="ghost" onClick={() => setStep('choose')}>Back</Button></div>
      </form>}
      {step === 'review' && <><h2 className="font-display text-3xl">Before you lock it in</h2><dl className="space-y-4 rounded-2xl border border-border p-5"><div><dt className="text-sm text-muted-foreground">Commitment</dt><dd className="font-display text-2xl">{title}</dd></div><div><dt className="text-sm text-muted-foreground">Audience</dt><dd>{audience === 'me' ? 'Only me' : audience === 'friends' ? 'My current friends' : `${viewers.length} trusted friends`}{partners.length > 0 && ` · ${partners.length} progress-only partners unless also in the audience`}</dd></div><div><dt className="text-sm text-muted-foreground">Opens</dt><dd>{summaryDate(deadline)}</dd></div><div><dt className="text-sm text-muted-foreground">Format</dt><dd>{revealFormat(format).name} · {revealFormat(format).explains}</dd></div></dl><p className="text-sm text-warning">Once started, the commitment, deadline and format cannot be changed. Audience access can be revoked; anything already downloaded cannot be taken back.</p>{err && <p role="alert" className="text-sm text-destructive">{err}</p>}<div className="flex gap-2"><Button loading={create.isPending} onClick={startLock}>Start commitment</Button><Button variant="outline" onClick={() => setStep('lock')}>Edit draft</Button></div></>}
      {step === 'post' && <>
        {myGoals.isLoading || (search.challenge && team.isLoading) ? <LoadingState /> : !destination ? <EmptyState message="This commitment is unavailable to you." action={<Button onClick={() => setStep('choose')}>Choose another</Button>} /> : !open ? <EmptyState message={commitmentState(destination, now) === 'scheduled' ? 'This commitment has not started yet.' : 'This commitment has revealed. New receipts are no longer accepted.'} action={<Button asChild>{search.challenge ? <Link to="/group/$id" params={{ id: search.challenge }}>View challenge</Link> : <Link to="/lock/$id" params={{ id: goalId }}>View commitment</Link>}</Button>} /> : <>
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5"><p className="text-sm text-muted-foreground">Sealing for</p><h2 className="mt-1 font-display text-3xl">{destinationTitle}</h2><div className="mt-3 flex flex-wrap justify-between gap-2 text-sm"><span>{search.challenge ? 'Challenge members' : selected?.audience === 'me' ? 'Only you and any progress-only partners' : 'Your chosen trusted audience'}</span><CountdownTimer target={+new Date(destination.deadline)} size="sm" /></div></div>
          <Field label="What progress did you make?"><Textarea value={text} onChange={e => setText(e.target.value)} rows={4} maxLength={10000} placeholder="An honest note about the work." /></Field>
          <fieldset><legend className="mb-2 text-sm">Photos and videos · up to 10, 50 MB each</legend><input ref={fileRef} type="file" accept="image/*,video/*" multiple hidden onChange={e => { addFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} /><input ref={photoRef} type="file" accept="image/*" capture="environment" hidden onChange={e => { addFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} /><input ref={videoRef} type="file" accept="video/*" capture="environment" hidden onChange={e => { addFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
            <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => fileRef.current?.click()}><Plus />Choose files</Button><Button variant="ghost" onClick={() => photoRef.current?.click()}><Camera />Take photo</Button><Button variant="ghost" onClick={() => videoRef.current?.click()}><Video />Record video</Button></div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">{files.map((f,i) => <div key={`${f.name}-${i}`}><MediaPreview file={f} onRemove={() => setFiles(v => v.filter((_,j) => j !== i))} /><div className="mt-1 flex items-center justify-between gap-2"><span className="min-w-0 truncate text-xs">{f.name} · {(f.size / 1048576).toFixed(1)} MB</span><div className="flex"><Button size="icon" variant="ghost" disabled={i === 0} aria-label={`Move attachment ${i+1} earlier`} onClick={() => setFiles(v => { const n = [...v]; [n[i-1],n[i]] = [n[i],n[i-1]]; return n; })}><ArrowUp /></Button><Button size="icon" variant="ghost" disabled={i === files.length-1} aria-label={`Move attachment ${i+1} later`} onClick={() => setFiles(v => { const n = [...v]; [n[i+1],n[i]] = [n[i],n[i+1]]; return n; })}><ArrowDown /></Button></div></div></div>)}</div>
          </fieldset>
          <div><h3 className="mb-2 text-sm">Voice note · listen before sealing</h3><VoiceRecorder value={audio} onChange={setAudio} /><input aria-label="Choose an audio recording" type="file" accept="audio/*" className="mt-3 w-full text-sm" onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { await validateMedia(f,true); setAudio(f); } catch (err) { setErr(friendlyError(err)); } }} /></div>
          <Field label="Caption (optional, sealed too)"><Textarea value={caption} onChange={e => setCaption(e.target.value)} maxLength={2000} rows={2} /></Field>
          {selected?.format === 'highlights' && <label className="flex min-h-11 items-center justify-between text-sm">Include this receipt in Highlights<Switch checked={highlight} onCheckedChange={setHighlight} /></label>}
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          {seal.isPending && <div role="status" className="text-sm"><p>{progress.phase}{progress.total > 0 ? ` · ${progress.completed}/${progress.total} files` : ''}</p><p className="text-muted-foreground">Keep this page open. Success appears only after acceptance.</p></div>}
          <div className="flex flex-wrap gap-2"><Button disabled={(!text.trim() && !files.length && !audio) || seal.isPending} onClick={() => setReviewSeal(true)}><Lock />Review and seal</Button><Button variant="outline" loading={saveDraft.isPending} disabled={seal.isPending} onClick={storeDraft}>Save text draft</Button><Button variant="ghost" disabled={seal.isPending} onClick={() => { setStep('choose'); request.current = ''; }}>Change commitment</Button></div>
          <p className="text-sm text-muted-foreground">You can preview your accepted receipts from the commitment page. Others wait for the reveal. Accepted receipts cannot be edited.</p>
        </>}
      </>}
    </div>
    <Dialog open={reviewSeal} onOpenChange={v => { if (!seal.isPending) setReviewSeal(v); }}><DialogContent><DialogTitle>Seal for {destinationTitle}?</DialogTitle><DialogDescription>Opens {destination && summaryDate(destination.deadline)}. {search.challenge ? 'Only challenge members can see your proof after the deadline.' : 'Only your permitted reveal audience can see your proof after the deadline.'} You may preview your own receipt. After acceptance, content and time are fixed.</DialogDescription><p className="text-sm">{text.trim() ? 'Text · ' : ''}{files.length} attachment{files.length === 1 ? '' : 's'}{audio ? ' · voice note' : ''}{highlight ? ' · a Highlight' : ''}</p>{err && <p role="alert" className="text-sm text-destructive">{err}</p>}<Button loading={seal.isPending} onClick={acceptSeal}>{seal.isPending ? progress.phase || 'Preparing' : 'Accept and seal'}</Button><Button disabled={seal.isPending} variant="outline" onClick={() => setReviewSeal(false)}>Keep editing</Button></DialogContent></Dialog>
    <Dialog open={blocker.status === 'blocked'} onOpenChange={v => { if (!v) blocker.reset?.(); }}><DialogContent><DialogTitle>{seal.isPending ? 'Your seal is being accepted' : 'Leave this draft?'}</DialogTitle><DialogDescription>{seal.isPending ? 'Wait for confirmation so you know the receipt was accepted.' : 'Unsaved text and attachments will be lost. Save the text draft first if you want to come back.'}</DialogDescription>{!seal.isPending && <Button variant="destructive" onClick={() => blocker.proceed?.()}>Leave without saving</Button>}<Button variant="outline" onClick={() => blocker.reset?.()}>Stay here</Button></DialogContent></Dialog>
  </div>;
}
function FriendPicker({ title, ids, toggle, friends, loading }: { title: string; ids: string[]; toggle: (id: string) => void; friends?: Record<string,{ id: string; username: string }>; loading: boolean }) {
  return <fieldset><legend className="mb-2 text-sm">{title}</legend>{loading ? <LoadingState /> : !Object.keys(friends ?? {}).length ? <p className="text-sm text-muted-foreground">No friends yet. You can start privately and share later.</p> : <div className="flex flex-wrap gap-2">{Object.values(friends ?? {}).map(p => <Button type="button" key={p.id} variant={ids.includes(p.id) ? 'default' : 'outline'} aria-pressed={ids.includes(p.id)} onClick={() => toggle(p.id)}>@{p.username}</Button>)}</div>}</fieldset>;
}
/** A tiny picture of each style, so the choice is recognisable before reading. */
function FormatSketch({ format }: { format: RevealFormat }) {
  const block = 'rounded-[3px] bg-primary/70'; const quiet = 'rounded-[3px] bg-muted-foreground/25';
  return <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-background p-1.5">
    {format === 'reel' && <span className="flex h-full w-full gap-1"><span className={cn(quiet, 'w-1/5')} /><span className={cn(block, 'flex-1')} /><span className={cn(quiet, 'w-1/5')} /></span>}
    {format === 'collage' && <span className="grid h-full w-full grid-cols-2 gap-1"><span className={cn(block, 'col-span-2')} /><span className={block} /><span className={block} /></span>}
    {format === 'final' && <span className="flex h-full w-full items-end gap-1"><span className={cn(quiet, 'h-1/3 flex-1')} /><span className={cn(quiet, 'h-1/2 flex-1')} /><span className={cn(block, 'h-full flex-[2]')} /></span>}
    {format === 'highlights' && <span className="grid h-full w-full grid-cols-3 gap-1">{[0, 1, 0, 0, 0, 1].map((on, i) => <span key={i} className={on ? block : quiet} />)}</span>}
  </span>;
}
