'use client';
import { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Pause, SkipBack, SkipForward,
  Volume2, VolumeX, Repeat, Shuffle, Heart, Music, Disc3, Sparkles,
  Maximize2, RotateCcw, RotateCw, Subtitles, CircleDot,
  ChevronDown, ChevronUp, Pin, PinOff, Mic, MicOff,
} from 'lucide-react';
import { usePlayerStore, useUIStore } from '@/store';
import { useFavorites } from '@/hooks/useFavorites';
import { useMicrophone } from '@/hooks/useMicrophone';
import { useRecording } from '@/hooks/useRecording';
import { formatDuration, cn } from '@/lib/utils';

export function PlayerControls() {
  const {
    currentSong, isPlaying, currentTime, duration,
    volume, isMuted, isLooping, isShuffle,
    showCaptions, toggleCaptions,
    setIsPlaying, setVolume, toggleMute, toggleLoop, toggleShuffle,
    playNext, playPrev, seekTo,
  } = usePlayerStore();
  const { isFavorite, addFavorite, removeFavorite } = useFavorites();
  const { micStatus, toggleMic } = useMicrophone();
  const {
    isRecording,
    recordingTime,
    toggleRecording,
    recordings,
    setPreviewOpen,
  } = useRecording();

  const [isDragging, setIsDragging] = useState(false);
  const [seekValue, setSeekValue] = useState(0);
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);
  const [hoverTime, setHoverTime] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPinned, setIsPinned] = useState(false);
  const [isHoveringBar, setIsHoveringBar] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tự động ẩn thanh điều khiển khi không tương tác với màn hình (sau 3.5 giây)
  const resetHideTimer = useCallback(() => {
    setIsVisible(true);
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    if (!isPinned) {
      hideTimeoutRef.current = setTimeout(() => {
        if (!isHoveringBar) {
          setIsVisible(false);
        }
      }, 3500);
    }
  }, [isPinned, isHoveringBar]);

  useEffect(() => {
    const handleActivity = () => {
      resetHideTimer();
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('touchstart', handleActivity);
    window.addEventListener('keydown', handleActivity);

    resetHideTimer();

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };
  }, [resetHideTimer]);

  const progress = duration > 0 ? (isDragging ? seekValue : currentTime) / duration : 0;
  const favorite = currentSong ? isFavorite(currentSong.videoId) : false;

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || duration === 0) return;
    const rect = progressRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const time = ratio * duration;
    seekTo(time);
  }, [duration, seekTo]);

  const handleSeekDrag = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || duration === 0) return;
    const rect = progressRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setSeekValue(ratio * duration);
  }, [duration]);

  const handleProgressMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    handleSeekDrag(e);
  };

  const handleProgressMouseUp = useCallback(() => {
    if (isDragging) {
      if (progressRef.current && duration > 0) {
        seekTo(seekValue);
      }
      setIsDragging(false);
    }
  }, [isDragging, duration, seekValue, seekTo]);

  const handleProgressMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || duration === 0) return;
    const rect = progressRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPosition(ratio * 100);
    setHoverTime(ratio * duration);
    if (isDragging) {
      handleSeekDrag(e);
    }
  };

  const handleProgressTouch = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (!progressRef.current || duration === 0 || e.touches.length === 0) return;
    const rect = progressRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.touches[0].clientX - rect.left) / rect.width));
    setSeekValue(ratio * duration);
  }, [duration]);

  const handleProgressTouchEnd = useCallback(() => {
    if (isDragging) {
      if (progressRef.current && duration > 0) {
        seekTo(seekValue);
      }
      setIsDragging(false);
    }
  }, [isDragging, duration, seekValue, seekTo]);

  // Phím tắt bàn phím
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo(Math.max(0, currentTime - 5));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekTo(Math.min(duration, currentTime + 5));
      } else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        setIsPlaying(!isPlaying);
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        toggleCaptions();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentTime, duration, isPlaying, seekTo, setIsPlaying, toggleCaptions]);

  const handleFavorite = async () => {
    if (!currentSong) return;
    if (favorite) await removeFavorite(currentSong.videoId);
    else await addFavorite({
      videoId: currentSong.videoId,
      title: currentSong.title,
      artist: currentSong.artist,
      thumbnail: currentSong.thumbnail,
    });
  };

  return (
    <>
      {/* ─── NÚT BUNG MỞ THANH ĐIỀU KHIỂN KHI BỊ ẨN (VIP CAPSULE) ─── */}
      <AnimatePresence>
        {!isVisible && (
          <motion.button
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            onClick={() => {
              setIsVisible(true);
              resetHideTimer();
            }}
            className="fixed bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-full backdrop-blur-2xl bg-[#0e0c1f]/95 border border-cyan-400/50 text-cyan-300 font-extrabold text-xs flex items-center gap-2 sm:gap-2.5 shadow-[0_0_25px_rgba(0,200,255,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)] cursor-pointer hover:scale-105 active:scale-95 transition-all z-40 group pointer-events-auto"
            title="Bấm hoặc di chuột để mở thanh điều khiển"
          >
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <ChevronUp size={16} className="text-cyan-400 group-hover:-translate-y-0.5 transition-transform" />
            <span className="tracking-wide">Mở Bảng Điều Khiển</span>
            {currentSong && (
              <span className="hidden sm:inline text-purple-200/80 font-normal truncate max-w-[220px]">
                • {currentSong.title}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {/* ─── THANH ĐIỀU KHIỂN CHÍNH (LUXURY HI-END AUDIO CONSOLE) ─── */}
      <motion.div
        initial={{ y: 0 }}
        animate={{
          y: isVisible ? 0 : 130,
        }}
        transition={{ type: 'spring', damping: 26, stiffness: 280 }}
        onMouseEnter={() => {
          setIsHoveringBar(true);
          setIsVisible(true);
          if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        }}
        onMouseLeave={() => {
          setIsHoveringBar(false);
          resetHideTimer();
        }}
        className="relative group/player pointer-events-auto"
      >
        {/* Lớp Hào Quang Neon Ambient Phía Sau (Ambient Glow) */}
        <div className="absolute -inset-1 rounded-[28px] bg-gradient-to-r from-purple-600/30 via-cyan-500/15 to-pink-600/30 blur-xl opacity-60 group-hover/player:opacity-90 transition-opacity duration-500 pointer-events-none" />

        {/* Khung Vỏ Thủy Tinh Kim Loại Titanium Obsidian (Chassis) */}
        <div className="relative rounded-2xl sm:rounded-[26px] backdrop-blur-3xl bg-gradient-to-b from-[#14112e]/96 via-[#0c091f]/97 to-[#060412]/99 border border-white/12 shadow-[0_20px_50px_rgba(0,0,0,0.95),inset_0_1px_1px_rgba(255,255,255,0.18)] px-2 sm:px-5 lg:px-6 pt-2 sm:pt-3 [@media(max-height:500px)]:pt-1.5 pb-2 sm:pb-3.5 [@media(max-height:500px)]:pb-1.5 select-none overflow-hidden">
          {/* Đường phản quang vát kim cương mép trên */}
          <div className="absolute top-0 inset-x-8 sm:inset-x-12 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent pointer-events-none" />

          {/* ─── 1. THANH TIẾN TRÌNH NHẠC (NEON SPECTRUM TIMELINE) ─── */}
          <div
            ref={progressRef}
            className="relative py-1.5 sm:py-2 [@media(max-height:500px)]:py-1 -my-1 cursor-pointer mb-1.5 sm:mb-2.5 [@media(max-height:500px)]:mb-1 group touch-none"
            onMouseDown={handleProgressMouseDown}
            onMouseMove={handleProgressMouseMove}
            onMouseUp={handleProgressMouseUp}
            onMouseLeave={() => {
              setIsDragging(false);
              setHoverPosition(null);
            }}
            onTouchStart={(e) => {
              setIsDragging(true);
              handleProgressTouch(e);
            }}
            onTouchMove={handleProgressTouch}
            onTouchEnd={handleProgressTouchEnd}
            onClick={handleSeek}
          >
            {/* Rãnh âm kim loại chìm */}
            <div className="relative h-2 group-hover:h-2.5 rounded-full transition-all duration-200 overflow-hidden bg-black/80 border border-white/10 shadow-[inset_0_1px_3px_rgba(0,0,0,0.9)]">
              {/* Vệt sáng neon quang phổ (Neon Gradient Fill) */}
              <div
                className="absolute left-0 top-0 h-full rounded-full transition-all duration-75 relative"
                style={{
                  width: `${progress * 100}%`,
                  background: 'linear-gradient(90deg, #7138FF 0%, #A855F7 45%, #00C8FF 100%)',
                  boxShadow: '0 0 16px rgba(0,200,255,0.85), inset 0 1px 0 rgba(255,255,255,0.4)',
                }}
              />
            </div>

            {/* Vạch xem trước vị trí rê chuột */}
            {hoverPosition !== null && (
              <div
                className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3.5 bg-cyan-300 shadow-[0_0_8px_#00c8ff] pointer-events-none"
                style={{ left: `${hoverPosition}%` }}
              />
            )}

            {/* Tooltip thời gian khi rê chuột (VIP Glass Tooltip) */}
            {hoverPosition !== null && duration > 0 && (
              <div
                className="absolute -top-8 -translate-x-1/2 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold text-cyan-200 bg-[#0d0a21]/95 border border-cyan-400/50 shadow-[0_0_15px_rgba(0,0,0,0.9)] pointer-events-none z-30 flex items-center gap-1.5 backdrop-blur-md"
                style={{ left: `${hoverPosition}%` }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                <span>{formatDuration(hoverTime)}</span>
              </div>
            )}

            {/* Viên ngọc phát quang chỉ vị trí (Glowing Diamond Thumb) */}
            <div
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border-2 border-cyan-400 shadow-[0_0_14px_#00c8ff,0_0_4px_#fff] scale-0 group-hover:scale-100 transition-transform duration-150 pointer-events-none flex items-center justify-center"
              style={{ left: `calc(${progress * 100}% - 8px)` }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
            </div>
          </div>

          {/* ─── 2. HÀNG ĐIỀU KHIỂN TRUNG TÂM (3 KHỐI MODULE CÂN ĐỐI) ─── */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-4">
            {/* ── KHỐI TRÁI: THÔNG TIN BÀI HÁT / PHÒNG VIP ── */}
            <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 max-w-[110px] xs:max-w-[150px] sm:max-w-[240px] lg:max-w-[340px] flex-shrink">
              {currentSong ? (
                <>
                  <div className="relative group/thumb flex-shrink-0">
                    <div
                      className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-cover bg-center ring-1 ring-purple-400/40 shadow-[0_0_15px_rgba(113,56,255,0.4)]"
                      style={{ backgroundImage: `url(${currentSong.thumbnail})` }}
                    />
                    {/* Hiệu ứng sóng âm mini khi đang phát */}
                    {isPlaying && (
                      <div className="absolute inset-0 bg-black/40 rounded-xl sm:rounded-2xl flex items-center justify-center gap-0.5 backdrop-blur-[1px]">
                        <span className="w-0.5 sm:w-1 h-2 sm:h-3 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-0.5 sm:w-1 h-3 sm:h-4.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-0.5 sm:w-1 h-1.5 sm:h-2.5 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="hidden sm:flex items-center gap-1.5">
                      <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        Đang Hát
                      </span>
                    </div>
                    <p className="text-white text-xs sm:text-sm font-extrabold truncate leading-tight mt-0.5 drop-shadow-sm">
                      {currentSong.title}
                    </p>
                    <p className="text-purple-300/80 text-[10px] sm:text-xs truncate mt-0.5 font-medium">
                      {currentSong.artist}
                    </p>
                  </div>

                  {/* Nút Yêu thích VIP */}
                  <button
                    onClick={handleFavorite}
                    className="hidden sm:flex w-9 h-9 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-gray-400 hover:text-pink-400 transition-colors cursor-pointer flex-shrink-0 items-center justify-center border border-white/5 hover:border-pink-500/30"
                    title="Yêu thích bài hát"
                  >
                    <Heart
                      size={16}
                      className={favorite ? 'text-pink-500 fill-pink-500 drop-shadow-[0_0_8px_#ff2d78]' : 'text-gray-400'}
                    />
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="relative w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-purple-950/70 via-black to-[#100c24] border border-purple-500/30 flex-shrink-0 flex items-center justify-center text-purple-400 shadow-inner group-hover/player:border-purple-400/50 transition-colors">
                    <Disc3 size={18} className="text-purple-400/80 animate-[spin_8s_linear_infinite]" />
                    <div className="absolute w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#00f0ff]" />
                  </div>
                  <div className="min-w-0">
                    <div className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 mb-0.5">
                      <Sparkles size={10} className="text-amber-400" />
                      <span>PHÒNG HÁT VIP</span>
                    </div>
                    <div className="text-[11px] sm:text-xs text-purple-200/90 font-bold truncate">Sẵn Sàng Hát</div>
                  </div>
                </div>
              )}
            </div>

            {/* ── KHỐI GIỮA: NÚT ĐIỀU KHIỂN PHÁT NHẠC (MASTER AUDIO POD) ── */}
            <div className="flex items-center gap-1 sm:gap-2 lg:gap-3 justify-center flex-1">
              {/* Trộn bài */}
              <button
                onClick={toggleShuffle}
                title="Trộn bài ngẫu nhiên"
                className={cn(
                  'hidden sm:flex w-9 h-9 rounded-xl transition-all cursor-pointer items-center justify-center border',
                  isShuffle
                    ? 'text-purple-300 bg-purple-600/30 border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                    : 'text-gray-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border-white/5'
                )}
              >
                <Shuffle size={16} />
              </button>

              {/* Bài trước */}
              <button
                onClick={playPrev}
                title="Bài trước đó"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl text-gray-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 transition-all cursor-pointer flex items-center justify-center active:scale-95 flex-shrink-0"
              >
                <SkipBack size={16} />
              </button>

              {/* Tua lùi 10s */}
              <button
                onClick={() => seekTo(Math.max(0, currentTime - 10))}
                title="Tua lại 10 giây (Phím Mũi tên Trái: -5s)"
                className="hidden md:flex w-9 h-9 rounded-xl text-purple-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 transition-all items-center justify-center cursor-pointer active:scale-95"
              >
                <RotateCcw size={16} />
              </button>

              {/* ─── 3D VIP MASTER PLAY ORB ─── */}
              <motion.button
                onClick={() => setIsPlaying(!isPlaying)}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.93 }}
                className="relative group/play cursor-pointer flex-shrink-0 mx-0.5 sm:mx-1"
                title={isPlaying ? 'Tạm dừng (Phím Cách)' : 'Phát tiếp (Phím Cách)'}
              >
                {/* Lớp hào quang thở nhẹ */}
                <div className="absolute -inset-1 sm:-inset-1.5 rounded-full bg-gradient-to-r from-purple-600 via-pink-500 to-cyan-400 opacity-60 blur-md group-hover/play:opacity-95 transition-opacity" />

                {/* Vòng bezel kim loại đa sắc */}
                <div className="relative w-11 h-11 sm:w-13 sm:h-13 rounded-full p-[2px] bg-gradient-to-tr from-purple-500 via-pink-500 to-cyan-400 shadow-[0_0_25px_rgba(113,56,255,0.7)] flex items-center justify-center">
                  {/* Lõi nút bấm thủy tinh tối màu */}
                  <div className="w-full h-full rounded-full bg-gradient-to-b from-[#2e1957] via-[#160d2e] to-[#0c061a] flex items-center justify-center border border-white/20">
                    {isPlaying ? (
                      <Pause size={17} className="text-white fill-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                    ) : (
                      <Play size={17} className="text-white fill-white ml-0.5 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                    )}
                  </div>
                </div>
              </motion.button>

              {/* Tua tới 10s */}
              <button
                onClick={() => seekTo(Math.min(duration, currentTime + 10))}
                title="Tua tới 10 giây (Phím Mũi tên Phải: +5s)"
                className="hidden md:flex w-9 h-9 rounded-xl text-purple-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 transition-all items-center justify-center cursor-pointer active:scale-95"
              >
                <RotateCw size={16} />
              </button>

              {/* Cắt bài / Chuyển bài kế tiếp */}
              <button
                onClick={playNext}
                title="Cắt bài (Chuyển sang bài đã chọn kế tiếp)"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl text-gray-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 transition-all cursor-pointer flex items-center justify-center active:scale-95 flex-shrink-0"
              >
                <SkipForward size={16} />
              </button>

              {/* Lặp lại */}
              <button
                onClick={toggleLoop}
                title="Lặp lại bài hát"
                className={cn(
                  'hidden sm:flex w-9 h-9 rounded-xl transition-all cursor-pointer items-center justify-center border',
                  isLooping
                    ? 'text-purple-300 bg-purple-600/30 border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                    : 'text-gray-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border-white/5'
                )}
              >
                <Repeat size={16} />
              </button>
            </div>

            {/* ── KHỐI PHẢI: TIỆN ÍCH ÂM THANH & CÔNG CỤ HÁT (MODULAR DOCK) ── */}
            <div className="flex items-center gap-1 sm:gap-2 lg:gap-2.5 justify-end flex-shrink-0">
              {/* Hiển thị thời gian chuẩn LCD Hi-Fi */}
              <div className="hidden 2xl:flex items-center gap-1.5 h-9 px-3 rounded-xl bg-black/40 border border-white/8 font-mono text-xs tabular-nums shadow-inner">
                <span className="text-white font-bold">{formatDuration(currentTime)}</span>
                <span className="text-purple-500/50">/</span>
                <span className="text-purple-300/70">{formatDuration(duration)}</span>
              </div>

              {/* Capsule Âm Lượng */}
              <div className="hidden md:flex items-center gap-2 h-9 px-3 rounded-xl bg-black/40 border border-white/10 hover:border-purple-500/40 transition-colors shadow-inner">
                <button
                  onClick={toggleMute}
                  className="text-purple-300 hover:text-white transition-colors cursor-pointer"
                  title={isMuted ? 'Bật âm lượng' : 'Tắt tiếng'}
                >
                  {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <div className="w-18 lg:w-20 flex items-center">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-white/10 rounded-full"
                  />
                </div>
              </div>

              {/* Nút Bật/Tắt Mic Độc Lập */}
              <button
                onClick={toggleMic}
                title={micStatus.isActive ? 'Tắt Micro phát ra loa' : 'Bật Micro hát live'}
                className={cn(
                  'h-8 sm:h-9 px-2 sm:px-3 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center gap-1 sm:gap-1.5 shadow-sm flex-shrink-0 border',
                  micStatus.isActive
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-400 shadow-[0_0_16px_rgba(113,56,255,0.7)]'
                    : 'border-purple-500/30 bg-purple-950/40 hover:bg-purple-900/50 text-purple-200 hover:border-purple-400/60'
                )}
              >
                {micStatus.isActive ? <Mic size={14} /> : <MicOff size={14} />}
                <span className="hidden sm:inline">{micStatus.isActive ? 'Mic Bật' : 'Mic Tắt'}</span>
              </button>

              {/* Nút Ghi Âm Studio VIP (Ruby Glow REC) */}
              <button
                onClick={toggleRecording}
                title={
                  isRecording
                    ? 'Đang ghi âm! Bấm để dừng và xuất file WAV'
                    : 'Bắt đầu ghi âm giọng hát karaoke chất lượng phòng thu'
                }
                className={cn(
                  'h-8 sm:h-9 px-2 sm:px-3.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2 shadow-sm flex-shrink-0 border',
                  isRecording
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse'
                    : 'border-red-500/30 bg-red-950/30 hover:bg-red-900/40 text-red-200 hover:border-red-500/60 shadow-[0_0_12px_rgba(239,68,68,0.15)]'
                )}
              >
                {isRecording ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    <span className="font-mono text-[10px] sm:text-[11px] tracking-wide">REC {formatDuration(recordingTime)}</span>
                  </>
                ) : (
                  <>
                    <CircleDot size={14} className="text-red-400 drop-shadow-[0_0_6px_#ef4444]" />
                    <span className="hidden xs:inline font-bold tracking-wide">Ghi Âm</span>
                  </>
                )}
              </button>

              {/* Nút Danh sách các bản ghi âm đã tạo */}
              {!isRecording && recordings.length > 0 && (
                <button
                  onClick={() => setPreviewOpen(true)}
                  title={`Xem ${recordings.length} bản thu âm trong phiên`}
                  className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg sm:rounded-xl border border-pink-500/30 bg-pink-950/40 text-pink-300 hover:text-white hover:bg-pink-900/50 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-[0_0_12px_rgba(236,72,153,0.2)]"
                >
                  <span>🎙️</span>
                  <span>{recordings.length}</span>
                </button>
              )}

              {/* Bật/Tắt Phụ Đề (CC) */}
              <button
                onClick={toggleCaptions}
                title={showCaptions ? 'Tắt phụ đề (Phím C)' : 'Bật phụ đề (Phím C)'}
                className={cn(
                  'hidden xs:flex h-8 sm:h-9 px-2 sm:px-3 rounded-lg sm:rounded-xl transition-all cursor-pointer items-center gap-1 sm:gap-1.5 text-xs font-bold border shadow-sm',
                  showCaptions
                    ? 'text-cyan-200 bg-cyan-950/60 border-cyan-400/60 shadow-[0_0_15px_rgba(0,200,255,0.4)]'
                    : 'text-purple-300/70 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border-white/10 hover:border-purple-400/30'
                )}
              >
                <Subtitles size={14} className={showCaptions ? 'text-cyan-400' : 'text-purple-400'} />
                <span>CC</span>
              </button>

              {/* Huy hiệu 4K VIP */}
              <div className="hidden sm:flex h-9 px-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 font-extrabold text-[10px] tracking-wider shadow-inner items-center justify-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#f59e0b]" />
                <span>4K</span>
              </div>

              {/* ── MODULE CÔNG CỤ ĐIỀU KHIỂN HỆ THỐNG (FROSTED GLASS DOCK) ── */}
              <div className="flex items-center gap-0.5 sm:gap-1 p-0.5 rounded-lg sm:rounded-xl bg-black/40 border border-white/10">
                {/* Thu gọn thanh điều khiển */}
                <button
                  onClick={() => setIsVisible(false)}
                  className="hidden sm:flex h-8 px-2.5 rounded-lg hover:bg-white/10 text-purple-200/80 hover:text-white text-xs font-medium transition-all cursor-pointer items-center gap-1"
                  title="Thu gọn thanh điều khiển xuống đáy màn hình"
                >
                  <ChevronDown size={14} className="text-purple-400" />
                  <span className="hidden xl:inline text-[11px]">Ẩn</span>
                </button>

                {/* Ghim thanh điều khiển */}
                <button
                  onClick={() => {
                    setIsPinned(!isPinned);
                    setIsVisible(true);
                  }}
                  className={cn(
                    'hidden sm:flex h-8 w-8 rounded-lg transition-all cursor-pointer items-center justify-center',
                    isPinned
                      ? 'text-cyan-300 bg-cyan-500/20'
                      : 'text-purple-300/70 hover:text-white hover:bg-white/10'
                  )}
                  title={isPinned ? 'Đang ghim cố định (Bấm để bật tự động thu gọn)' : 'Tự động thu gọn sau 3.5s (Bấm để ghim)'}
                >
                  {isPinned ? <Pin size={14} /> : <PinOff size={14} />}
                </button>

                {/* Toàn màn hình */}
                <button
                  onClick={() => {
                    if (!document.fullscreenElement) {
                      document.documentElement.requestFullscreen?.().catch(() => {});
                    } else {
                      document.exitFullscreen?.().catch(() => {});
                    }
                  }}
                  className="h-7 w-7 sm:h-8 sm:w-8 rounded-md sm:rounded-lg text-purple-300/70 hover:text-cyan-300 hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center"
                  title="Bật/Tắt Toàn Màn Hình (Phím F)"
                >
                  <Maximize2 size={13} className="sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
