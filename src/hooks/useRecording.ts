'use client';
import { useCallback, useRef, useEffect } from 'react';
import { useRecordingStore, usePlayerStore, useAudioStore } from '@/store';
import { audioService } from '@/services/audio.service';
import { convertBlobToWav } from '@/lib/wavEncoder';
import { RecordingItem } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export function useRecording() {
  const {
    isRecording,
    recordingTime,
    currentRecording,
    recordings,
    isPreviewOpen,
    setIsRecording,
    setRecordingTime,
    setCurrentRecording,
    addRecording,
    deleteRecording,
    setPreviewOpen,
  } = useRecordingStore();

  const { currentSong } = usePlayerStore();
  const { micStatus, setMicStatus, settings } = useAudioStore();

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const songInfoRef = useRef<{ title: string; artist: string; thumbnail?: string }>({
    title: 'Bản thu ngẫu hứng',
    artist: 'Ca sĩ phòng VIP',
  });

  // Cập nhật thông tin bài hát đang thu
  useEffect(() => {
    if (currentSong) {
      songInfoRef.current = {
        title: currentSong.title,
        artist: currentSong.artist,
        thumbnail: currentSong.thumbnail,
      };
    }
  }, [currentSong]);

  // Bắt đầu thu âm (hoạt động độc lập với bật/tắt mic phát ra loa)
  const startRecording = useCallback(async () => {
    try {
      // Khởi tạo luồng thu âm riêng, KHÔNG tự ý bật mic phát ra loa nếu mic đang tắt
      const stream = await audioService.enableRecording(micStatus.deviceId);
      audioService.updateSettings(settings);
      setMicStatus({ hasPermission: true });

      if (!stream) {
        throw new Error('Không thể khởi tạo luồng âm thanh để ghi âm');
      }

      // 2. Chọn định dạng MIME tối ưu nhất của trình duyệt
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const selectedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      const recorder = new MediaRecorder(stream, selectedMime ? { mimeType: selectedMime } : undefined);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const rawBlob = new Blob(chunksRef.current, { type: selectedMime || 'audio/webm' });
        const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));

        // Format file size
        const sizeKb = rawBlob.size / 1024;
        const sizeStr = sizeKb >= 1024
          ? `${(sizeKb / 1024).toFixed(1)} MB`
          : `${Math.round(sizeKb)} KB`;

        const newRec: RecordingItem = {
          id: uuidv4(),
          songTitle: songInfoRef.current.title,
          artist: songInfoRef.current.artist,
          thumbnail: songInfoRef.current.thumbnail,
          duration: elapsed,
          blob: rawBlob,
          url: URL.createObjectURL(rawBlob),
          createdAt: new Date(),
          fileSize: sizeStr,
        };

        addRecording(newRec);
        await audioService.disableRecording();
      };

      // Bắt đầu ghi và lưu từng lát cắt 1000ms
      recorder.start(1000);
      startTimeRef.current = Date.now();
      setIsRecording(true);
      setRecordingTime(0);

      // Đếm thời gian thu âm
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = setInterval(() => {
        const sec = Math.round((Date.now() - startTimeRef.current) / 1000);
        setRecordingTime(sec);
      }, 1000);
    } catch (err) {
      console.error('[Recording] Failed to start recording:', err);
      await audioService.disableRecording();
      setMicStatus({ hasPermission: false });
      setIsRecording(false);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
  }, [micStatus.deviceId, setMicStatus, settings, setIsRecording, setRecordingTime, addRecording]);

  // Dừng thu âm
  const stopRecording = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      void audioService.disableRecording();
    }
    setIsRecording(false);
  }, [setIsRecording]);

  // Bật/tắt thu âm nhanh
  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  // Xuất file tải về máy (WAV lossless hoặc WebM nhẹ)
  const downloadRecording = useCallback(
    async (item: RecordingItem, format: 'wav' | 'webm' = 'wav') => {
      try {
        let downloadBlob = item.blob;
        let ext = 'webm';

        if (format === 'wav') {
          // Chuyển sang chuẩn WAV tương thích mọi thiết bị
          downloadBlob = await convertBlobToWav(item.blob);
          ext = 'wav';
        }

        const dateStr = new Date(item.createdAt).toISOString().slice(0, 10).replace(/-/g, '');
        const cleanTitle = (item.songTitle || 'Thu-Am')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .slice(0, 40);

        const filename = `[KaraokeVIP]_${cleanTitle}_${dateStr}.${ext}`;
        const url = URL.createObjectURL(downloadBlob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error('[Recording] Error downloading:', err);
        // Fallback: Tải file blob gốc
        const a = document.createElement('a');
        a.href = item.url;
        a.download = `[KaraokeVIP]_${item.songTitle || 'Thu-Am'}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    },
    []
  );

  // Dọn dẹp khi unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  return {
    isRecording,
    recordingTime,
    currentRecording,
    recordings,
    isPreviewOpen,
    startRecording,
    stopRecording,
    toggleRecording,
    downloadRecording,
    deleteRecording,
    setCurrentRecording,
    setPreviewOpen,
  };
}
