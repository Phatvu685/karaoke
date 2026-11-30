'use client';
import { useEffect } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuthStore } from '@/store';
import type { UserProfile } from '@/types';

export function Providers({ children }: { children: React.ReactNode }) {
  const { setUser, setLoading } = useAuthStore();

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();

      const syncUser = async (userId: string | null) => {
        if (!userId) { setUser(null); setLoading(false); return; }
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();
        setUser(profile as UserProfile | null);
        setLoading(false);
      };

      supabase.auth.getSession().then(({ data: { session } }) => {
        syncUser(session?.user?.id ?? null);
      }).catch(() => setLoading(false));

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        syncUser(session?.user?.id ?? null);
      });

      return () => subscription.unsubscribe();
    } catch {
      setLoading(false);
    }
  }, [setUser, setLoading]);

  return <>{children}</>;
}
