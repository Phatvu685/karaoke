'use client';
import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, X, Plus, Loader2, AlertCircle, Play,
  Zap, Check, ListMusic, CheckCircle2, ChevronDown, ChevronUp,
  Minimize2, Maximize2, QrCode, Smartphone, Mic, Film,
} from 'lucide-react';
import Image from 'next/image';
import { useSearchStore, usePlayerStore, useUIStore } from '@/store';
import { YouTubeSearchResult, PaginatedResponse, Song } from '@/types';
import { debounce } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';

export function SearchModal() {
  const { setSearchOpen, setQueueOpen } = useUIStore();
  const {
    query, results, isSearching, error, nextPageToken, karaokeOnly,
    setQuery, setResults, appendResults, setSearching, setError, clearResults, setKaraokeOnly,
  } = useSearchStore();
  const {
    addToQueue, prioritizeSong, currentSong, setCurrentSong, setIsPlaying, queue,
  } = usePlayerStore();

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [isMinimized, setIsMinimized] = useState(false);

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

  // 1. Thêm vào danh sách Bài đã chọn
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

    if (!currentSong) {
      setCurrentSong(song);
      setIsPlaying(true);
      showToast(`▶ Đang phát: ${item.title}`);
    } else {
      addToQueue(song);
      const newPos = queue.length + 1;
      showToast(`✓ Đã thêm vào bài đã chọn (#${newPos})`);
    }

    setAddedIds((prev) => new Set([...prev, item.videoId]));
  };

  // 2. Ưu tiên (Hát ngay tiếp theo)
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

    if (!currentSong) {
      setCurrentSong(song);
      setIsPlaying(true);
      showToast(`▶ Đang phát: ${item.title}`);
    } else {
      prioritizeSong(song);
      showToast(`⚡ Đã ưu tiên: ${item.title} (Sẽ phát tiếp theo)`);
    }

    setAddedIds((prev) => new Set([...prev, item.videoId]));
  };

  // 3. Cắt bài hát ngay lập tức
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
    showToast(`▶ Đang phát: ${item.title}`);
  };

  return (
    <>
      {/* 
        THIẾT KẾ DẠNG BẢNG ĐÁY (BOTTOM SHEET KHÔNG CHE MÀN HÌNH TV):
        Toàn bộ màn hình TV phía trên sáng rõ 100%, lời bài hát chạy bình thường!
        Người hát vẫn đọc lời thoải mái, người chọn bài thao tác ở nửa dưới!
      */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        className={`fixed left-0 right-0 z-40 bg-[#0c0c1ef5] backdrop-blur-2xl border-t border-purple-500/40 shadow-[0_-15px_50px_rgba(0,0,0,0.85)] flex flex-col transition-all duration-300 select-none ${
          isMinimized
            ? 'bottom-16 h-14'
            : 'bottom-16 h-[40vh] md:h-[42vh] max-h-[420px]'
        }`}
      >
        {/* Thanh điều khiển trên cùng của Bottom Sheet */}
        <div className="h-12 px-3 md:px-6 flex items-center justify-between border-b border-purple-900/40 bg-purple-950/40 flex-shrink-0">
          {/* Ô tìm kiếm gọn gàng */}
          <div className="flex items-center gap-2 flex-1 max-w-xl px-3 py-1.5 rounded-full bg-purple-950/80 border border-purple-500/30">
            <Search size={16} className="text-purple-400 flex-shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Gõ tên bài hát để chọn bài..."
              className="flex-1 bg-transparent text-white placeholder-gray-400 outline-none text-xs md:text-sm font-medium"
              autoFocus={!isMinimized}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setIsMinimized(false);
                  doSearch(query);
                }
              }}
              onFocus={() => setIsMinimized(false)}
            />
            {isSearching ? (
              <Loader2 size={14} className="text-purple-400 animate-spin flex-shrink-0" />
            ) : query ? (
              <button onClick={() => { setQuery(''); clearResults(); }} className="text-gray-400 hover:text-white">
                <X size={13} />
              </button>
            ) : null}
          </div>

          {/* Các nút thao tác góc phải */}
          <div className="flex items-center gap-1.5 sm:gap-2 ml-2 flex-shrink-0">
            {/* Nút Bật/Tắt lọc Karaoke */}
            <button
              type="button"
              onClick={handleToggleKaraokeFilter}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                karaokeOnly
                  ? 'bg-purple-600/40 text-white border-purple-400/60 shadow-[0_0_10px_rgba(113,56,255,0.4)]'
                  : 'bg-cyan-950/50 text-cyan-300 border-cyan-500/40 hover:bg-cyan-900/50'
              }`}
              title="Bật/tắt chế độ lọc video Karaoke"
            >
              {karaokeOnly ? <Mic size={12} className="text-purple-300" /> : <Film size={12} className="text-cyan-400" />}
              <span className="hidden sm:inline">{karaokeOnly ? 'Lọc Karaoke' : 'Tất cả Video'}</span>
            </button>

            {/* Nút Xem Bài đã chọn */}
            <button
              onClick={() => { setSearchOpen(false); setQueueOpen(true); }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm transition-all hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #FF2D78, #9D4EDD)' }}
              title="Mở danh sách bài đã chọn"
            >
              <ListMusic size={13} />
              <span className="hidden sm:inline">Bài đã chọn</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white text-purple-950 text-[10px] font-extrabold">
                {queue.length}
              </span>
            </button>

            {/* Nút Thu nhỏ / Phóng to bảng tìm kiếm */}
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1.5 rounded-lg text-purple-300 hover:text-white hover:bg-purple-900/40 transition-colors"
              title={isMinimized ? 'Mở rộng danh sách bài hát' : 'Thu nhỏ thanh tìm kiếm'}
            >
              {isMinimized ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {/* Nút Đóng hoàn toàn */}
            <button
              onClick={() => setSearchOpen(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-purple-900/40 transition-colors"
              title="Đóng bảng tìm kiếm"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Nội dung kết quả tìm kiếm (ẩn khi thu nhỏ) */}
        {!isMinimized && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Toast thông báo thêm bài */}
            <AnimatePresence>
              {toastMessage && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold px-3 py-1.5 flex items-center justify-center gap-1.5 shadow-md flex-shrink-0 overflow-hidden"
                >
                  <CheckCircle2 size={14} />
                  <span>{toastMessage}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Thẻ gợi ý thể loại */}
            <div className="px-4 py-2 border-b border-purple-900/20 flex items-center gap-2 overflow-x-auto no-scrollbar flex-shrink-0">
              <span className="text-[11px] text-gray-400 font-semibold flex-shrink-0">Gợi ý nhanh:</span>
              {[
                { label: '🔥 Nhạc trẻ remix', q: 'karaoke nhạc trẻ remix' },
                { label: '🌸 Bolero trữ tình', q: 'karaoke bolero tone nữ' },
                { label: '👩 Tone Nữ', q: 'karaoke tone nữ' },
                { label: '👨 Tone Nam', q: 'karaoke tone nam' },
                { label: '🎸 Remix sôi động', q: 'karaoke remix bass' },
              ].map((tag) => (
                <button
                  key={tag.label}
                  onClick={() => { setQuery(tag.q); doSearch(tag.q); }}
                  className="flex-shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium glass text-purple-200 hover:text-white hover:bg-purple-800/40 border border-purple-500/20 transition-all cursor-pointer"
                >
                  {tag.label}
                </button>
              ))}
            </div>

            {/* Danh sách kết quả dạng lưới ngang hoặc danh sách cuộn */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              {results.length === 0 && !isSearching && query && !error && (
                <div className="p-6 text-center text-gray-400 text-xs">
                  Không tìm thấy bài hát karaoke cho &ldquo;{query}&rdquo;
                </div>
              )}

              {/* Lưới bài hát gọn gàng (2 cột trên màn hình rộng) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <AnimatePresence>
                  {results.map((item, i) => {
                    const isAdded = addedIds.has(item.videoId) || queue.some((q) => q.videoId === item.videoId);

                    return (
                      <motion.div
                        key={item.videoId}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.02 }}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all ${
                          isAdded
                            ? 'bg-purple-900/30 border-purple-500/40'
                            : 'glass border-purple-900/30 hover:border-purple-500/40 hover:bg-purple-950/40'
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="relative w-16 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-black">
                          {item.thumbnail && (
                            <Image
                              src={item.thumbnail}
                              alt={item.title}
                              fill
                              className="object-cover"
                              sizes="64px"
                            />
                          )}
                          {item.duration && (
                            <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-white font-mono text-[9px] px-1 rounded">
                              {item.duration}
                            </span>
                          )}
                        </div>

                        {/* Tiêu đề & Ca sĩ */}
                        <div className="flex-1 min-w-0 pr-1">
                          <p className="text-white text-xs font-bold truncate group-hover:text-purple-300 transition-colors">
                            {item.title}
                          </p>
                          <p className="text-purple-400/80 text-[10px] truncate mt-0.5">
                            {item.channelTitle}
                          </p>
                        </div>

                        {/* Nút bấm Chọn bài / Ưu tiên / Hát ngay */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {/* Nút Chọn bài */}
                          <button
                            onClick={() => handleAddSong(item)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all shadow-sm ${
                              isAdded
                                ? 'bg-emerald-600/80 text-white'
                                : 'text-white hover:scale-105 active:scale-95'
                            }`}
                            style={
                              !isAdded
                                ? { background: 'linear-gradient(135deg, #7138FF, #00C8FF)' }
                                : {}
                            }
                            title="Thêm vào danh sách Bài đã chọn"
                          >
                            {isAdded ? <Check size={12} /> : <Plus size={12} />}
                            <span>{isAdded ? 'Đã chọn' : 'Chọn bài'}</span>
                          </button>

                          {/* Nút Ưu tiên */}
                          <button
                            onClick={() => handlePrioritize(item)}
                            className="p-1.5 rounded-lg glass text-amber-300 hover:text-white hover:bg-amber-600/30 border border-amber-500/30 transition-all"
                            title="Ưu tiên bài này hát ngay sau bài hiện tại"
                          >
                            <Zap size={13} className="text-amber-400" />
                          </button>

                          {/* Nút Hát ngay */}
                          <button
                            onClick={() => handlePlayNow(item)}
                            className="p-1.5 rounded-lg glass text-purple-300 hover:text-white hover:bg-purple-800/40 transition-colors"
                            title="Cắt bài đang hát, phát bài này ngay"
                          >
                            <Play size={13} />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              {/* Load more */}
              {nextPageToken && (
                <div className="p-2 flex justify-center">
                  <button
                    onClick={() => doSearch(query, nextPageToken)}
                    disabled={isSearching}
                    className="px-4 py-1.5 rounded-full glass text-purple-300 hover:bg-purple-900/40 text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {isSearching ? 'Đang tải thêm...' : 'Xem thêm bài'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}
