'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Play, Pause, Download, Trash2, RotateCcw,
  Music, Sparkles, Volume2, Disc3, Check, Clock, FileAudio,
} from 'lucide-react';
import { useRecording } from '@/hooks/useRecording';
import { formatDuration } from '@/lib/utils';
import { RecordingItem } from '@/types';

export function RecordingModal() {
  const {
    isPreviewOpen,
    setPreviewOpen,
    currentRecording,
    recordings,
    downloadRecording,
    deleteRecording,
    setCurrentRecording,
    startRecording,
  } = useRecording();

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isExportingWav, setIsExportingWav] = useState(false);
  const [isExportingWebm, setIsExportingWebm] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  const activeItem = currentRecording || recordings[0] || null;

  // Lắng nghe phím ESC để đóng modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPreviewOpen) {
        setPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPreviewOpen, setPreviewOpen]);

  // Cập nhật duration khi activeItem thay đổi
  useEffect(() => {
    if (activeItem) {
      setDuration(activeItem.duration);
      setCurrentTime(0);
      setIsPlaying(false);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    }
  }, [activeItem]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      if (audioRef.current.duration && !isNaN(audioRef.current.duration)) {
        setDuration(audioRef.current.duration);
      }
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || !audioRef.current || duration === 0) return;
    const rect = progressRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newTime = ratio * duration;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleDownloadWav = async () => {
    if (!activeItem) return;
    setIsExportingWav(true);
    try {
      await downloadRecording(activeItem, 'wav');
    } finally {
      setIsExportingWav(false);
    }
  };

  const handleDownloadWebm = async () => {
    if (!activeItem) return;
    setIsExportingWebm(true);
    try {
      await downloadRecording(activeItem, 'webm');
    } finally {
      setIsExportingWebm(false);
    }
  };

  const handleRecordAgain = () => {
    setPreviewOpen(false);
    if (audioRef.current) audioRef.current.pause();
    setTimeout(() => {
      startRecording();
    }, 300);
  };

  if (!isPreviewOpen || !activeItem) return null;

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Outclick Backdrop: Bấm bên ngoài là tắt modal, hoàn toàn trong suốt không làm mờ màn hình hát */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setPreviewOpen(false)}
          className="absolute inset-0 bg-transparent cursor-pointer"
        />

        {/* Modal Dialog */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg bg-[#0e071e]/95 border border-purple-500/40 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[0_0_60px_rgba(113,56,255,0.45)] backdrop-blur-2xl z-10 overflow-y-auto max-h-[90vh] flex flex-col gap-4 sm:gap-5"
        >
          {/* Audio Tag Ẩn */}
          <audio
            ref={audioRef}
            src={activeItem.url}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleAudioEnded}
          />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-purple-500/20 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center shadow-[0_0_20px_rgba(236,72,153,0.5)]">
                <FileAudio size={20} className="text-white animate-pulse" />
              </div>
              <div>
                <h3 className="text-white font-bold text-base flex items-center gap-2">
                  <span>Bản Thu Âm Karaoke VIP</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-pink-500/20 text-pink-300 border border-pink-500/40">
                    Studio Effect
                  </span>
                </h3>
                <p className="text-purple-300/70 text-xs mt-0.5">
                  Đã thu hoàn tất với hiệu ứng Echo & Reverb phòng VIP
                </p>
              </div>
            </div>

            {/* Nút Đóng [X] */}
            <button
              onClick={() => setPreviewOpen(false)}
              className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Đóng (ESC)"
            >
              <X size={18} />
            </button>
          </div>

          {/* Thẻ Thông Tin Bài Hát Đã Thu */}
          <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/30 flex items-center gap-4">
            {activeItem.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeItem.thumbnail}
                alt={activeItem.songTitle}
                className="w-14 h-14 rounded-xl object-cover border border-purple-400/30 shadow-md flex-shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-purple-900/60 border border-purple-400/30 flex items-center justify-center flex-shrink-0">
                <Music size={24} className="text-purple-300" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h4 className="text-white font-bold text-sm truncate" title={activeItem.songTitle}>
                {activeItem.songTitle}
              </h4>
              <p className="text-purple-300 text-xs truncate mt-0.5">{activeItem.artist}</p>
              <div className="flex items-center gap-3 text-[11px] text-gray-400 mt-2 font-mono">
                <span className="flex items-center gap-1">
                  <Clock size={11} className="text-cyan-400" />
                  {formatDuration(activeItem.duration)}
                </span>
                <span>•</span>
                <span className="text-purple-300">{activeItem.fileSize}</span>
              </div>
            </div>
          </div>

          {/* Mini Audio Player & Waveform Slider */}
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-black/50 border border-white/10 shadow-inner">
            <div className="flex items-center gap-4">
              {/* Nút Play / Pause */}
              <button
                onClick={togglePlay}
                className="w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-[0_0_20px_rgba(113,56,255,0.6)] flex-shrink-0 active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #7138FF, #00C8FF)',
                }}
                title={isPlaying ? 'Tạm dừng nghe lại' : 'Nghe lại bản thu'}
              >
                {isPlaying ? (
                  <Pause size={18} className="text-white fill-white" />
                ) : (
                  <Play size={18} className="text-white fill-white ml-0.5" />
                )}
              </button>

              {/* Thanh tua & Giả lập sóng âm */}
              <div className="flex-1 flex flex-col gap-2">
                <div
                  ref={progressRef}
                  onClick={handleSeek}
                  className="h-3 bg-purple-950/80 rounded-full cursor-pointer relative overflow-hidden border border-purple-500/20 group hover:h-3.5 transition-all"
                  title="Nhấn để tua bài hát"
                >
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${progressPercent}%`,
                      background: 'linear-gradient(90deg, #7138FF, #00C8FF)',
                      boxShadow: '0 0 10px rgba(0, 200, 255, 0.7)',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-purple-300/80">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Nút Xuất File & Tải Về */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            {/* Tải WAV Lossless */}
            <button
              onClick={handleDownloadWav}
              disabled={isExportingWav}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-white font-bold text-xs transition-all hover:scale-[1.02] active:scale-95 cursor-pointer shadow-lg disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                boxShadow: '0 0 25px rgba(236,72,153,0.4)',
              }}
              title="Tải file WAV chất lượng cao nhất, tương thích Zalo, iPhone, PC"
            >
              <Download size={15} />
              <span>{isExportingWav ? 'Đang xuất WAV...' : 'Tải File (.WAV)'}</span>
            </button>

            {/* Tải WebM nhẹ */}
            <button
              onClick={handleDownloadWebm}
              disabled={isExportingWebm}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-purple-200 hover:text-white font-bold text-xs bg-purple-900/40 hover:bg-purple-900/60 border border-purple-500/40 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer shadow-md disabled:opacity-60"
              title="Tải file WebM dung lượng nhẹ"
            >
              <Download size={15} />
              <span>{isExportingWebm ? 'Đang xuất...' : 'Tải Bản Nhẹ (.WEBM)'}</span>
            </button>
          </div>

          {/* Footer: Thu lại & Lịch sử trong phiên */}
          <div className="flex items-center justify-between pt-2 border-t border-purple-500/20 text-xs">
            <button
              onClick={handleRecordAgain}
              className="flex items-center gap-1.5 text-purple-300 hover:text-pink-300 font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>Thu Lại Lượt Mới</span>
            </button>

            {recordings.length > 1 && (
              <span className="text-[11px] text-gray-400">
                Đã lưu {recordings.length} bản thu trong phiên
              </span>
            )}
          </div>

          {/* Danh sách các lần thu trước (nếu có từ 2 bản trở lên) */}
          {recordings.length > 1 && (
            <div className="mt-1 flex flex-col gap-1.5 max-h-32 overflow-y-auto pr-1">
              <span className="text-[11px] font-bold text-purple-300/80 uppercase tracking-wider">
                Các bản thu trước đó:
              </span>
              {recordings.map((rec) => {
                const isSelected = rec.id === activeItem.id;
                return (
                  <div
                    key={rec.id}
                    onClick={() => setCurrentRecording(rec)}
                    className={`flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-purple-600/30 border border-purple-500/50 text-white'
                        : 'bg-black/30 hover:bg-purple-950/40 text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Disc3 size={13} className={isSelected ? 'text-pink-400' : 'text-purple-400'} />
                      <span className="truncate">{rec.songTitle}</span>
                      <span className="text-[10px] text-gray-500 font-mono">({formatDuration(rec.duration)})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadRecording(rec, 'wav');
                        }}
                        className="p-1 text-purple-300 hover:text-white"
                        title="Tải về"
                      >
                        <Download size={13} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteRecording(rec.id);
                        }}
                        className="p-1 text-red-400 hover:text-red-300"
                        title="Xóa"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
