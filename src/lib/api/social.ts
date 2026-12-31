import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
export function useBlocks() {
  const { user } = useAuth();
  return useQuery({ queryKey: ['blocks', user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.from('blocks').select('*').eq('blocker_id', user!.id);
    if (error) throw error; return data;
  }});
}
export function useBlockPerson() {
  const { user } = useAuth(); const qc = useQueryClient();
  return useMutation({ mutationFn: async (input: { id: string; unblock?: boolean }) => {
    if (!user) throw new Error('Please sign in again.');
    const result = input.unblock ? await supabase.from('blocks').delete().eq('blocker_id', user.id).eq('blocked_id', input.id) :
      await supabase.from('blocks').insert({ blocker_id: user.id, blocked_id: input.id });
    if (result.error) throw result.error;
  }, onSuccess: () => { qc.invalidateQueries(); }});
}
export type ReportInput = { target_type: 'user'|'goal'|'daily'|'comment'|'challenge'; target_id: string; target_user_id?: string; reason: string; details: string };
export function useReport() {
  const { user } = useAuth();
  return useMutation({ mutationFn: async (input: ReportInput) => {
    if (!user) throw new Error('Please sign in again.');
    const { error } = await supabase.from('reports').insert({ ...input, reporter_id: user.id });
    if (error) { if (error.code === '23505') throw new Error('You already reported this. An admin will review it.'); throw error; }
  }});
}
export function useLeaveChallenge(id: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (userId?: string) => {
    const { error } = await supabase.rpc('leave_challenge', { _challenge_id: id, ... (userId ? { _user_id: userId } : {}) });
    if (error) throw error;
  }, onSuccess: () => { qc.invalidateQueries({ queryKey: ['team-detail'] }); qc.invalidateQueries({ queryKey: ['team-challenges'] }); qc.invalidateQueries({ queryKey: ['challenge-reveal'] }); }});
}
