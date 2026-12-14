'use client';
import { motion } from 'framer-motion';
import {
  Mic, MicOff, RotateCcw, AlertTriangle, Info, X, Sliders, Volume2, Sparkles, CircleDot,
} from 'lucide-react';
import { useAudioStore, useUIStore } from '@/store';
import { useMicrophone } from '@/hooks/useMicrophone';
import { useRecording } from '@/hooks/useRecording';
import { VUMeter } from './VUMeter';
import { formatDuration, isIOS, isAndroid } from '@/lib/utils';

interface SliderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  color?: string;
  onChange: (v: number) => void;
}

function MixerSlider({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  unit = '%',
  color = '#7138FF',
  onChange,
}: SliderProps) {
  const displayValue = unit === '%' ? Math.round(value * 100) : Math.round(value);
  const percent = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center text-xs">
        <span className="font-semibold text-gray-200 tracking-wide flex items-center gap-1.5">
          {label}
        </span>
        <span
          className="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-black/80 border border-purple-500/30 shadow-inner"
          style={{ color }}
        >
          {displayValue > 0 && unit === 'dB' ? `+${displayValue}` : displayValue}{unit}
        </span>
      </div>

      {/* Thanh trượt rõ nét với nền tương phản cao */}
      <div className="relative flex items-center h-5">
        {/* Rãnh trượt nền tối tương phản cao */}
        <div className="absolute inset-x-0 h-2 rounded-full bg-black/90 border border-purple-500/40 overflow-hidden shadow-inner">
          {/* Dải màu tiến độ phát sáng */}
          <div
            className="h-full rounded-full transition-all duration-75"
            style={{
              width: `${percent}%`,
              background: `linear-gradient(90deg, #7138FF, ${color})`,
              boxShadow: `0 0 10px ${color}`,
            }}
          />
        </div>

        {/* Thẻ input thật để kéo thả mượt mà */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />

        {/* Nút cầm (Thumb) phát sáng tròn nổi bật */}
        <div
          className="absolute w-4 h-4 rounded-full border-2 border-white shadow-[0_0_10px_rgba(255,255,255,0.9)] pointer-events-none -translate-x-1/2 transition-all duration-75"
          style={{
            left: `${percent}%`,
            background: color,
          }}
        />
      </div>
    </div>
  );
}

export function MixerPanel() {
  const { settings, micStatus, inputDevices, updateSettings, resetSettings } = useAudioStore();
  const { setMixerOpen } = useUIStore();
  const { startMic, stopMic, toggleMic } = useMicrophone();
  const { isRecording, recordingTime, toggleRecording, recordings, setPreviewOpen } = useRecording();
  const ios = typeof window !== 'undefined' ? isIOS() : false;
  const android = typeof window !== 'undefined' ? isAndroid() : false;

  return (
    <div
      className="rounded-3xl overflow-hidden flex flex-col select-none border border-purple-500/40 shadow-[0_20px_60px_rgba(0,0,0,0.95),0_0_40px_rgba(113,56,255,0.35)]"
      style={{
        background: 'linear-gradient(180deg, rgba(16, 14, 38, 0.98) 0%, rgba(10, 8, 26, 0.98) 100%)',
        backdropFilter: 'blur(30px)',
      }}
    >
      {/* ─── HEADER ─── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-purple-500/30 bg-purple-950/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shadow">
            <Sliders size={18} />
          </div>
          <div>
            <h3 className="text-white font-bold text-sm tracking-wide">Bảng Mixer Âm Thanh</h3>
            <p className="text-[11px] text-purple-300/70">Cân chỉnh giọng hát & hiệu ứng</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={resetSettings}
            className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-xl bg-purple-900/30 hover:bg-purple-900/60 text-purple-300 hover:text-white border border-purple-500/30 transition-all cursor-pointer"
            title="Đặt lại cài đặt âm thanh mặc định"
          >
            <RotateCcw size={12} />
            <span>Mặc định</span>
          </button>
          <button
            onClick={() => setMixerOpen(false)}
            className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-purple-900/40 transition-colors cursor-pointer"
            title="Đóng bảng Mixer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* ─── BODY (Cuộn mượt mà với thanh cuộn tím) ─── */}
      <div className="p-3.5 sm:p-4 space-y-3.5 overflow-y-auto max-h-[70dvh] [@media(max-height:500px)]:max-h-[calc(100dvh-130px)]">
        {/* KHỐI 1: MICROPHONE & GHI ÂM ĐỘC LẬP */}
        <div className="p-3.5 rounded-2xl bg-black/50 border border-purple-500/20 space-y-2.5 shadow-inner">
          {/* Chức năng 1: Bật/Tắt Micro hát live ra loa */}
          <div className="flex items-center gap-2.5">
            <motion.button
              onClick={toggleMic}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs flex-1 justify-center transition-all cursor-pointer shadow-md ${
                micStatus.isActive
                  ? 'text-white shadow-[0_0_20px_#9d4edd]'
                  : 'bg-purple-950/60 text-purple-300 hover:bg-purple-900/50 border border-purple-500/30'
              }`}
              style={
                micStatus.isActive
                  ? { background: 'linear-gradient(135deg, #7138FF, #9D4EDD)' }
                  : {}
              }
            >
              {micStatus.isActive ? <Mic size={16} /> : <MicOff size={16} />}
              <span>{micStatus.isActive ? 'MICRO ĐANG BẬT' : 'BẬT MICRO ĐỂ HÁT'}</span>
            </motion.button>

            {micStatus.isActive && (
              <div className="flex flex-col items-center gap-1 px-1">
                <VUMeter level={micStatus.inputLevel} isClipping={micStatus.isClipping} vertical />
                {micStatus.isClipping && (
                  <span className="text-[10px] text-red-400 font-black animate-pulse">CLIP</span>
                )}
              </div>
            )}
          </div>

          {/* Chức năng 2: Ghi âm (Hoạt động độc lập với Bật/Tắt Micro) */}
          <div className="flex items-center gap-2">
            <motion.button
              onClick={toggleRecording}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-md ${
                isRecording
                  ? 'bg-red-600 text-white border border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse'
                  : 'bg-red-950/40 text-red-300 hover:text-white hover:bg-red-900/50 border border-red-500/30'
              }`}
              title={isRecording ? 'Dừng ghi âm và xuất file' : 'Ghi âm riêng (không phụ thuộc bật/tắt mic)'}
            >
              <CircleDot size={14} className={isRecording ? 'text-white' : 'text-red-400'} />
              <span>{isRecording ? `Dừng Ghi Âm (${formatDuration(recordingTime)})` : 'Ghi Âm Riêng'}</span>
            </motion.button>

            {recordings.length > 0 && !isRecording && (
              <button
                onClick={() => setPreviewOpen(true)}
                className="px-3 py-2 rounded-xl bg-pink-950/40 hover:bg-pink-900/50 text-pink-300 hover:text-white border border-pink-500/30 text-xs font-bold transition-all cursor-pointer"
                title="Nghe lại các bản thu âm"
              >
                🎙️ {recordings.length}
              </button>
            )}
          </div>

          {/* Lỗi quyền micro */}
          {micStatus.hasPermission === false && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-950/60 border border-red-500/40">
              <AlertTriangle size={14} className="text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-[11px] text-red-200">
                Chưa có quyền micro. Vui lòng cho phép quyền trên trình duyệt.
              </p>
            </div>
          )}

          {/* Thiết bị đầu vào */}
          {inputDevices.length > 1 && (
            <div>
              <label className="text-[11px] font-semibold text-purple-300/80 block mb-1">
                Thiết bị Micro
              </label>
              <select
                value={micStatus.deviceId ?? ''}
                onChange={(e) => { stopMic(); startMic(e.target.value); }}
                className="w-full text-xs rounded-xl px-3 py-2 bg-black/80 border border-purple-500/40 text-white outline-none cursor-pointer"
              >
                {inputDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId} className="bg-[#0e0c22] text-white">
                    {d.label || `Micro ${d.deviceId.slice(0, 8)}`}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* KHỐI 2: ÂM LƯỢNG (VOLUME) */}
        <div className="p-3.5 rounded-2xl bg-black/50 border border-purple-500/20 space-y-3.5 shadow-inner">
          <p className="text-[10px] font-extrabold text-purple-300 uppercase tracking-widest">
            Âm lượng
          </p>
          <MixerSlider
            label="🎤 Âm lượng Micro"
            value={settings.micVolume}
            onChange={(v) => updateSettings({ micVolume: v })}
            color="#7138FF"
          />
          <MixerSlider
            label="🎵 Âm lượng Nhạc Beat"
            value={settings.musicVolume}
            onChange={(v) => updateSettings({ musicVolume: v })}
            color="#00C8FF"
          />
        </div>

        {/* KHỐI 3: HIỆU ỨNG TIẾNG VANG (EFFECTS) */}
        <div className="p-3.5 rounded-2xl bg-black/50 border border-purple-500/20 space-y-3.5 shadow-inner">
          <p className="text-[10px] font-extrabold text-purple-300 uppercase tracking-widest">
            Hiệu ứng Tiếng Vang
          </p>
          <MixerSlider
            label="🔊 Echo (Độ nhại)"
            value={settings.echo}
            onChange={(v) => updateSettings({ echo: v })}
            color="#9D4EDD"
          />
          <MixerSlider
            label="🏛️ Reverb (Không gian phòng)"
            value={settings.reverb}
            onChange={(v) => updateSettings({ reverb: v })}
            color="#FF2D78"
          />
          <MixerSlider
            label="📢 Mic Gain (Độ nhạy thu)"
            value={settings.micGain}
            onChange={(v) => updateSettings({ micGain: v })}
            color="#FFB800"
          />
        </div>

        {/* KHỐI 4: BỘ CÂN BẰNG EQUALIZER */}
        <div className="p-3.5 rounded-2xl bg-black/50 border border-purple-500/20 space-y-3.5 shadow-inner">
          <p className="text-[10px] font-extrabold text-purple-300 uppercase tracking-widest">
            Bộ Cân Bằng (Equalizer)
          </p>
          <MixerSlider
            label="🎸 Bass (Âm trầm)"
            value={settings.bass}
            min={-15} max={15} step={1} unit="dB"
            onChange={(v) => updateSettings({ bass: v })}
            color="#00C8FF"
          />
          <MixerSlider
            label="🎷 Treble (Âm bổng)"
            value={settings.treble}
            min={-15} max={15} step={1} unit="dB"
            onChange={(v) => updateSettings({ treble: v })}
            color="#FF2D78"
          />
          <MixerSlider
            label="🛡️ Noise Gate (Chống ồn)"
            value={settings.noiseGate}
            onChange={(v) => updateSettings({ noiseGate: v })}
            color="#4CAF50"
          />
        </div>

        {/* KHỐI 5: TÍNH NĂNG NÂNG CAO */}
        <div className="p-3.5 rounded-2xl bg-black/50 border border-purple-500/20 space-y-2.5 shadow-inner">
          <p className="text-[10px] font-extrabold text-purple-300 uppercase tracking-widest">
            Lọc tạp âm nâng cao
          </p>
          {[
            { key: 'echoCancellation' as const, label: 'Khử tiếng vang lặp (Echo Cancellation)' },
            { key: 'noiseSuppression' as const, label: 'Khử tiếng ồn gió/quạt (Noise Suppression)' },
            { key: 'autoGainControl' as const, label: 'Tự cân bằng âm lượng (Auto Gain Control)' },
          ].map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between text-xs py-0.5">
              <span className="text-gray-300 font-medium text-[11px]">{label}</span>
              <button
                onClick={() => updateSettings({ [key]: !settings[key] })}
                className={`w-9 h-5 rounded-full transition-all relative cursor-pointer ${
                  settings[key] ? 'bg-purple-600 shadow-[0_0_8px_#7138ff]' : 'bg-gray-800'
                }`}
              >
                <div
                  className="w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-all shadow"
                  style={{ left: settings[key] ? '18px' : '3px' }}
                />
              </button>
            </div>
          ))}
        </div>

        {/* Lời khuyên độ trễ */}
        <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/20 flex items-center gap-2">
          <Sparkles size={14} className="text-cyan-400 flex-shrink-0" />
          <p className="text-[11px] text-purple-200/90 leading-tight">
            Nên dùng loa có dây (cáp AUX/3.5mm) để có độ trễ thấp nhất khi hát karaoke.
          </p>
        </div>
      </div>
    </div>
  );
}
