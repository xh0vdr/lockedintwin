import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
/** A password box that can be read back before sending. */
export function PasswordInput(props: Omit<ComponentProps<typeof Input>, 'type'>) {
  const [shown, setShown] = useState(false);
  return <span className="relative block"><Input {...props} type={shown ? 'text' : 'password'} className="pr-12" autoCapitalize="off" autoCorrect="off" spellCheck={false} /><button type="button" className="tap absolute right-0 top-1/2 -translate-y-1/2 rounded-full text-muted-foreground hover:text-foreground" aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown} onClick={() => setShown(v => !v)}>{shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></span>;
}
