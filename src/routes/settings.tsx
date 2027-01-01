import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Download, LogOut, Trash2 } from 'lucide-react';
import { TopBar } from '@/components/TopBar';
import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/PasswordInput';
import { Switch } from '@/components/ui/switch';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { LoadingState } from '@/components/ui/state';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EnableNotifications } from '@/components/EnableNotifications';
import { useAuth } from '@/hooks/useAuth';
import { useMyProfile, useProfiles } from '@/lib/api/goals';
import { useUpdateProfileSettings } from '@/lib/api/profile-settings';
import { useSaveSettings, useSettings } from '@/lib/api/settings';
import { useBlockPerson, useBlocks } from '@/lib/api/social';
import { useChangePassword, useDeleteAccount, useExportData } from '@/lib/api/account';
import { friendlyError } from '@/lib/connection-error';
import { toast } from 'sonner';
export const Route = createFileRoute('/settings')({ component: SettingsPage,
  head: () => ({ meta: [{ title: 'Settings — LOCKEDIN' }, { name: 'description', content: 'Your profile, privacy, alerts, password and data.' }, { property: 'og:title', content: 'Settings — LOCKEDIN' }, { property: 'og:description', content: 'Your profile, privacy, alerts, password and data.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }) });
const topics = [['circle', 'Friends seal or share a daily'], ['responses', 'Encouragement and comments'], ['groups', 'Group activity'], ['reminders', 'Check-ins and streaks']] as const;
function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) { return <section className="border-t border-border pt-7 first:border-0 first:pt-0"><h2 className="font-display text-3xl">{title}</h2>{hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}<div className="mt-5 space-y-5">{children}</div></section>; }
function SettingsPage() {
  const { signOut } = useAuth(); const nav = useNavigate(); const settings = useSettings(); const save = useSaveSettings(); const exportData = useExportData(); const remove = useDeleteAccount(); const [password, setPassword] = useState('');
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone; const s = settings.data;
  const change = (patch: Partial<{ timezone: string; default_audience: string; muted_alerts: string[] }>, done: string) => { if (!s) return; save.mutate({ timezone: s.timezone, default_audience: s.default_audience, muted_alerts: s.muted_alerts, ...patch }, { onSuccess: () => toast.success(done), onError: e => toast.error(friendlyError(e)) }); };
  return <div><TopBar title="Settings" right={<BackButton fallback="/profile" />} /><div className="mx-auto max-w-2xl space-y-9 px-5 py-7">
    <Section title="Profile"><ProfileForm /></Section>
    {settings.isLoading ? <LoadingState label="Loading settings" /> : !s ? <Button variant="outline" onClick={() => settings.refetch()}>Retry settings</Button> : <>
      <Section title="Privacy" hint="What you seal stays hidden from everyone else until its deadline. After that, only the people you chose can open it.">
        <Field label="Who new locks are shared with" hint="You can still change this for each lock before it starts."><Select value={s.default_audience} onValueChange={v => change({ default_audience: v }, 'Saved for your next lock.')}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="me">Only me</SelectItem><SelectItem value="friends">My current friends</SelectItem><SelectItem value="selected">Friends I pick each time</SelectItem></SelectContent></Select></Field>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground"><li>Removing or blocking someone ends their access to everything you shared.</li><li>Anything they already saved to their device can’t be taken back.</li><li>Admins can see that a receipt exists, never what is inside it.</li><li>You can always preview your own receipts.</li></ul>
        <Blocked />
      </Section>
      <Section title="Alerts"><EnableNotifications /><div className="divide-y divide-border">{topics.map(([key, label]) => <label key={key} className="flex min-h-14 items-center justify-between gap-4 text-sm">{label}<Switch checked={!s.muted_alerts.includes(key)} disabled={save.isPending} onCheckedChange={on => change({ muted_alerts: on ? s.muted_alerts.filter(t => t !== key) : [...s.muted_alerts, key] }, on ? 'Turned on.' : 'Turned off.')} /></label>)}</div></Section>
      <Section title="Time" hint="Your days and streaks follow this timezone."><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm">{s.timezone.replaceAll('_', ' ')}</p>{device !== s.timezone && <Button variant="outline" size="sm" loading={save.isPending} onClick={() => change({ timezone: device }, 'Timezone updated.')}>Use {device.replaceAll('_', ' ')}</Button>}</div></Section>
    </>}
    <Section title="Password" hint="Accounts here have no email, so a forgotten password can’t be recovered by link. An admin can give you a temporary one."><PasswordForm /></Section>
    <Section title="Your data"><div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-sm text-sm text-muted-foreground">Download your commitments, receipts, reflections, dailies, comments and chats, with links to your files that work for a day.</p><Button variant="outline" loading={exportData.isPending} onClick={() => exportData.mutate(undefined, { onSuccess: () => toast.success('Your export is downloading.'), onError: e => toast.error(friendlyError(e)) })}><Download />Download my data</Button></div>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-sm text-sm text-muted-foreground">Deleting your account removes your locks, receipts, files and messages for good.</p>
        <ConfirmDialog trigger={open => <Button variant="destructive" onClick={open}><Trash2 />Delete my account</Button>} title="Delete your account?" description="This can’t be undone. Groups you organise pass to their longest-standing member." confirmLabel="Delete everything" blocked={!password} onConfirm={async () => { await remove.mutateAsync(password); nav({ to: '/' }); }}><Field label="Your password"><PasswordInput value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /></Field></ConfirmDialog></div>
    </Section>
    <Section title="Help"><div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/welcome">How it works</Link></Button><Button variant="outline" onClick={() => signOut()}><LogOut />Log out</Button></div></Section>
  </div></div>;
}
function ProfileForm() {
  const profile = useMyProfile(); const save = useUpdateProfileSettings(); const [name, setName] = useState('');
  useEffect(() => { if (profile.data) setName(profile.data.display_name ?? ''); }, [profile.data]);
  return <form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate({ display_name: name.trim() }, { onSuccess: () => toast.success('Profile saved.') }); }}><Field label="Display name" hint={`Your username, @${profile.data?.username ?? '…'}, can’t be changed.`} error={save.isError ? friendlyError(save.error) : null}><Input value={name} onChange={e => setName(e.target.value)} maxLength={40} autoComplete="name" /></Field><Button variant="outline" loading={save.isPending} disabled={!name.trim() || name.trim() === profile.data?.display_name}>Save name</Button></form>;
}
function PasswordForm() {
  const change = useChangePassword(); const [current, setCurrent] = useState(''); const [next, setNext] = useState('');
  const submit = (e: FormEvent) => { e.preventDefault(); change.mutate({ current, next }, { onSuccess: () => { toast.success('Password changed.'); setCurrent(''); setNext(''); } }); };
  return <form className="space-y-4" onSubmit={submit}><Field label="Current password"><PasswordInput value={current} onChange={e => setCurrent(e.target.value)} autoComplete="current-password" required /></Field><Field label="New password" hint="At least 8 characters." error={change.isError ? friendlyError(change.error) : null}><PasswordInput value={next} onChange={e => setNext(e.target.value)} autoComplete="new-password" minLength={8} required /></Field><Button variant="outline" loading={change.isPending} disabled={!current || next.length < 8}>Change password</Button></form>;
}
function Blocked() {
  const blocks = useBlocks(); const ids = (blocks.data ?? []).map(b => b.blocked_id); const cards = useProfiles(ids); const block = useBlockPerson();
  return <div><h3 className="text-sm font-medium">Blocked people</h3>{blocks.isLoading ? <LoadingState /> : ids.length === 0 ? <p className="mt-1 text-sm text-muted-foreground">You haven’t blocked anyone.</p> : <ul className="mt-2 divide-y divide-border">{ids.map(id => <li key={id} className="flex items-center justify-between gap-3 py-2 text-sm">@{cards.data?.[id]?.username ?? 'someone'}<Button variant="ghost" size="sm" disabled={block.isPending} onClick={() => block.mutate({ id, unblock: true }, { onSuccess: () => toast.success('Unblocked. You are not friends again until one of you asks.') })}>Unblock</Button></li>)}</ul>}</div>;
}
