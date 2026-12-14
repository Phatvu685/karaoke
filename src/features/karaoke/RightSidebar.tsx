'use client';
import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import {
  Search, X, Plus, Loader2, AlertCircle, Play,
  Zap, Check, ListMusic, CheckCircle2, Music2,
  GripVertical, SkipForward, Trash2, Users, MessageCircle, Mic, Film,
} from 'lucide-react';
import Image from 'next/image';
import { useSearchStore, usePlayerStore, useUIStore } from '@/store';
import { YouTubeSearchResult, PaginatedResponse, Song } from '@/types';
import { debounce } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';
import { WaveformBars } from '@/components/ui/WaveformBars';

export function RightSidebar() {
  const { isSearchOpen, isQueueOpen, setSearchOpen, setQueueOpen } = useUIStore();
  const { queue, currentSong } = usePlayerStore();
  const [activeTab, setActiveTab] = useState<'search' | 'queue'>('queue');

  // Synchronize with external store toggles
  useEffect(() => {
    if (isSearchOpen) setActiveTab('search');
    else if (isQueueOpen) setActiveTab('queue');
  }, [isSearchOpen, isQueueOpen]);

  const handleClose = () => {
    setSearchOpen(false);
    setQueueOpen(false);
  };

  const isOpen = isSearchOpen || isQueueOpen;
  if (!isOpen) return null;

  return (
    <motion.aside
      key="right-panel"
      initial={{ x: 520, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 520, opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 280 }}
      className="fixed inset-x-2.5 sm:inset-x-auto sm:right-5 lg:right-6 top-14 [@media(max-height:500px)]:top-11 bottom-20 sm:bottom-24 [@media(max-height:500px)]:bottom-16 safe-right z-30 sm:z-20 w-auto sm:w-[460px] lg:w-[490px] xl:w-[530px] 2xl:w-[560px] flex flex-col select-none pointer-events-auto"
    >
      {/* Khung nổi Danh sách phát / Tìm kiếm rộng rãi chuẩn kích thước khoanh đỏ */}
      <div className="backdrop-blur-3xl bg-gradient-to-b from-[#14102e]/97 via-[#0c0a22]/98 to-[#070514]/99 border border-purple-500/40 rounded-3xl flex flex-col shadow-[0_25px_60px_rgba(0,0,0,0.95)] overflow-hidden w-full h-full">
        {/* Header card */}
        <div className="px-4 py-3.5 border-b border-purple-500/20 flex items-center justify-between bg-purple-950/30">
          <div className="flex items-center gap-2">
            <ListMusic size={18} className="text-purple-300" />
            <h3 className="font-bold text-white text-sm tracking-wide">
              {activeTab === 'search' ? 'Tìm bài hát' : 'Danh sách phát'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'queue' ? (
              <span className="text-xs font-semibold text-purple-300/80">
                {(currentSong ? 1 : 0) + queue.length} bài
              </span>
            ) : (
              <button
                onClick={() => setActiveTab('queue')}
                className="text-xs font-bold text-purple-300 hover:text-white px-2.5 py-1 rounded-xl bg-purple-900/40 border border-purple-500/30 cursor-pointer transition-colors"
              >
                Xem danh sách
              </button>
            )}

            <button
              onClick={handleClose}
              className="p-1 rounded-xl text-gray-400 hover:text-white hover:bg-purple-900/40 transition-colors cursor-pointer"
              title="Thu gọn"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body content based on active tab */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {activeTab === 'search' ? (
            <SearchView onSwitchToQueue={() => { setActiveTab('queue'); setQueueOpen(true); }} />
          ) : (
            <QueueView onSwitchToSearch={() => { setActiveTab('search'); setSearchOpen(true); }} />
          )}
        </div>
      </div>
    </motion.aside>
  );
}

// ─── Nút Tab Bài Đã Chọn kèm Counter ───────────────────────────
function QueueTabButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  const { queue } = usePlayerStore();
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
        active
          ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md'
          : 'text-purple-300 hover:text-white'
      }`}
    >
      <ListMusic size={14} />
      <span>Đã chọn</span>
      <span className="px-1.5 py-0.2 rounded-full bg-white text-purple-950 text-[10px] font-black">
        {queue.length}
      </span>
    </button>
  );
}

// ─── Tab Tìm Kiếm Bài Hát ──────────────────────────────────────
function SearchView({ onSwitchToQueue }: { onSwitchToQueue: () => void }) {
  const {
    query, results, isSearching, error, nextPageToken, karaokeOnly,
    setQuery, setResults, appendResults, setSearching, setError, clearResults, setKaraokeOnly,
  } = useSearchStore();
  const {
    addToQueue, prioritizeSong, currentSong, setCurrentSong, isPlaying, setIsPlaying, queue,
  } = usePlayerStore();

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const doSearch = useCallback(async (q: string, pageToken?: string, filterOverride?: boolean) => {
    if (!q.trim()) { clearResults(); return; }
    setSearching(true);
    setError(null);
    try {
      const useKaraoke = filterOverride !== undefined ? filterOverride : karaokeOnly;
      const params = new URLSearchParams({
        q: q.trim(),
        karaokeOnly: String(useKaraoke),
      });
      if (pageToken) params.set('pageToken', pageToken);
      const res = await fetch(`/api/youtube?${params.toString()}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Lỗi tìm kiếm');
      }
      const data: PaginatedResponse<YouTubeSearchResult> = await res.json();
      if (pageToken) appendResults(data.items, data.nextPageToken);
      else setResults(data.items);
    } catch (e: unknown) {
      setError((e as Error).message || 'Lỗi tìm kiếm');
    } finally {
      setSearching(false);
    }
  }, [karaokeOnly, clearResults, setSearching, setError, setResults, appendResults]);

  const handleToggleKaraokeFilter = () => {
    const next = !karaokeOnly;
    setKaraokeOnly(next);
    if (query.trim()) {
      doSearch(query, undefined, next);
    }
  };

  const debouncedSearch = useCallback(debounce((q: string) => doSearch(q), 500), [doSearch]);

  const handleQueryChange = (q: string) => {
    setQuery(q);
    if (!q.trim()) { clearResults(); return; }
    debouncedSearch(q);
  };

  const handleAddSong = (item: YouTubeSearchResult) => {
    const song: Song = {
      id: uuidv4(),
      videoId: item.videoId,
      title: item.title,
      artist: item.channelTitle,
      thumbnail: item.thumbnail,
      duration: item.duration,
      addedAt: new Date(),
    };

    // Nếu chưa có bài hát nào HOẶC phòng đang không phát nhạc -> Tự động phát ngay lập tức
    if (!currentSong || !isPlaying) {
      setCurrentSong(song);
      setIsPlaying(true);
      showToast(`▶ Bắt đầu phát: ${item.title}`);
    } else {
      addToQueue(song);
      const newPos = queue.length + 1;
      showToast(`✓ Đã thêm vào danh sách chờ (#${newPos})`);
    }

    setAddedIds((prev) => new Set([...prev, item.videoId]));
  };

  const handlePrioritize = (item: YouTubeSearchResult) => {
    const song: Song = {
      id: uuidv4(),
      videoId: item.videoId,
      title: item.title,
      artist: item.channelTitle,
      thumbnail: item.thumbnail,
      duration: item.duration,
      addedAt: new Date(),
    };

    if (!currentSong || !isPlaying) {
      setCurrentSong(song);
      setIsPlaying(true);
      showToast(`▶ Bắt đầu phát: ${item.title}`);
    } else {
      prioritizeSong(song);
      showToast(`⚡ Đã ưu tiên: ${item.title} (Sẽ phát tiếp theo)`);
    }

    setAddedIds((prev) => new Set([...prev, item.videoId]));
  };

  const handlePlayNow = (item: YouTubeSearchResult) => {
    const song: Song = {
      id: uuidv4(),
      videoId: item.videoId,
      title: item.title,
      artist: item.channelTitle,
      thumbnail: item.thumbnail,
      duration: item.duration,
      addedAt: new Date(),
    };
    setCurrentSong(song);
    setIsPlaying(true);
    showToast(`▶ Bắt đầu phát: ${item.title}`);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Ô tìm kiếm */}
      <div className="p-3 border-b border-purple-900/30 flex-shrink-0">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-950/80 border border-purple-500/30">
          <Search size={16} className="text-purple-400 flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Tìm tên bài, ca sĩ, tone nam/nữ..."
            className="flex-1 bg-transparent text-white placeholder-gray-400 outline-none text-xs font-medium"
            autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter') doSearch(query); }}
          />
          {isSearching ? (
            <Loader2 size={14} className="text-purple-400 animate-spin flex-shrink-0" />
          ) : query ? (
            <button onClick={() => { setQuery(''); clearResults(); }} className="text-gray-400 hover:text-white">
              <X size={13} />
            </button>
          ) : null}
        </div>

        {/* Chế độ bật/tắt lọc Video Karaoke */}
        <div className="flex items-center justify-between gap-2 pt-2">
          <span className="text-[11px] text-purple-300/80 font-medium">
            {karaokeOnly ? 'Đang lọc: Chỉ video Karaoke' : 'Đang tìm: Tất cả video YouTube'}
          </span>
          <button
            type="button"
            onClick={handleToggleKaraokeFilter}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer flex-shrink-0 ${
              karaokeOnly
                ? 'bg-purple-600/40 text-white border-purple-400/60 shadow-[0_0_12px_rgba(113,56,255,0.4)]'
                : 'bg-cyan-950/50 text-cyan-300 border-cyan-500/40 hover:bg-cyan-900/50'
            }`}
            title="Bật/tắt chế độ tự động lọc video Karaoke"
          >
            {karaokeOnly ? <Mic size={12} className="text-purple-300" /> : <Film size={12} className="text-cyan-400" />}
            <span>{karaokeOnly ? 'Lọc Karaoke: BẬT' : 'Không lọc (Tất cả)'}</span>
          </button>
        </div>

        {/* Thẻ gợi ý nhanh */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 no-scrollbar">
          {[
            { label: '🔥 Nhạc trẻ', q: 'karaoke nhạc trẻ' },
            { label: '🌸 Bolero', q: 'karaoke bolero tone nữ' },
            { label: '👩 Tone Nữ', q: 'karaoke tone nữ' },
            { label: '👨 Tone Nam', q: 'karaoke tone nam' },
            { label: '🎸 Remix', q: 'karaoke remix' },
          ].map((tag) => (
            <button
              key={tag.label}
              onClick={() => { setQuery(tag.q); doSearch(tag.q); }}
              className="flex-shrink-0 px-2.5 py-0.5 rounded-lg text-[10px] font-semibold glass text-purple-200 hover:text-white hover:bg-purple-800/40 border border-purple-500/20"
            >
              {tag.label}
            </button>
          ))}
        </div>
      </div>

      {/* Toast thông báo */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[11px] font-bold px-3 py-1.5 flex items-center justify-between shadow-md flex-shrink-0"
          >
            <div className="flex items-center gap-1.5 truncate">
              <CheckCircle2 size={13} />
              <span className="truncate">{toastMessage}</span>
            </div>
            <button onClick={onSwitchToQueue} className="text-white underline text-[10px] ml-2 flex-shrink-0">
              Xem danh sách
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Danh sách bài hát */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {error && (
          <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-1.5">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
        )}

        {results.length === 0 && !isSearching && query && !error && (
          <div className="flex flex-col items-center justify-center h-64 text-center text-gray-400 text-xs px-4">
            <p className="text-purple-300 font-bold mb-1">Không tìm thấy bài hát</p>
            <p className="text-gray-400 text-[11px]">
              Không có kết quả nào cho &ldquo;{query}&rdquo;. Thử tìm từ khóa khác nhé!
            </p>
          </div>
        )}

        {results.length === 0 && !query && (
          <div className="flex flex-col items-center justify-center h-64 text-center px-4">
            <div className="w-11 h-11 rounded-full bg-purple-950/70 border border-purple-500/30 flex items-center justify-center text-xl mb-2.5 shadow-md">
              🔍
            </div>
            <p className="text-purple-200 text-xs font-bold mb-1">Gợi ý bài hát Hot</p>
            <p className="text-gray-400 text-[11px] mb-3">
              Bấm bài hát bên dưới để tìm kiếm nhanh:
            </p>
            <div className="flex flex-wrap justify-center gap-1.5 max-w-[280px]">
              {[
                'Duyên phận',
                'Ai chung tình được mãi',
                'Hoa nở không màu',
                'Cắt đôi nỗi sầu',
                'Nếu là anh',
                'Ngày mai người ta lấy chồng',
              ].map((song) => (
                <button
                  key={song}
                  onClick={() => {
                    setQuery(song);
                    doSearch(song);
                  }}
                  className="px-2.5 py-1 rounded-full bg-black/60 hover:bg-purple-900/60 border border-purple-500/30 text-[11px] font-semibold text-purple-200 hover:text-white transition-all cursor-pointer shadow-sm"
                >
                  🎵 {song}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {results.map((item, i) => {
            const isAdded = addedIds.has(item.videoId) || queue.some((q) => q.videoId === item.videoId);

            return (
              <motion.div
                key={item.videoId}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                onClick={() => handleAddSong(item)}
                className={`flex items-center gap-3 p-2.5 rounded-2xl border transition-all cursor-pointer ${
                  isAdded
                    ? 'bg-purple-900/30 border-purple-500/40 shadow-sm'
                    : 'glass border-purple-900/30 hover:border-purple-500/40 hover:bg-purple-950/40'
                }`}
              >
                {/* Thumbnail */}
                <div className="relative w-16 h-11 sm:w-18 sm:h-12 rounded-xl overflow-hidden flex-shrink-0 bg-black border border-purple-900/30">
                  {item.thumbnail && (
                    <Image src={item.thumbnail} alt={item.title} fill className="object-cover" sizes="72px" />
                  )}
                  {item.duration && (
                    <span className="absolute bottom-0.5 right-0.5 bg-black/85 text-white font-mono text-[9px] px-1 py-0.2 rounded font-bold">
                      {item.duration}
                    </span>
                  )}
                </div>

                {/* Tiêu đề & Ca sĩ */}
                <div className="flex-1 min-w-0 pr-1">
                  <p className="text-white text-xs sm:text-sm font-bold truncate group-hover:text-purple-300 transition-colors">
                    {item.title}
                  </p>
                  <p className="text-purple-400/80 text-[11px] truncate mt-0.5 font-medium">{item.channelTitle}</p>
                </div>

                {/* Thao tác Chọn bài / Ưu tiên / Hát ngay */}
                <div
                  className="flex items-center gap-1.5 flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Nút Chọn bài */}
                  <button
                    onClick={() => handleAddSong(item)}
                    className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
                      isAdded ? 'bg-emerald-600/90 text-white' : 'text-white hover:scale-105 active:scale-95'
                    }`}
                    style={!isAdded ? { background: 'linear-gradient(135deg, #7138FF, #00C8FF)' } : {}}
                    title="Thêm vào danh sách Bài đã chọn"
                  >
                    {isAdded ? <Check size={13} /> : <Plus size={13} />}
                    <span>{isAdded ? 'Đã chọn' : 'Chọn'}</span>
                  </button>

                  {/* Nút Ưu tiên */}
                  <button
                    onClick={() => handlePrioritize(item)}
                    className="p-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 hover:text-white border border-amber-500/30 transition-all shadow-sm hover:scale-105 active:scale-95"
                    title="Ưu tiên bài này hát tiếp theo"
                  >
                    <Zap size={14} className="text-amber-400 fill-amber-400" />
                  </button>

                  {/* Nút Hát ngay */}
                  <button
                    onClick={() => handlePlayNow(item)}
                    className="p-2 rounded-xl bg-purple-950/40 hover:bg-purple-800/50 text-purple-300 hover:text-white border border-purple-500/30 transition-all shadow-sm hover:scale-105 active:scale-95"
                    title="Cắt bài đang hát, phát bài này ngay"
                  >
                    <Play size={14} className="fill-current" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {nextPageToken && (
          <div className="p-2 flex justify-center">
            <button
              onClick={() => doSearch(query, nextPageToken)}
              disabled={isSearching}
              className="px-3 py-1 rounded-full glass text-purple-300 hover:bg-purple-900/40 text-[11px] font-semibold disabled:opacity-50"
            >
              {isSearching ? 'Đang tải thêm...' : 'Xem thêm'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab Danh Sách Bài Đã Chọn (Chuẩn Mockup Image 1) ─────────────
function QueueView({ onSwitchToSearch }: { onSwitchToSearch: () => void }) {
  const {
    queue, currentSong, removeFromQueue, reorderQueue,
    setCurrentSong, setIsPlaying, prioritizeSong, playNext, setQueue,
  } = usePlayerStore();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handlePrioritize = (song: Song) => {
    prioritizeSong(song);
    showToast(`⚡ Đã ưu tiên: ${song.title} (Sẽ phát tiếp theo)`);
  };

  const handlePlayNow = (song: Song) => {
    setCurrentSong(song);
    setIsPlaying(true);
    removeFromQueue(song.id);
    showToast(`▶ Đang phát ngay: ${song.title}`);
  };

  const handleRemove = (song: Song) => {
    removeFromQueue(song.id);
    showToast(`✕ Đã xóa khỏi danh sách: ${song.title}`);
  };

  const handleClearAll = () => {
    if (confirm('Bạn có chắc muốn xóa tất cả bài trong danh sách đã chọn?')) {
      setQueue([]);
      showToast('Đã xóa tất cả bài trong danh sách');
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Toast thông báo trong danh sách phát */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-gradient-to-r from-amber-600 via-purple-600 to-indigo-600 text-white text-[11px] font-bold px-3 py-1.5 flex items-center justify-between shadow-md flex-shrink-0"
          >
            <div className="flex items-center gap-1.5 truncate">
              <CheckCircle2 size={13} />
              <span className="truncate">{toastMessage}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── 1. BÀI ĐANG PHÁT (Highlight tím phát nhạc chuẩn Mockup) ─── */}
      {currentSong ? (
        <div className="p-3 pb-2 flex-shrink-0">
          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-gradient-to-r from-purple-900/70 via-purple-950/70 to-indigo-950/60 border border-purple-500/40 shadow-md">
            {/* Nút Play tròn tím */}
            <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white flex-shrink-0 shadow-[0_0_12px_rgba(113,56,255,0.7)]">
              <Play size={14} className="fill-white ml-0.5" />
            </div>

            {/* Thumbnail */}
            <div className="relative w-14 h-11 rounded-xl overflow-hidden flex-shrink-0 bg-black border border-purple-500/30">
              {currentSong.thumbnail && (
                <Image src={currentSong.thumbnail} alt={currentSong.title} fill className="object-cover" sizes="56px" />
              )}
            </div>

            {/* Tiêu đề & Ca sĩ */}
            <div className="flex-1 min-w-0 pr-1">
              <p className="text-white text-xs sm:text-sm font-bold truncate leading-tight">{currentSong.title}</p>
              <p className="text-purple-300 text-xs truncate mt-0.5">{currentSong.artist}</p>
            </div>

            {/* Equalizer soundwave cột sóng nhạc tím */}
            <div className="flex-shrink-0 pr-1 text-purple-400">
              <WaveformBars count={3} />
            </div>
          </div>
        </div>
      ) : null}

      {/* ─── 2. DANH SÁCH CHỜ TIẾP THEO (Number 2, 3, 4...) ─── */}
      <div className="flex-1 overflow-y-auto px-3 py-1 space-y-1.5">
        {queue.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center p-4">
            <div className="w-12 h-12 rounded-full bg-purple-950/70 flex items-center justify-center text-purple-300 mb-3 border border-purple-500/30 shadow-md">
              <Music2 size={20} />
            </div>
            <p className="text-purple-200 text-xs font-bold">Chưa có bài hát nào chờ</p>
            <p className="text-purple-400/80 text-[11px] mt-1 mb-4">
              Bấm nút bên dưới để chọn thêm bài hát vào danh sách
            </p>
            <button
              onClick={onSwitchToSearch}
              className="px-4 py-2 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-[0_0_15px_rgba(113,56,255,0.5)] transition-all cursor-pointer"
            >
              <Plus size={14} />
              <span>+ Thêm bài hát ngay</span>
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
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.02] hover:bg-purple-900/25 border border-white/5 hover:border-purple-500/30 transition-all group"
                  >
                    {/* Số thứ tự 2., 3., 4. */}
                    <span className="text-xs font-bold text-purple-300/80 w-5 text-center flex-shrink-0">
                      {idx + 2}.
                    </span>

                    {/* Thumbnail */}
                    <div className="relative w-14 h-10 rounded-xl overflow-hidden flex-shrink-0 bg-black border border-purple-900/30">
                      {song.thumbnail && (
                        <Image src={song.thumbnail} alt={song.title} fill className="object-cover" sizes="56px" />
                      )}
                    </div>

                    {/* Tiêu đề & Ca sĩ */}
                    <div className="flex-1 min-w-0 pr-1">
                      <p className="text-white text-xs sm:text-sm font-semibold truncate leading-tight group-hover:text-purple-200 transition-colors">
                        {song.title}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-purple-400/70 text-[11px] truncate max-w-[130px]">{song.artist}</span>
                        {idx === 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black uppercase tracking-wider flex-shrink-0">
                            ⚡ Hát tiếp theo
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Nhóm nút thao tác: Ưu tiên, Hát ngay, Xóa, Grip Drag */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {/* Nút Ưu tiên (Nếu bài ở vị trí 3, 4, 5...) */}
                      {idx > 0 && (
                        <button
                          onClick={() => handlePrioritize(song)}
                          className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 hover:text-white border border-amber-500/40 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95"
                          title="Ưu tiên bài này hát tiếp theo (Vị trí #2)"
                        >
                          <Zap size={11} className="text-amber-400 fill-amber-400" />
                          <span>Ưu tiên</span>
                        </button>
                      )}

                      {/* Nút Hát ngay (Cắt bài hiện tại phát ngay bài này) */}
                      <button
                        onClick={() => handlePlayNow(song)}
                        className="p-1.5 rounded-lg text-purple-300 hover:text-white bg-purple-950/40 hover:bg-purple-800/50 border border-purple-500/20 transition-all cursor-pointer hover:scale-105 active:scale-95"
                        title="Phát bài này ngay lập tức"
                      >
                        <Play size={12} className="fill-current" />
                      </button>

                      {/* Nút Xóa bài */}
                      <button
                        onClick={() => handleRemove(song)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 bg-black/20 hover:bg-red-950/40 border border-white/5 hover:border-red-500/30 transition-all cursor-pointer hover:scale-105 active:scale-95"
                        title="Xóa bài khỏi danh sách"
                      >
                        <X size={12} />
                      </button>

                      {/* Grip Drag icon kéo thả thứ tự */}
                      <div className="drag-handle text-gray-500 hover:text-purple-300 p-1 cursor-grab active:cursor-grabbing" title="Kéo thả để sắp xếp">
                        <GripVertical size={14} />
                      </div>
                    </div>
                  </motion.div>
                </Reorder.Item>
              ))}
            </AnimatePresence>
          </Reorder.Group>
        )}
      </div>

      {/* ─── 3. NÚT "+ THÊM BÀI HÁT" DƯỚI CÙNG CARD CHUẨN MOCKUP ─── */}
      <div className="p-3 border-t border-purple-500/20 bg-purple-950/30 flex-shrink-0">
        <button
          onClick={onSwitchToSearch}
          className="w-full py-2.5 rounded-2xl font-bold text-xs bg-purple-950/60 hover:bg-purple-900/80 text-purple-200 hover:text-white border border-purple-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-98"
        >
          <Plus size={15} className="text-purple-400" />
          <span>Thêm bài hát</span>
        </button>
      </div>
    </div>
  );
}
