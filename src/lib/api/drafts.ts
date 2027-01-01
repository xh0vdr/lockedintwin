import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { useAuth } from '@/hooks/useAuth';
export function useDraft(kind: string) {
  const { user } = useAuth();
  return useQuery({ queryKey: ['draft', user?.id, kind], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.from('drafts').select('body').eq('user_id', user!.id).eq('kind', kind).maybeSingle();
    if (error) throw error; return (data?.body ?? null) as Record<string, unknown> | null;
  }});
}
export function useSaveDraft(kind: string) {
  const { user } = useAuth(); const qc = useQueryClient();
  return useMutation({ mutationFn: async (body: { [key: string]: Json | undefined } | null) => {
    if (!user) throw new Error('Please sign in again.');
    const result = body === null ? await supabase.from('drafts').delete().eq('user_id', user.id).eq('kind', kind) :
      await supabase.from('drafts').upsert({ user_id: user.id, kind, body, updated_at: new Date().toISOString() });
    if (result.error) throw result.error;
  }, onSuccess: () => qc.invalidateQueries({ queryKey: ['draft'] }) });
}
export function useVaultSummary() {
  const { user } = useAuth();
  return useQuery({ queryKey: ['vault-summary', user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.rpc('my_vault_summary'); if (error) throw error;
    return data as { active: number; scheduled: number; revealed: number; seals: number; reflections: number; activity: string[] };
  }});
}
