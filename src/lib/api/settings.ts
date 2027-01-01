import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
export function useSettings() {
  const { user } = useAuth();
  return useQuery({ queryKey: ['settings', user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.from('user_settings').select('*').eq('user_id', user!.id).maybeSingle();
    if (error) throw error; return data ?? { user_id: user!.id, timezone: 'UTC', default_audience: 'me', muted_alerts: [] as string[], updated_at: '' };
  }});
}
export function useSaveSettings() {
  const qc = useQueryClient(); const { user } = useAuth();
  return useMutation({ mutationFn: async (input: { timezone: string; default_audience: string; muted_alerts: string[] }) => {
    if (!user) throw new Error('Please sign in again.');
    const { error } = await supabase.from('user_settings').upsert({ ...input, user_id: user.id }); if (error) throw error;
  }, onSuccess: () => { qc.invalidateQueries({ queryKey: ['settings'] }); }});
}
/** Days and streaks follow the person's own timezone, so note the device's the first time they come in. */
export function useFirstVisitTimezone() {
  const { user } = useAuth(); const qc = useQueryClient(); const settings = useSettings(); const missing = settings.data?.updated_at === '';
  useEffect(() => {
    if (!user || !missing) return;
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    supabase.from('user_settings').upsert({ user_id: user.id, timezone }, { onConflict: 'user_id', ignoreDuplicates: true })
      .then(({ error }) => { if (!error) qc.invalidateQueries({ queryKey: ['settings'] }); });
  }, [user, missing, qc]);
}
export function useHistory(page = 0, q = '') {
  const { user } = useAuth();
  return useQuery({ queryKey: ['history', user?.id, page, q], enabled: !!user, queryFn: async () => {
    let req = supabase.from('goals').select('*', { count: 'exact' }).eq('user_id', user!.id).order('deadline', { ascending: false }).order('id', { ascending: false });
    if (q.trim()) req = req.ilike('title', `%${q.replace(/[%_\\]/g, '')}%`);
    const { data, count, error } = await req.range(page * 20, page * 20 + 19); if (error) throw error;
    return { rows: data, count: count ?? 0 };
  }});
}
export function useMyReflections() {
  const { user } = useAuth();
  return useQuery({ queryKey: ['reflections', 'mine', user?.id], enabled: !!user, queryFn: async () => {
    const { data, error } = await supabase.from('reflections').select('id,goal_id,challenge_id,outcome,body,created_at,goals(title),team_challenges(title)').eq('user_id', user!.id).order('created_at', { ascending: false }).limit(100);
    if (error) throw error; return data.map(({ goals, team_challenges, ...r }) => ({ ...r, title: goals?.title ?? team_challenges?.title ?? 'A commitment' }));
  }});
}
export function useProfileCard(username: string) {
  return useQuery({ queryKey: ['profile-by-username', username], queryFn: async () => {
    const { data, error } = await supabase.rpc('get_profile_card_by_username', { _username: username }).maybeSingle();
    if (error) throw error; return data;
  }});
}
