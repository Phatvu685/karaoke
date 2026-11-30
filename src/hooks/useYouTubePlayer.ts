'use client';
import { useCallback, useEffect, useRef } from 'react';
import { usePlayerStore } from '@/store';

declare global {
  interface Window {
    YT: typeof YT;
    onYouTubeIframeAPIReady: () => void;
  }
}

export function useYouTubePlayer(containerId: string) {
  const playerRef = useRef<YT.Player | null>(null);
  const readyRef = useRef(false);
  const pendingVideoIdRef = useRef<string | null>(null);
  const {
    setCurrentTime, setDuration, setIsPlaying,
    currentSong, isPlaying, playNext, isLooping,
    volume, isMuted,
  } = usePlayerStore();
  const showCaptions = usePlayerStore((s) => s.showCaptions);

  const applyCaptions = useCallback((enabled: boolean) => {
    if (!playerRef.current) return;
    try {
      const p = playerRef.current as unknown as {
        loadModule?: (name: string) => void;
        unloadModule?: (name: string) => void;
        setOption?: (module: string, option: string, value: unknown) => void;
        getOption?: (module: string, option: string) => unknown;
      };
      if (enabled) {
        p.loadModule?.('captions');
        const tracklist = p.getOption?.('captions', 'tracklist') as Array<{ languageCode?: string }> | null;
        if (tracklist && tracklist.length > 0) {
          p.setOption?.('captions', 'track', tracklist[0]);
        } else {
          p.setOption?.('captions', 'track', { languageCode: 'vi' });
        }
      } else {
        p.setOption?.('captions', 'track', {});
        p.unloadModule?.('captions');
      }
    } catch { /* ignore */ }
  }, []);

  const loadAPI = useCallback(() => {
    return new Promise<void>((resolve) => {
      if (window.YT?.Player) { resolve(); return; }
      const existing = document.getElementById('youtube-iframe-api');
      if (!existing) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      window.onYouTubeIframeAPIReady = resolve;
    });
  }, []);

  const initPlayer = useCallback(async (videoId: string) => {
    await loadAPI();
    
    // If player already created
    if (playerRef.current) {
      if (readyRef.current) {
        try {
          playerRef.current.loadVideoById(videoId);
          playerRef.current.playVideo?.();
        } catch { /* ignore */ }
      } else {
        pendingVideoIdRef.current = videoId;
      }
      return;
    }

    // Wait until mount element exists
    const mountEl = document.getElementById(containerId);
    if (!mountEl) {
      setTimeout(() => initPlayer(videoId), 100);
      return;
    }

    playerRef.current = new window.YT.Player(containerId, {
      width: '100%',
      height: '100%',
      videoId,
      playerVars: {
        autoplay: 1,
        controls: 0,
        disablekb: 1,
        fs: 0,
        iv_load_policy: 3,
        modestbranding: 1,
        rel: 0,
        playsinline: 1,
        enablejsapi: 1,
        cc_load_policy: 0,
        origin: typeof window !== 'undefined' ? window.location.origin : '',
      },
      events: {
        onReady: () => {
          readyRef.current = true;
          playerRef.current?.setVolume?.(volume * 100);
          if (isMuted) playerRef.current?.mute?.();
          applyCaptions(usePlayerStore.getState().showCaptions);
          if (pendingVideoIdRef.current) {
            try {
              playerRef.current?.loadVideoById(pendingVideoIdRef.current);
              pendingVideoIdRef.current = null;
            } catch { /* ignore */ }
          }
          playerRef.current?.playVideo?.();
        },
        onStateChange: (e: YT.OnStateChangeEvent) => {
          const S = window.YT.PlayerState;
          if (e.data === S.PLAYING) {
            usePlayerStore.getState().setIsPlaying(true);
            usePlayerStore.getState().setDuration(playerRef.current?.getDuration() ?? 0);
            applyCaptions(usePlayerStore.getState().showCaptions);
          }
          if (e.data === S.PAUSED) {
            usePlayerStore.getState().setIsPlaying(false);
          }
          // Khi bài hát kết thúc -> Tự động chuyển ngay sang bài tiếp theo trong hàng chờ!
          if (e.data === S.ENDED) {
            const state = usePlayerStore.getState();
            if (state.isLooping) {
              playerRef.current?.seekTo(0, true);
              playerRef.current?.playVideo();
            } else {
              state.playNext();
            }
          }
        },
        onError: () => {
          console.warn('[YouTube] Video error, auto skipping to next song...');
          usePlayerStore.getState().playNext();
        },
      },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadAPI, containerId]);

  // Load song when currentSong changes
  useEffect(() => {
    if (!currentSong) return;
    initPlayer(currentSong.videoId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSong?.videoId]);

  // Update isLooping and playNext refs dynamically
  useEffect(() => {
    // No action needed; the closure captures fresh values via store
  }, [isLooping, playNext]);

  // Sync play/pause
  useEffect(() => {
    if (!playerRef.current || !readyRef.current) return;
    try {
      if (isPlaying) playerRef.current.playVideo?.();
      else playerRef.current.pauseVideo?.();
    } catch { /* ignore */ }
  }, [isPlaying]);

  // Sync volume
  useEffect(() => {
    if (!playerRef.current) return;
    try {
      if (isMuted) playerRef.current.mute?.();
      else {
        playerRef.current.unMute?.();
        playerRef.current.setVolume?.(volume * 100);
      }
    } catch { /* ignore */ }
  }, [volume, isMuted]);

  // Progress polling
  useEffect(() => {
    const interval = setInterval(() => {
      if (!playerRef.current || !readyRef.current) return;
      try {
        const t = playerRef.current.getCurrentTime?.();
        if (t !== undefined) setCurrentTime(t);
      } catch { /* ignore */ }
    }, 500);
    return () => clearInterval(interval);
  }, [setCurrentTime]);

  const seek = useCallback((time: number) => {
    try {
      playerRef.current?.seekTo?.(time, true);
      usePlayerStore.getState().setCurrentTime(time);
    } catch { /* ignore */ }
  }, []);

  // Đăng ký hàm tua vào Store & biến toàn cục window
  useEffect(() => {
    usePlayerStore.getState().registerSeekHandler(seek);
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__karaokePlayer = {
        seek,
        player: playerRef,
      };
    }
    return () => {
      usePlayerStore.getState().registerSeekHandler(null);
    };
  }, [seek]);

  // Sync captions whenever showCaptions changes
  useEffect(() => {
    if (!playerRef.current || !readyRef.current) return;
    applyCaptions(showCaptions);
  }, [showCaptions, applyCaptions]);

  return { player: playerRef, seek };
}
