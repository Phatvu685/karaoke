'use client';
import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUIStore } from '@/store';
import { Sidebar } from '@/features/karaoke/Sidebar';
import { KaraokeStage } from '@/features/karaoke/KaraokeStage';
import { RightSidebar } from '@/features/karaoke/RightSidebar';
import { PlayerControls } from '@/features/karaoke/PlayerControls';
import { MixerPanel } from '@/features/microphone/MixerPanel';
import { ProfileModal } from '@/features/auth/ProfileModal';
import { RoomsModal } from '@/features/rooms/RoomsModal';
import { FavoritesHistoryModal } from '@/features/karaoke/FavoritesHistoryModal';
import { RecordingModal } from '@/features/recording/RecordingModal';
import { useYouTubePlayer } from '@/hooks/useYouTubePlayer';
import { Search, Bell, Settings, Maximize2, Menu, Sparkles } from 'lucide-react';

export function KaraokeRoom() {
  const {
    isSidebarOpen, isQueueOpen, isMixerOpen, isSearchOpen,
    isFullscreen, setSearchOpen, toggleSidebar, toggleMixer, setFullscreen,
  } = useUIStore();
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize YouTube player (mounts the API)
  useYouTubePlayer('youtube-player');

  // Phím tắt Ctrl + K mở tìm kiếm, ESC đóng các bảng điều khiển / menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        useUIStore.getState().setSearchOpen(true);
      } else if (e.key === 'Escape') {
        const state = useUIStore.getState();
        if (state.isMixerOpen) {
          state.setMixerOpen(false);
        } else if (state.isSidebarOpen) {
          state.setSidebarOpen(false);
        } else if (state.isSearchOpen) {
          state.setSearchOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setFullscreen(true);
      } else {
        await document.exitFullscreen();
        setFullscreen(false);
      }
    } catch {
      setFullscreen(!isFullscreen);
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col h-dvh w-screen overflow-hidden relative select-none"
      style={{
        backgroundImage: "url('/images/karaoke-room-bg.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Lớp phủ phòng VIP: Tăng độ tương phản ánh sáng phòng tối để màn hình TV nổi bật rõ rệt */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-black/65 pointer-events-none z-0" />

      {/* ─── 1. TOP HEADER (Cố định toàn màn hình, thanh tìm kiếm đúng 50vw tâm phòng VIP) ─── */}
      {!isFullscreen && (
        <header className="absolute top-0 left-0 right-0 h-14 [@media(max-height:500px)]:h-11 sm:h-16 z-30 flex items-center justify-between px-2.5 sm:px-6 safe-top safe-left safe-right pointer-events-none select-none">
          {/* Nút toggle Sidebar bên trái */}
          <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto">
            <button
              onClick={toggleSidebar}
              title={isSidebarOpen ? 'Thu gọn menu' : 'Mở rộng menu'}
              className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl backdrop-blur-xl bg-black/50 hover:bg-purple-900/40 text-purple-200 border border-purple-500/30 transition-all cursor-pointer shadow-lg"
            >
              <Menu size={17} />
            </button>
            {!isSidebarOpen && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl backdrop-blur-xl bg-black/50 border border-purple-500/30">
                <Sparkles size={16} className="text-cyan-400" />
                <span className="text-xs font-bold text-white tracking-wide">Karaoke Hub</span>
              </div>
            )}
          </div>

          {/* Ô Tìm Kiếm Trung Tâm: co giãn thông minh không đè nút trên mobile */}
          <div className="absolute left-1/2 -translate-x-1/2 pointer-events-auto max-w-[calc(100vw-180px)] sm:max-w-none">
            <div
              onClick={() => setSearchOpen(true)}
              className="w-full sm:w-80 md:w-96 flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-2 sm:py-2.5 rounded-full backdrop-blur-xl bg-black/60 hover:bg-black/80 border border-purple-500/40 text-[11px] sm:text-xs text-purple-200/90 cursor-pointer shadow-[0_0_25px_rgba(113,56,255,0.3)] hover:shadow-[0_0_35px_rgba(113,56,255,0.5)] transition-all group"
            >
              <Search size={15} className="text-purple-400 group-hover:text-cyan-400 transition-colors flex-shrink-0" />
              <span className="flex-1 text-left text-gray-200 font-medium truncate">Tìm bài hát...</span>
              <kbd className="hidden md:inline-block px-2.5 py-1 rounded-lg bg-purple-950/90 border border-purple-500/50 text-[10px] font-mono text-purple-300 font-bold shadow-inner flex-shrink-0">
                Ctrl + K
              </kbd>
            </div>
          </div>

          {/* Cụm công cụ góc phải: Chuông thông báo đỏ 2, Cài đặt Mixer, Fullscreen */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 pointer-events-auto">
            {/* Chuông thông báo đỏ (Mockup Image 1) */}
            <div className="relative p-2 sm:p-2.5 rounded-xl sm:rounded-2xl backdrop-blur-xl bg-black/50 hover:bg-purple-900/40 border border-purple-500/30 text-purple-200 cursor-pointer shadow-lg transition-all">
              <Bell size={17} />
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-pink-500 text-white text-[9px] font-black flex items-center justify-center shadow">
                2
              </span>
            </div>

            {/* Bánh răng Mixer */}
            <button
              onClick={toggleMixer}
              className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl backdrop-blur-xl bg-black/50 hover:bg-purple-900/40 border border-purple-500/30 text-purple-200 cursor-pointer shadow-lg transition-all"
              title="Cài đặt âm thanh & Bàn Mixer"
            >
              <Settings size={17} />
            </button>

            {/* Toàn màn hình */}
            <button
              onClick={handleToggleFullscreen}
              className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl backdrop-blur-xl bg-black/50 hover:bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 cursor-pointer shadow-lg transition-all"
              title="Toàn màn hình rạp hát (Phím F)"
            >
              <Maximize2 size={17} />
            </button>
          </div>
        </header>
      )}

      {/* ─── 2. SÂN KHẤU TV TRUNG TÂM (Khớp khít 100% với khung tường TV trên ảnh nền) ─── */}
      <div className="absolute inset-0 pointer-events-none z-10">
        <KaraokeStage />
      </div>

      {/* ─── 3. THANH MENU BÊN TRÁI (Nổi trên nền phòng VIP) ─── */}
      <AnimatePresence>
        {!isFullscreen && isSidebarOpen && (
          <motion.aside
            key="sidebar"
            initial={{ x: -280, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -280, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed left-0 top-0 bottom-20 sm:bottom-24 [@media(max-height:500px)]:bottom-16 w-60 max-w-[80vw] safe-left backdrop-blur-2xl bg-[#09081a]/95 border-r border-purple-500/20 overflow-hidden z-40 sm:z-20 flex flex-col shadow-2xl pointer-events-auto"
          >
            <Sidebar />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Lớp phủ Backdrop đóng Menu bên trái khi click ra ngoài (trong suốt, không làm mờ màn hình hát) */}
      <AnimatePresence>
        {!isFullscreen && isSidebarOpen && (
          <motion.div
            key="sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-35 sm:z-15 bg-black/40 sm:bg-transparent cursor-pointer"
            onClick={() => useUIStore.getState().setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ─── 4. BẢNG DANH SÁCH PHÁT NỔI BÊN PHẢI (Nổi trên nền phòng VIP) ─── */}
      <AnimatePresence>
        {!isFullscreen && (isSearchOpen || isQueueOpen) && <RightSidebar />}
      </AnimatePresence>

      {/* Lớp phủ Backdrop đóng Danh sách phát / Tìm kiếm khi click ra ngoài (trong suốt, không làm mờ màn hình hát) */}
      <AnimatePresence>
        {!isFullscreen && (isSearchOpen || isQueueOpen) && (
          <motion.div
            key="right-panel-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-25 sm:z-15 bg-black/40 sm:bg-transparent cursor-pointer"
            onClick={() => {
              useUIStore.getState().setSearchOpen(false);
              useUIStore.getState().setQueueOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* ─── 5. THANH ĐIỀU KHIỂN NỔI PHÍA DƯỚI (Cố định ở đáy phòng VIP) ─── */}
      {!isFullscreen && (
        <div className="fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-3.5 [@media(max-height:500px)]:bottom-1.5 inset-x-2 sm:inset-x-6 safe-left safe-right max-w-[1500px] mx-auto z-30 pointer-events-auto">
          <PlayerControls />
        </div>
      )}

      {/* Lớp phủ Backdrop đóng Mixer khi click ra ngoài (trong suốt, không làm mờ màn hình hát) */}
      <AnimatePresence>
        {isMixerOpen && (
          <motion.div
            key="mixer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-40 bg-black/40 sm:bg-transparent cursor-pointer"
            onClick={() => useUIStore.getState().setMixerOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mixer Panel (floating overlay) */}
      <AnimatePresence>
        {isMixerOpen && (
          <motion.div
            key="mixer"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed bottom-20 sm:bottom-24 [@media(max-height:500px)]:top-2 [@media(max-height:500px)]:bottom-16 [@media(max-height:500px)]:max-h-none right-2 sm:right-6 safe-right z-50 w-[95vw] sm:w-88 max-w-[420px] max-h-[82dvh] overflow-hidden flex flex-col pointer-events-auto"
          >
            <MixerPanel />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Profile / Auth Modal */}
      <ProfileModal />

      {/* Rooms Modal */}
      <RoomsModal />

      {/* Favorites & History Modal */}
      <FavoritesHistoryModal />

      {/* Recording Preview & Export Modal */}
      <RecordingModal />
    </div>
  );
}
