'use client';
import { motion } from 'framer-motion';
import { X, Heart, History, Trash2, Play } from 'lucide-react';
import Image from 'next/image';
import { useUIStore, usePlayerStore } from '@/store';
import { useFavorites } from '@/hooks/useFavorites';
import { Song } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export function FavoritesHistoryModal() {
  const { activeSidebarTab, setActiveSidebarTab } = useUIStore();
  const { favorites, removeFavorite } = useFavorites();
  const { history, setCurrentSong, setIsPlaying } = usePlayerStore();

  const isFav = activeSidebarTab === 'favorites';
  const isHist = activeSidebarTab === 'history' || activeSidebarTab === 'playlists';
  const isOpen = isFav || isHist;

  if (!isOpen) return null;

  const handlePlaySong = (item: { videoId: string; title: string; artist: string; thumbnail: string }) => {
    const song: Song = {
      id: uuidv4(),
      videoId: item.videoId,
      title: item.title,
      artist: item.artist,
      thumbnail: item.thumbnail,
      addedAt: new Date(),
    };
    setCurrentSong(song);
    setIsPlaying(true);
    setActiveSidebarTab('room');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop trong suốt không làm mờ màn hình hát */}
      <div className="absolute inset-0 bg-transparent cursor-pointer" onClick={() => setActiveSidebarTab('room')} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-lg bg-[#0e071e]/95 rounded-3xl p-6 z-10 max-h-[85vh] flex flex-col border border-purple-500/40 shadow-[0_0_50px_rgba(113,56,255,0.45)] backdrop-blur-2xl"
      >
        <div className="flex items-center justify-between pb-4 border-b border-purple-900/30">
          <div className="flex items-center gap-2">
            {isFav ? <Heart className="text-pink-500 fill-pink-500" size={20} /> : <History className="text-purple-400" size={20} />}
            <h3 className="text-lg font-bold text-white">
              {isFav ? 'Bài Hát Yêu Thích' : 'Lịch Sử Đã Hát'}
            </h3>
          </div>
          <button onClick={() => setActiveSidebarTab('room')} className="text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-2">
          {isFav ? (
            favorites.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-xs">
                Chưa có bài hát nào trong danh sách yêu thích.
              </div>
            ) : (
              favorites.map((fav) => (
                <div
                  key={fav.videoId}
                  className="p-2.5 rounded-xl glass hover:border-purple-500/40 transition-all flex items-center gap-3 group"
                >
                  <div className="relative w-12 h-9 rounded-lg overflow-hidden flex-shrink-0 bg-black">
                    {fav.thumbnail && <Image src={fav.thumbnail} alt={fav.title} fill className="object-cover" sizes="48px" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{fav.title}</p>
                    <p className="text-[10px] text-gray-400 truncate">{fav.artist}</p>
                  </div>
                  <button
                    onClick={() => handlePlaySong(fav)}
                    className="p-1.5 rounded-lg text-purple-300 hover:bg-purple-900/40"
                    title="Phát bài"
                  >
                    <Play size={14} />
                  </button>
                  <button
                    onClick={() => removeFavorite(fav.videoId)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Xóa"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )
          ) : (
            history.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-xs">
                Lịch sử trống. Hãy chọn bài và bắt đầu hát!
              </div>
            ) : (
              history.map((h, i) => (
                <div
                  key={`${h.videoId}-${i}`}
                  className="p-2.5 rounded-xl glass hover:border-purple-500/40 transition-all flex items-center gap-3"
                >
                  <div className="relative w-12 h-9 rounded-lg overflow-hidden flex-shrink-0 bg-black">
                    {h.thumbnail && <Image src={h.thumbnail} alt={h.title} fill className="object-cover" sizes="48px" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{h.title}</p>
                    <p className="text-[10px] text-gray-400 truncate">{h.artist}</p>
                  </div>
                  <button
                    onClick={() => handlePlaySong(h)}
                    className="p-1.5 rounded-lg text-purple-300 hover:bg-purple-900/40"
                    title="Hát lại"
                  >
                    <Play size={14} />
                  </button>
                </div>
              ))
            )
          )}
        </div>
      </motion.div>
    </div>
  );
}
