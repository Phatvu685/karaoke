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
  const isSwitchingSongRef = useRef(false);
  const isExitingFsRef = useRef(false);
  const playRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const ensureAutoplayPermissions = useCallback(() => {
    try {
      const iframes = document.querySelectorAll<HTMLIFrameElement>('iframe');
      iframes.forEach((iframe) => {
        if (iframe.src && iframe.src.includes('youtube.com')) {
          iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
        }
      });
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

  // Preload YouTube API ngay khi ứng dụng khởi chạy
  useEffect(() => {
    loadAPI();
  }, [loadAPI]);

  // Lắng nghe sự kiện thoát Fullscreen trên điện thoại (đảm bảo không bị tắt video)
  useEffect(() => {
    const handleFsChange = () => {
      const isFs = Boolean(
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement ||
        (document as unknown as { mozFullScreenElement?: Element }).mozFullScreenElement
      );

      if (!isFs) {
        // Vừa thoát toàn màn hình (fullscreen)
        isExitingFsRef.current = true;

        const resumePlayback = () => {
          if (usePlayerStore.getState().currentSong && playerRef.current) {
            usePlayerStore.getState().setIsPlaying(true);
            try {
              playerRef.current.playVideo?.();
            } catch { /* ignore */ }
          }
        };

        resumePlayback();
        setTimeout(resumePlayback, 120);
        setTimeout(resumePlayback, 350);
        setTimeout(resumePlayback, 700);
        setTimeout(() => {
          resumePlayback();
          isExitingFsRef.current = false;
        }, 1500);
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // Hàm ép phát nhạc chủ động (Auto-Play Enforcer)
  const forcePlayVideo = useCallback(() => {
    if (!playerRef.current || !readyRef.current) return;
    try {
      playerRef.current.playVideo?.();
    } catch { /* ignore */ }

    // Kiểm tra lại sau 150ms, 400ms và 800ms, nếu chưa chạy thì ép phát tiếp
    if (playRetryTimerRef.current) clearTimeout(playRetryTimerRef.current);
    const intervals = [150, 400, 800];
    intervals.forEach((delay) => {
      setTimeout(() => {
        try {
          if (playerRef.current && readyRef.current) {
            const S = window.YT?.PlayerState;
            const state = playerRef.current.getPlayerState?.();
            if (state !== S?.PLAYING && usePlayerStore.getState().isPlaying) {
              playerRef.current.playVideo?.();
            }
          }
        } catch { /* ignore */ }
      }, delay);
    });
  }, []);

  const initPlayer = useCallback(async (videoId: string) => {
    await loadAPI();
    
    // Nếu player đã tồn tại -> Load video mới và TỰ ĐỘNG PHÁT NGAY
    if (playerRef.current) {
      if (readyRef.current) {
        try {
          isSwitchingSongRef.current = true;
          usePlayerStore.getState().setIsPlaying(true);
          playerRef.current.loadVideoById({
            videoId,
            startSeconds: 0,
          });
          ensureAutoplayPermissions();
          forcePlayVideo();
        } catch { /* ignore */ }
      } else {
        pendingVideoIdRef.current = videoId;
      }
      return;
    }

    // Đợi phần tử mount tồn tại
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
        onReady: (event) => {
          readyRef.current = true;
          ensureAutoplayPermissions();
          playerRef.current?.setVolume?.(volume * 100);
          if (isMuted) playerRef.current?.mute?.();
          applyCaptions(usePlayerStore.getState().showCaptions);

          const targetId = pendingVideoIdRef.current || videoId;
          pendingVideoIdRef.current = null;

          try {
            playerRef.current?.loadVideoById({
              videoId: targetId,
              startSeconds: 0,
            });
          } catch { /* ignore */ }

          usePlayerStore.getState().setIsPlaying(true);
          try {
            event.target?.playVideo?.();
          } catch { /* ignore */ }
          forcePlayVideo();
        },
        onStateChange: (e: YT.OnStateChangeEvent) => {
          const S = window.YT.PlayerState;

          // Khi video đang phát
          if (e.data === S.PLAYING) {
            isSwitchingSongRef.current = false;
            usePlayerStore.getState().setIsPlaying(true);
            usePlayerStore.getState().setDuration(playerRef.current?.getDuration() ?? 0);
            applyCaptions(usePlayerStore.getState().showCaptions);
          }

          // Khi video cued (đã sẵn sàng phát) hoặc đang đệm (buffering)
          if (e.data === S.CUED || e.data === S.UNSTARTED) {
            if (usePlayerStore.getState().isPlaying) {
              playerRef.current?.playVideo?.();
            }
          }

          // Khi video bị tạm dừng
          if (e.data === S.PAUSED) {
            // Nếu đang trong quá trình chuyển bài hoặc vừa thoát Fullscreen, KHÔNG cập nhật thành paused mà ép phát tiếp!
            if (isSwitchingSongRef.current || isExitingFsRef.current) {
              playerRef.current?.playVideo?.();
            } else {
              usePlayerStore.getState().setIsPlaying(false);
            }
          }

          // Khi bài hát kết thúc -> Tự động chuyển ngay sang bài tiếp theo trong hàng chờ và tự động phát!
          if (e.data === S.ENDED) {
            const state = usePlayerStore.getState();
            if (state.isLooping) {
              playerRef.current?.seekTo(0, true);
              playerRef.current?.playVideo();
            } else {
              isSwitchingSongRef.current = true;
              state.playNext();
            }
          }
        },
        onError: () => {
          console.warn('[YouTube] Video error, auto skipping to next song...');
          isSwitchingSongRef.current = true;
          usePlayerStore.getState().playNext();
        },
      },
    });
    ensureAutoplayPermissions();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadAPI, containerId, forcePlayVideo, ensureAutoplayPermissions]);

  // Load bài khi currentSong thay đổi
  useEffect(() => {
    if (!currentSong) return;
    isSwitchingSongRef.current = true;
    usePlayerStore.getState().setIsPlaying(true);
    initPlayer(currentSong.videoId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSong?.videoId]);

  // Đồng bộ Play / Pause từ nút bấm của người dùng
  useEffect(() => {
    if (!playerRef.current || !readyRef.current) return;
    try {
      if (isPlaying) {
        playerRef.current.playVideo?.();
      } else {
        if (!isSwitchingSongRef.current) {
          playerRef.current.pauseVideo?.();
        }
      }
    } catch { /* ignore */ }
  }, [isPlaying]);

  // Đồng bộ Volume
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
      if (usePlayerStore.getState().isPlaying) {
        playerRef.current?.playVideo?.();
      }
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
      if (playRetryTimerRef.current) clearTimeout(playRetryTimerRef.current);
    };
  }, [seek]);

  // Đồng bộ captions
  useEffect(() => {
    if (!playerRef.current || !readyRef.current) return;
    applyCaptions(showCaptions);
  }, [showCaptions, applyCaptions]);

  return { player: playerRef, seek };
}
