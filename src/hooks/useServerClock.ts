import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
/** Presentation follows the server's clock; every write/read is also checked by the database. */
export function useServerClock() {
  const sync = useQuery({ queryKey: ['server-clock'], queryFn: async () => {
    const started = Date.now();
    const { data, error } = await supabase.rpc('server_time');
    if (error) throw error;
    return +new Date(data) - (started + Date.now()) / 2;
  }, staleTime: 60000, refetchInterval: 60000 });
  const [tick, setTick] = useState(Date.now);
  useEffect(() => { const id = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(id); }, []);
  return tick + (sync.data ?? 0);
}
