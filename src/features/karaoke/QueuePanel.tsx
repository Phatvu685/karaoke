'use client';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import {
  X, GripVertical, ListMusic, Plus, Play,
  Zap, SkipForward, Trash2, Music2,
} from 'lucide-react';
import Image from 'next/image';
import { usePlayerStore, useUIStore } from '@/store';
import { Song } from '@/types';

export function QueuePanel() {
  const {
    queue, currentSong, removeFromQueue, reorderQueue,
    setCurrentSong, setIsPlaying, prioritizeSong, playNext, setQueue,
  } = usePlayerStore();
  const { setSearchOpen, toggleQueue } = useUIStore();

  const handlePlayNow = (song: Song) => {
    setCurrentSong(song);
    setIsPlaying(true);
    removeFromQueue(song.id);
  };

  const handleClearAll = () => {
    if (confirm('Bạn có chắc muốn xóa tất cả bài trong danh sách đã chọn?')) {
      setQueue([]);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0d0d1e] border-l border-purple-900/30 select-none">
      {/* Header: Bài Đã Chọn */}
      <div className="flex items-center justify-between p-3.5 border-b border-purple-900/30 bg-purple-950/30">
        <div className="flex items-center gap-2">
          <ListMusic size={18} className="text-cyan-400" />
          <h2 className="text-white font-bold text-sm">BÀI ĐÃ CHỌN</h2>
          <span
            className="px-2 py-0.5 rounded-full text-xs font-bold text-white shadow-sm"
            style={{ background: 'linear-gradient(135deg, #FF2D78, #9D4EDD)' }}
          >
            {queue.length} bài
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-white shadow"
            style={{ background: 'linear-gradient(135deg, #7138FF, #00C8FF)' }}
            title="Thêm bài hát mới"
          >
            <Plus size={13} />
            <span>Thêm bài</span>
          </button>
          <button
            onClick={toggleQueue}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-purple-900/40"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Mục 1: Bài đang hát hiện tại */}
      {currentSong ? (
        <div className="p-3 border-b border-purple-900/30 bg-purple-900/20">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Đang hát
            </span>

            {/* Nút Cắt bài (Next) phong cách phòng hát */}
            <button
              onClick={playNext}
              className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold text-pink-300 glass hover:bg-pink-900/40 border border-pink-500/30 transition-all shadow-sm"
              title="Cắt bài đang hát để chuyển bài tiếp theo"
            >
              <SkipForward size={12} />
              <span>Cắt bài</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-purple-950/60 border border-purple-500/30 shadow-inner">
            <div className="relative w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-black">
              {currentSong.thumbnail && (
                <Image src={currentSong.thumbnail} alt={currentSong.title} fill className="object-cover" sizes="44px" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-bold truncate">{currentSong.title}</p>
              <p className="text-purple-300 text-[11px] truncate mt-0.5">{currentSong.artist}</p>
            </div>
            {/* Thanh sóng âm nhấp nháy */}
            <div className="flex items-end gap-0.5 h-4 pr-1">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-1 rounded-full bg-gradient-to-t from-purple-500 to-cyan-400 animate-sound-wave"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3 border-b border-purple-900/20 text-center py-4 bg-purple-950/20">
          <p className="text-xs text-purple-300/70">Chưa có bài nào đang hát</p>
          <button
            onClick={() => setSearchOpen(true)}
            className="mt-1.5 text-xs text-cyan-400 font-bold hover:underline"
          >
            + Chọn bài để phát ngay
          </button>
        </div>
      )}

      {/* Mục 2: Danh sách bài đã chọn (Tự động nhảy khi hát xong) */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-3 pt-3 pb-1">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
            Sẽ hát tiếp theo ({queue.length})
          </p>
          {queue.length > 1 && (
            <button
              onClick={handleClearAll}
              className="text-[11px] text-gray-500 hover:text-red-400 flex items-center gap-1 transition-colors"
            >
              <Trash2 size={11} />
              <span>Xóa hết</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {queue.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center p-4">
              <div className="w-12 h-12 rounded-full bg-purple-950/60 flex items-center justify-center text-gray-500 mb-2 border border-purple-900/30">
                <Music2 size={24} />
              </div>
              <p className="text-gray-300 text-xs font-semibold">Chưa có bài hát nào chờ</p>
              <p className="text-gray-500 text-[11px] mt-0.5 max-w-[200px]">
                Bấm &quot;Thêm bài&quot; để chọn các bài hát tiếp theo. Hát xong bài hiện tại hệ thống sẽ tự động chuyển bài!
              </p>
              <button
                onClick={() => setSearchOpen(true)}
                className="mt-3 px-4 py-1.5 rounded-full text-xs font-bold text-white shadow-md hover:scale-105 active:scale-95 transition-all"
                style={{ background: 'linear-gradient(135deg, #7138FF, #00C8FF)' }}
              >
                + Chọn bài ngay
              </button>
            </div>
          ) : (
            <Reorder.Group
              axis="y"
              values={queue}
              onReorder={(newOrder) => {
                const fromIdx = queue.findIndex((_, i) => queue[i] !== newOrder[i]);
                if (fromIdx !== -1) {
                  const toIdx = newOrder.indexOf(queue[fromIdx]);
                  reorderQueue(fromIdx, toIdx);
                }
              }}
            >
              <AnimatePresence>
                {queue.map((song, idx) => (
                  <Reorder.Item key={song.id} value={song}>
                    <motion.div
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="flex items-center gap-2 p-2 rounded-xl glass hover:border-purple-500/40 transition-all group mb-1.5 border border-purple-900/20"
                    >
                      {/* Drag Handle */}
                      <div className="drag-handle text-gray-600 group-hover:text-purple-400 transition-colors p-0.5">
                        <GripVertical size={13} />
                      </div>

                      {/* Số thứ tự ưu tiên #1, #2, #3 */}
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                          idx === 0
                            ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40'
                            : 'bg-white/5 text-gray-400'
                        }`}
                      >
                        {idx + 1}
                      </span>

                      {/* Thumbnail */}
                      <div className="relative w-10 h-8 rounded-lg overflow-hidden flex-shrink-0 bg-black">
                        {song.thumbnail && (
                          <Image src={song.thumbnail} alt={song.title} fill className="object-cover" sizes="40px" />
                        )}
                      </div>

                      {/* Info bài hát */}
                      <div className="flex-1 min-w-0 pr-1">
                        <p className="text-white text-xs font-semibold truncate group-hover:text-purple-300 transition-colors">
                          {song.title}
                        </p>
                        <p className="text-gray-400 text-[10px] truncate">{song.artist}</p>
                      </div>

                      {/* Thao tác phong cách Okara: Ưu tiên, Hát ngay, Xóa */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {/* Nút Ưu tiên (Đưa lên vị trí #1 để hát tiếp theo) */}
                        {idx !== 0 && (
                          <button
                            onClick={() => prioritizeSong(song)}
                            className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 hover:text-white border border-amber-500/40 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95"
                            title="Ưu tiên bài này hát tiếp theo"
                          >
                            <Zap size={11} className="text-amber-400 fill-amber-400" />
                            <span>Ưu tiên</span>
                          </button>
                        )}

                        {/* Nút Hát ngay (Cắt bài hiện tại phát bài này) */}
                        <button
                          onClick={() => handlePlayNow(song)}
                          className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-purple-800/40 transition-colors"
                          title="Hát ngay bài này"
                        >
                          <Play size={13} />
                        </button>

                        {/* Nút Xóa khỏi danh sách */}
                        <button
                          onClick={() => removeFromQueue(song.id)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 transition-colors"
                          title="Xóa bài"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </motion.div>
                  </Reorder.Item>
                ))}
              </AnimatePresence>
            </Reorder.Group>
          )}
        </div>
      </div>
    </div>
  );
}
