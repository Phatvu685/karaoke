'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Smartphone, QrCode, Copy, Check, Sparkles } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface PhoneRemoteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PhoneRemoteModal({ isOpen, onClose }: PhoneRemoteModalProps) {
  const [remoteUrl, setRemoteUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Use local network IP if accessible, otherwise current origin
      setRemoteUrl(window.location.origin);
    }
  }, []);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(remoteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop trong suốt không làm mờ màn hình hát */}
      <div className="absolute inset-0 bg-transparent cursor-pointer" onClick={onClose} />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-sm bg-[#0e071e]/95 rounded-3xl p-6 z-10 flex flex-col items-center text-center shadow-[0_0_50px_rgba(113,56,255,0.45)] border border-purple-500/40 backdrop-blur-2xl"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white"
        >
          <X size={18} />
        </button>

        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center text-white mb-3 shadow-[0_0_20px_rgba(255,45,120,0.5)]">
          <Smartphone size={24} />
        </div>

        <h3 className="text-white font-bold text-base md:text-lg neon-text-purple">
          Chọn Bài Bằng Điện Thoại
        </h3>
        <p className="text-purple-300/80 text-xs mt-1 mb-4">
          Chuẩn phong cách Okara: Quét mã để biến điện thoại thành remote chọn bài mà không làm che màn hình TV!
        </p>

        {/* Khung Mã QR Code */}
        <div className="p-3 bg-white rounded-2xl shadow-xl flex items-center justify-center mb-4">
          {remoteUrl ? (
            <QRCodeSVG
              value={remoteUrl}
              size={180}
              level="M"
              includeMargin={false}
            />
          ) : (
            <div className="w-44 h-44 flex items-center justify-center text-gray-400 text-xs">
              Đang tạo mã QR...
            </div>
          )}
        </div>

        {/* Đường link sao chép */}
        <div className="w-full flex items-center gap-1.5 p-2 rounded-xl bg-purple-950/70 border border-purple-500/30 text-xs mb-3">
          <span className="text-purple-300 font-mono flex-1 truncate text-left px-1">
            {remoteUrl}
          </span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600/60 text-white font-medium hover:bg-purple-600 transition-colors"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Đã chép' : 'Chép'}</span>
          </button>
        </div>

        <p className="text-[11px] text-gray-400">
          💡 Điện thoại chỉ cần kết nối cùng mạng Wi-Fi là có thể bấm chọn bài, ưu tiên bài từ xa!
        </p>
      </motion.div>
    </div>
  );
}
