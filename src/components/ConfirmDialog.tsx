import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { friendlyError } from '@/lib/connection-error';
/** Confirms one consequential action, saying what it changes. Ask for a reason when the action is recorded. */
export function ConfirmDialog({ trigger, title, description, confirmLabel, destructive = true, reasonLabel, onConfirm, children, blocked = false }: {
  trigger: (open: () => void) => ReactNode; title: string; description: string; confirmLabel: string; destructive?: boolean; reasonLabel?: string;
  onConfirm: (reason: string) => Promise<unknown>; children?: ReactNode; blocked?: boolean;
}) {
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null); const [reason, setReason] = useState('');
  async function confirm() { setBusy(true); setError(null); try { await onConfirm(reason.trim()); setOpen(false); setReason(''); } catch (e) { setError(friendlyError(e)); } finally { setBusy(false); } }
  return <>{trigger(() => { setError(null); setOpen(true); })}<Dialog open={open} onOpenChange={v => { if (!busy) setOpen(v); }}><DialogContent><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription>
    {reasonLabel && <Field label={reasonLabel}><Textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={500} rows={2} /></Field>}
    {children}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-2"><Button variant={destructive ? 'destructive' : 'default'} loading={busy} disabled={blocked || (!!reasonLabel && reason.trim().length < 3)} onClick={confirm}>{confirmLabel}</Button><Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button></div>
  </DialogContent></Dialog></>;
}
