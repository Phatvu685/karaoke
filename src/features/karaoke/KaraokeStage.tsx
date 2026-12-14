'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { usePlayerStore, useUIStore } from '@/store';
import { useMicrophone } from '@/hooks/useMicrophone';
import {
  Mic, MicOff, Search, Maximize2, Minimize2, List,
  ChevronLeft, ChevronRight, Volume2, Sparkles, SlidersHorizontal,
  ListMusic, SkipForward, Smartphone, QrCode, Play, Subtitles,
  Bell, Settings, Menu, CircleDot,
} from 'lucide-react';
import { useRecording } from '@/hooks/useRecording';
import { LightBeams } from '@/components/ui/LightBeams';
import { WaveformBars } from '@/components/ui/WaveformBars';
import { VUMeter } from '@/features/microphone/VUMeter';
import { PhoneRemoteModal } from '@/features/karaoke/PhoneRemoteModal';
import { formatDuration } from '@/lib/utils';
import React, { useState, useEffect, useRef } from 'react';

// Container độc lập không bị React 19 reconcile/hủy hoại iframe của YouTube
const YouTubeMount = React.memo(
  function YouTubeMount() {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!containerRef.current) return;
      if (!document.getElementById('youtube-player')) {
        const el = document.createElement('div');
        el.id = 'youtube-player';
        el.className = 'w-full h-full';
        containerRef.current.appendChild(el);
      }
    }, []);

    return (
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center overflow-hidden"
      />
    );
  },
  () => true // Không bao giờ re-render lại, giữ nguyên DOM iframe vĩnh viễn
);

export function KaraokeStage() {
  const {
    currentSong, isPlaying, duration, currentTime, queue,
    playNext, seekTo, showCaptions, toggleCaptions,
  } = usePlayerStore();
  const {
    toggleQueue, toggleMixer, setSearchOpen, toggleSidebar,
    isSidebarOpen, isQueueOpen, isFullscreen, setFullscreen,
  } = useUIStore();
  const { micStatus, toggleMic } = useMicrophone();
  const { isRecording, recordingTime, toggleRecording } = useRecording();
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tính toán vị trí & kích thước TV khớp khít 100% với khung viền TV trên tường của hình nền phòng VIP
  const [tvRect, setTvRect] = useState<React.CSSProperties>({
    position: 'absolute',
    top: '16.8%',
    left: '27.3%',
    width: '45.5%',
    height: '49.5%',
  });

  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const bgRatio = 16 / 9;
      const vpRatio = vw / vh;

      let imgW: number;
      let imgH: number;

      if (vpRatio >= bgRatio) {
        // Màn hình rộng hơn 16:9
        imgW = vw;
        imgH = vw / bgRatio;
      } else {
        // Màn hình cao hơn 16:9
        imgH = vh;
        imgW = vh * bgRatio;
      }

      // Tỷ lệ đo lường pixel chính xác từ ảnh public/images/karaoke-room-bg.jpg:
      // Mép trái khung TV = 27.34% chiều rộng ảnh nền
      // Chiều rộng khung TV = 45.4% chiều rộng ảnh nền
      // Mép trên khung TV = 16.8% chiều cao ảnh nền (ních lên sát thanh đèn trần spotlight theo vị trí khoanh đỏ)
      // Chiều cao khung TV = 49.5% chiều cao ảnh nền
      let width = Math.round(imgW * 0.456);
      let height = Math.round(imgH * 0.495);
      let top = Math.round((vh - imgH) / 2 + imgH * 0.168);
      let left = Math.round((vw - width) / 2);

      // ─── TỐI ƯU HÓA HOÀN HẢO CHO ĐIỆN THOẠI (DỌC & XOAY NGANG iPhone 14 Pro Max) ───
      if (vh <= 520 && vw > vh) {
        // Chế độ xoay ngang trên điện thoại (Landscape): tối đa hóa khung TV 16:9 giữa header và thanh điều khiển
        const maxAvailableH = Math.max(170, vh - 134);
        const maxAvailableW = Math.round(vw * 0.86);
        width = Math.min(maxAvailableW, Math.round(maxAvailableH * (16 / 9)));
        height = Math.round(width * (9 / 16));
        top = Math.max(46, Math.round((vh - height - 24) / 2));
        left = Math.round((vw - width) / 2);
      } else if (vw < 768 || width > vw * 0.94) {
        // Chế độ màn hình dọc (Portrait) hoặc tablet nhỏ
        width = Math.round(vw * 0.94);
        height = Math.round(width * (9 / 16));
        top = Math.max(64, Math.round(vh * 0.12));
        left = Math.round((vw - width) / 2);
      }

      setTvRect({
        position: 'absolute',
        top: `${top}px`,
        left: `${left}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
    };

    const handleOrientation = () => {
      updateSize();
      setTimeout(updateSize, 150);
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    window.addEventListener('orientationchange', handleOrientation);
    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', handleOrientation);
    };
  }, []);

  // Lắng nghe sự kiện Fullscreen của trình duyệt
  useEffect(() => {
    const handleFsChange = () => {
      const isFs = Boolean(document.fullscreenElement);
      setFullscreen(isFs);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, [setFullscreen]);

  // Phím tắt bàn phím: F để bật/tắt toàn màn hình, C để bật/tắt phụ đề
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        toggleCaptions();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, toggleCaptions]);

  // Tự động ẩn thanh điều khiển khi ở chế độ Fullscreen sau 3 giây không di chuột
  const handleMouseMove = () => {
    if (!isFullscreen) return;
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 3000);
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setFullscreen(true);
      } else {
        await document.exitFullscreen();
        setFullscreen(false);
        if (usePlayerStore.getState().currentSong) {
          usePlayerStore.getState().setIsPlaying(true);
        }
      }
    } catch {
      setFullscreen(!isFullscreen);
      if (usePlayerStore.getState().currentSong) {
        usePlayerStore.getState().setIsPlaying(true);
      }
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={`select-none ${
        isFullscreen
          ? 'fixed inset-0 z-[9999] bg-black w-screen h-screen flex items-center justify-center pointer-events-auto'
          : 'pointer-events-none'
      }`}
    >
      {/* Light Beams hiệu ứng ánh sáng phòng VIP (chỉ khi không Fullscreen) */}
      {!isFullscreen && <LightBeams />}

      {/* ─── VẦNG SÁNG HẮT TƯỜNG SAU LƯNG TV (AMBIENT BACKLIGHT) ─── */}
      {!isFullscreen && (
        <div
          style={tvRect}
          className="pointer-events-none rounded-3xl bg-gradient-to-r from-purple-600/40 via-cyan-500/20 to-purple-600/40 blur-2xl -z-10 scale-105"
        />
      )}

      {/* ─── KHUNG TV KIM LOẠI NỔI KHỐI 3D (Phân biệt tuyệt đối giữa màn hình TV và phòng hát) ─── */}
      <div
        style={!isFullscreen ? tvRect : {}}
        className={`transition-all duration-150 pointer-events-auto ${
          isFullscreen
            ? 'w-full h-full bg-black flex items-center justify-center'
            : 'rounded-2xl p-2 bg-gradient-to-b from-[#2d2644] via-[#141024] to-[#070512] border-2 border-purple-400/60 shadow-[0_30px_70px_rgba(0,0,0,0.98),0_0_50px_rgba(113,56,255,0.45)] relative flex flex-col'
        }`}
      >
        {/* Tấm nền màn hình LED bên trong viền TV */}
        <div className="relative w-full h-full rounded-xl overflow-hidden bg-black flex items-center justify-center shadow-[inset_0_0_35px_rgba(0,0,0,0.95)]">
          {/* Lớp kính bóng phản quang nhẹ của TV màn hình lớn */}
          {!isFullscreen && (
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-transparent to-white/[0.04] z-20" />
          )}

          {/* Watermark Tag "YouTube Karaoke" góc trên bên phải giống Mockup */}
          {!isFullscreen && currentSong && (
            <div className="absolute top-2 sm:top-3.5 right-2 sm:right-4 px-2 sm:px-3 py-0.5 sm:py-1 rounded-md sm:rounded-lg bg-black/70 backdrop-blur-md text-[9px] sm:text-[11px] font-bold text-white flex items-center gap-1 sm:gap-1.5 border border-white/10 pointer-events-none z-30 shadow-lg">
              <Play size={10} className="fill-red-500 text-red-500" />
              <span>YouTube Karaoke</span>
            </div>
          )}

          {/* VÙNG VIDEO YOUTUBE DUY NHẤT TRONG ỨNG DỤNG (Không bao giờ bị unmount) */}
          <YouTubeMount />

          {/* Màn hình chờ khi chưa chọn bài */}
          {!currentSong && <EmptyStage />}

          {/* Nút bật nhanh Fullscreen góc TV khi rê chuột */}
          {currentSong && !isFullscreen && (
            <button
              onClick={handleToggleFullscreen}
              className="absolute bottom-3 right-3 p-2 rounded-xl bg-black/70 hover:bg-purple-600 text-white opacity-0 group-hover:opacity-100 transition-all shadow-lg border border-white/20 z-30 cursor-pointer"
              title="Bật Toàn Màn Hình (Phím F)"
            >
              <Maximize2 size={16} />
            </button>
          )}
        </div>

        {/* Khung chân viền TV: Đèn LED báo nguồn & Logo 4K OLED Smart Display */}
        {!isFullscreen && (
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#0d091a] border border-purple-500/50 text-[9px] font-black text-purple-200 tracking-widest shadow-lg z-30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
            <span>VIP OLED DISPLAY • 4K HDR</span>
          </div>
        )}
      </div>

      {/* ─── THANH ĐIỀU KHIỂN NỔI KHI FULLSCREEN (TỰ ẨN KHI KHÔNG DI CHUỘT) ─── */}
      {isFullscreen && (
              <>
                {/* Header nổi */}
                <AnimatePresence>
                  {showControls && (
                    <motion.div
                      initial={{ opacity: 0, y: -20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="absolute top-0 left-0 right-0 p-3 sm:p-4 pb-2 safe-top safe-left safe-right bg-gradient-to-b from-black/95 via-black/70 to-transparent flex flex-col gap-2 z-30"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                          <div>
                            <h3 className="text-white font-bold text-sm md:text-base neon-text-purple truncate max-w-md">
                              {currentSong?.title || 'Phòng Karaoke Online VIP'}
                            </h3>
                            <p className="text-xs text-purple-300 truncate">{currentSong?.artist}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={handleToggleFullscreen}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-full glass hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20 shadow-lg cursor-pointer"
                          >
                            <Minimize2 size={15} />
                            <span>Thoát Full Màn Hình (ESC / Phím F)</span>
                          </button>
                        </div>
                      </div>

                      {/* Thanh tua bài hát ngay trong chế độ Fullscreen */}
                      {duration > 0 && (
                        <div className="flex items-center gap-3 w-full px-1">
                          <span className="text-[11px] font-mono text-purple-300 tabular-nums">
                            {formatDuration(currentTime)}
                          </span>
                          <div
                            className="flex-1 h-2 hover:h-3 bg-white/20 rounded-full cursor-pointer relative transition-all group overflow-hidden"
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                              seekTo(ratio * duration);
                            }}
                          >
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${(currentTime / duration) * 100}%`,
                                background: 'linear-gradient(90deg, #FF2D78, #00C8FF)',
                                boxShadow: '0 0 10px rgba(0,200,255,0.8)',
                              }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-purple-400/80 tabular-nums">
                            {formatDuration(duration)}
                          </span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Footer nổi */}
                <AnimatePresence>
                  {showControls && (
                    <motion.div
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 30 }}
                      className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 max-w-[95vw] overflow-x-auto no-scrollbar flex items-center gap-2 sm:gap-3 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full glass-dark border border-purple-500/40 shadow-[0_0_35px_rgba(113,56,255,0.7)] z-30 backdrop-blur-xl"
                    >
                      {/* Bật/Tắt Mic */}
                      <button
                        onClick={toggleMic}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all shadow-md ${
                          micStatus.isActive
                            ? 'bg-purple-600 text-white shadow-[0_0_20px_#9d4edd]'
                            : 'glass text-purple-200 hover:bg-purple-900/40'
                        }`}
                      >
                        {micStatus.isActive ? <Mic size={15} /> : <MicOff size={15} />}
                        <span>{micStatus.isActive ? 'MIC BẬT' : 'BẬT MIC'}</span>
                      </button>

                      {/* VU Meter */}
                      {micStatus.isActive && (
                        <div className="flex items-center gap-1.5 px-2">
                          <VUMeter level={micStatus.inputLevel} isClipping={micStatus.isClipping} />
                        </div>
                      )}

                      {/* Mixer */}
                      <button
                        onClick={toggleMixer}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-full glass text-purple-200 hover:text-white hover:bg-purple-900/40 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal size={14} className="text-cyan-400" />
                        <span>Mixer</span>
                      </button>

                      {/* Phụ đề (CC) */}
                      <button
                        onClick={toggleCaptions}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-full glass text-xs font-bold transition-all cursor-pointer ${
                          showCaptions
                            ? 'text-cyan-300 border border-cyan-500/50 bg-cyan-950/70 shadow-[0_0_10px_rgba(0,200,255,0.4)]'
                            : 'text-gray-400 hover:text-white hover:bg-purple-900/40'
                        }`}
                        title={showCaptions ? 'Tắt phụ đề (Phím C)' : 'Bật phụ đề (Phím C)'}
                      >
                        <Subtitles size={14} className={showCaptions ? 'text-cyan-400' : 'text-gray-400'} />
                        <span>{showCaptions ? 'CC Bật' : 'CC Tắt'}</span>
                      </button>

                      {/* Nút Ghi âm trong Fullscreen */}
                      <button
                        onClick={toggleRecording}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-all cursor-pointer shadow-md ${
                          isRecording
                            ? 'bg-red-600 text-white border border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse'
                            : 'glass text-red-300 hover:text-white hover:bg-red-950/40 border border-red-500/30'
                        }`}
                        title={isRecording ? 'Dừng ghi âm và xuất file' : 'Bật ghi âm giọng hát'}
                      >
                        {isRecording ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                            <span className="font-mono">REC {formatDuration(recordingTime)}</span>
                          </>
                        ) : (
                          <>
                            <CircleDot size={14} className="text-red-400" />
                            <span>Ghi âm</span>
                          </>
                        )}
                      </button>

                      {/* Cắt bài */}
                      {currentSong && (
                        <button
                          onClick={playNext}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-full glass text-pink-300 hover:text-white hover:bg-pink-900/40 border border-pink-500/30 text-xs font-bold transition-colors"
                          title="Cắt bài đang hát chuyển bài tiếp theo"
                        >
                          <SkipForward size={14} />
                          <span>Cắt bài</span>
                        </button>
                      )}

                      {/* Tìm bài */}
                      <button
                        onClick={() => {
                          handleToggleFullscreen();
                          setSearchOpen(true);
                        }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-full glass text-purple-200 hover:text-white hover:bg-purple-900/40 text-xs font-bold transition-colors cursor-pointer"
                        title="Tìm bài hát mới"
                      >
                        <Search size={14} className="text-purple-400" />
                        <span>Tìm bài</span>
                      </button>

                      {/* Bài đã chọn */}
                      <button
                        onClick={() => {
                          handleToggleFullscreen();
                          toggleQueue();
                        }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-full glass text-cyan-300 hover:text-white hover:bg-cyan-950/60 border border-cyan-500/30 text-xs font-bold transition-colors cursor-pointer"
                        title="Xem danh sách bài đã chọn"
                      >
                        <ListMusic size={14} />
                        <span>Đã chọn ({queue.length})</span>
                      </button>

                      {/* Remote ĐT */}
                      <button
                        onClick={() => setShowPhoneModal(true)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-full glass text-amber-300 hover:text-white hover:bg-amber-950/60 border border-amber-500/30 text-xs font-bold transition-colors cursor-pointer"
                        title="Quét QR chọn bài bằng điện thoại"
                      >
                        <Smartphone size={14} />
                        <span className="hidden sm:inline">Remote ĐT</span>
                      </button>

                      {/* Nút Thu nhỏ */}
                      <button
                        onClick={handleToggleFullscreen}
                        className="p-2 rounded-full glass text-gray-300 hover:text-white transition-colors cursor-pointer"
                        title="Thoát chế độ toàn màn hình"
                      >
                        <Minimize2 size={16} />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}

      {/* Modal QR Code chọn bài bằng điện thoại */}
      <PhoneRemoteModal isOpen={showPhoneModal} onClose={() => setShowPhoneModal(false)} />
    </div>
  );
}

// ─── Giao diện khi chưa chọn bài (Hình nền Sẵn Sàng Cất Giọng) ──────────────────────────────
function EmptyStage() {
  const { setSearchOpen } = useUIStore();
  return (
    <div
      onClick={() => setSearchOpen(true)}
      className="absolute inset-0 z-10 pointer-events-auto cursor-pointer group overflow-hidden select-none"
    >
      {/* Hình nền màn hình chờ Karaoke VIP người dùng cung cấp */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/karaoke-empty-stage.jpg"
        alt="Sẵn Sàng Cất Giọng?"
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
      />

      {/* Hiệu ứng viền phát sáng & lớp phủ tương tác */}
      <div className="absolute inset-0 bg-gradient-to-t from-purple-950/20 via-transparent to-transparent pointer-events-none group-hover:opacity-80 transition-opacity" />

      {/* Hiệu ứng viền bóng mờ chiều sâu của màn hình LED bên trong khung TV */}
      <div className="absolute inset-0 shadow-[inset_0_0_40px_rgba(0,0,0,0.85)] pointer-events-none z-10" />

      {/* Nút bấm tương tác phủ ngay trên nút 'Chọn Bài Hát Ngay' */}
      <div
        className="absolute w-[42%] h-[13%] rounded-full transition-all flex items-center justify-center cursor-pointer pointer-events-auto"
        style={{
          top: '66%',
          left: '29%',
        }}
        onClick={(e) => {
          e.stopPropagation();
          setSearchOpen(true);
        }}
        title="Bấm để chọn bài hát Karaoke"
      >
        {/* Glow phát sáng lấp lánh khi rê chuột vào nút */}
        <span className="absolute inset-0 rounded-full border-2 border-cyan-400/0 group-hover:border-cyan-400/80 shadow-none group-hover:shadow-[0_0_25px_rgba(0,200,255,0.8),inset_0_0_15px_rgba(113,56,255,0.7)] transition-all animate-pulse" />
      </div>
    </div>
  );
}
