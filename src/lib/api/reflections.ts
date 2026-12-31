import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
export type ReflectionInput = { outcome: 'completed'|'partial'|'not_completed'; body: string; changed: string; learned: string; next_time: string; shared: boolean };
export function useReflections(id: string, group = false) {
  return useQuery({ queryKey: ['reflections', id, group], queryFn: async () => {
    const { data, error } = await supabase.from('reflections').select('*').eq(group ? 'challenge_id' : 'goal_id', id).order('created_at');
    if (error) throw error; return data;
  }});
}
export function useSaveReflection(id: string, group = false) {
  const qc = useQueryClient(); const { user } = useAuth();
  return useMutation({ mutationFn: async (input: ReflectionInput) => {
    if (!user) throw new Error('Please sign in again.');
    const { error } = await supabase.from('reflections').upsert({ ...input, user_id: user.id,
      goal_id: group ? null : id, challenge_id: group ? id : null }, { onConflict: group ? 'user_id,challenge_id' : 'user_id,goal_id' });
    if (error) throw error;
  }, onSuccess: () => { qc.invalidateQueries({ queryKey: ['reflections'] }); qc.invalidateQueries({ queryKey: ['history'] }); }});
}
