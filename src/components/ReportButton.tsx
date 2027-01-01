import { useState } from 'react';
import { Flag } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useReport, type ReportInput } from '@/lib/api/social';
import { friendlyError } from '@/lib/connection-error';
import { toast } from 'sonner';
export function ReportButton({ type, id, userId, compact = false }: { type: ReportInput['target_type']; id: string; userId?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false); const [reason, setReason] = useState('other'); const [details, setDetails] = useState('');
  const report = useReport();
  return <>{compact ? <Button variant="ghost" size="icon" aria-label={`Report this ${type}`} onClick={() => setOpen(true)}><Flag /></Button> : <Button variant="ghost" size="sm" onClick={() => setOpen(true)}><Flag />Report</Button>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogTitle>Report this {type === 'user' ? 'person' : type}</DialogTitle>
      <DialogDescription>Only you and admins can see your report. It does not open sealed evidence.</DialogDescription>
      <Field label="Reason"><Select value={reason} onValueChange={setReason}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
        {['harassment','harmful','inappropriate','impersonation','spam','other'].map(v => <SelectItem key={v} value={v}>{v.replaceAll('_', ' ')}</SelectItem>)}
      </SelectContent></Select></Field>
      <Field label="What happened? (optional)"><Textarea value={details} onChange={e => setDetails(e.target.value)} maxLength={1000} /></Field>
      {report.isError && <p role="alert" className="text-sm text-destructive">{friendlyError(report.error)}</p>}
      <Button loading={report.isPending} onClick={async () => { try { await report.mutateAsync({ target_type: type, target_id: id, target_user_id: userId, reason, details }); toast.success('Report sent for review.'); setOpen(false); } catch {} }}>Send report</Button>
    </DialogContent></Dialog></>;
}
