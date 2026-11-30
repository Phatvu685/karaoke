'use client';
import { useCallback, useEffect, useState } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { FavoriteSong } from '@/types';
import { useAuthStore } from '@/store';

const LOCAL_STORAGE_KEY = 'karaoke_local_favorites';

export function useFavorites() {
  const { user } = useAuthStore();
  const [favorites, setFavorites] = useState<FavoriteSong[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadFavorites = useCallback(async () => {
    if (!isSupabaseConfigured() || !user) {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (stored) {
          try {
            setFavorites(JSON.parse(stored));
          } catch {
            setFavorites([]);
          }
        }
      }
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from('favorites')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (data) setFavorites(data as FavoriteSong[]);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => { loadFavorites(); }, [loadFavorites]);

  const addFavorite = useCallback(async (song: Omit<FavoriteSong, 'userId' | 'createdAt'>) => {
    const newFav: FavoriteSong = {
      ...song,
      userId: user?.id || 'local-user',
      createdAt: new Date(),
    };

    if (!isSupabaseConfigured() || !user) {
      setFavorites((prev) => {
        const next = [newFav, ...prev.filter((f) => f.videoId !== song.videoId)];
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      return;
    }

    try {
      const supabase = createClient();
      await supabase.from('favorites').upsert({
        user_id: user.id,
        video_id: song.videoId,
        title: song.title,
        artist: song.artist,
        thumbnail: song.thumbnail,
      });
      await loadFavorites();
    } catch {
      // ignore
    }
  }, [user, loadFavorites]);

  const removeFavorite = useCallback(async (videoId: string) => {
    if (!isSupabaseConfigured() || !user) {
      setFavorites((prev) => {
        const next = prev.filter((f) => f.videoId !== videoId);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      return;
    }

    try {
      const supabase = createClient();
      await supabase.from('favorites').delete().eq('user_id', user.id).eq('video_id', videoId);
      setFavorites((prev) => prev.filter((f) => f.videoId !== videoId));
    } catch {
      // ignore
    }
  }, [user]);

  const isFavorite = useCallback(
    (videoId: string) => favorites.some((f) => f.videoId === videoId),
    [favorites]
  );

  return { favorites, isLoading, addFavorite, removeFavorite, isFavorite, reload: loadFavorites };
}
