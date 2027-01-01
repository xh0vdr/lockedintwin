import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { confirmPassword, deleteMyAccount, exportMyData } from '@/lib/account.functions';
export function useChangePassword() {
  const confirm = useServerFn(confirmPassword);
  return useMutation({ meta: { showsOwnError: true }, mutationFn: async (v: { current: string; next: string }) => {
    try { await confirm({ data: { password: v.current } }); }
    catch (e) { throw e instanceof Error && /invalid login/i.test(e.message) ? new Error('Your current password isn’t right.') : e; }
    const { error } = await supabase.auth.updateUser({ password: v.next });
    if (error) throw error;
  }});
}
export function useDeleteAccount() {
  const remove = useServerFn(deleteMyAccount);
  return useMutation({ meta: { showsOwnError: true }, mutationFn: async (password: string) => {
    try { await remove({ data: { password } }); }
    catch (e) { throw e instanceof Error && /invalid login/i.test(e.message) ? new Error('That password isn’t right.') : e; }
    await supabase.auth.signOut({ scope: 'local' });
  }});
}
export function useExportData() {
  const load = useServerFn(exportMyData);
  return useMutation({ meta: { showsOwnError: true }, mutationFn: async () => {
    const url = URL.createObjectURL(new Blob([await load()], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `lockedin-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  }});
}
