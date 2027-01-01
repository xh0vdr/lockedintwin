import { HandHeart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePostReactions, useToggleReaction } from '@/lib/api/posts';
/** One quiet response to someone's latest receipt. It tells them, and shows nobody a score. */
export function Encourage({ postId, name }: { postId: string; name: string }) {
  const reactions = usePostReactions([postId]); const toggle = useToggleReaction(); const on = reactions.data?.mine[postId]?.has('lock') ?? false;
  return <Button variant={on ? 'secondary' : 'outline'} size="sm" aria-pressed={on} disabled={reactions.isLoading || toggle.isPending} aria-label={on ? `You encouraged ${name}` : `Encourage ${name}`} onClick={() => toggle.mutate({ postId, reaction: 'lock', on: !on })}><HandHeart className={on ? 'text-primary' : undefined} />{on ? 'Encouraged' : 'Encourage'}</Button>;
}
