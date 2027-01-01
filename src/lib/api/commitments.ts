import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { GoalRow } from './goals';
export function useCommitment(id: string | undefined) {
  return useQuery({ queryKey: ['commitment', id], enabled: !!id, queryFn: async () => {
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data, error } = await supabase.from('goals').select('*').eq('id', id).maybeSingle();
    if (error) throw error; return data as GoalRow | null;
  }});
}
export function useViewers(id: string | undefined) {
  return useQuery({ queryKey: ['goal-viewers', id], enabled: !!id, queryFn: async () => {
    const { data, error } = await supabase.from('goal_viewers').select('*').eq('goal_id', id!);
    if (error) throw error; return data;
  }});
}
export function useShareGoal(id: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (v: { userId: string; access: 'reveal'|'progress'; partner: boolean; remove?: boolean }) => {
    const match = () => supabase.from('goal_viewers').select('user_id').eq('goal_id', id).eq('user_id', v.userId).maybeSingle();
    const { data: existing, error } = await match(); if (error) throw error;
    const result = v.remove ? await supabase.from('goal_viewers').delete().eq('goal_id', id).eq('user_id', v.userId) :
      existing ? await supabase.from('goal_viewers').update({ access: v.access, is_partner: v.partner }).eq('goal_id', id).eq('user_id', v.userId) :
      await supabase.from('goal_viewers').insert({ goal_id: id, user_id: v.userId, access: v.access, is_partner: v.partner });
    if (result.error) throw result.error;
  }, onSuccess: () => { qc.invalidateQueries({ queryKey: ['goal-viewers'] }); qc.invalidateQueries({ queryKey: ['goals'] }); qc.invalidateQueries({ queryKey: ['reveal'] }); }});
}
export function useAcceptedSeals(goalId?: string) {
  const { user } = useAuth();
  return useQuery({ queryKey: ['my-receipts', user?.id, goalId], enabled: !!user, queryFn: async () => {
    let q = supabase.rpc('visible_seals').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }).order('id', { ascending: false });
    if (goalId) q = q.eq('goal_id', goalId);
    const { data, error } = await q.limit(1000); if (error) throw error; return data;
  }});
}
export function useCommitmentReceipts(id: string) {
  return useQuery({ queryKey: ['commitment-receipts', id], queryFn: async () => {
    const { data, error } = await supabase.rpc('visible_seals').select('*').eq('goal_id', id).order('created_at', { ascending: true });
    if (error) throw error; return data;
  }});
}
