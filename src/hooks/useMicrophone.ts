'use client';
import { useCallback, useEffect, useRef } from 'react';
import { audioService, AudioService } from '@/services/audio.service';
import { useAudioStore } from '@/store';
import { isIOS } from '@/lib/utils';

export function useMicrophone() {
  const {
    settings, micStatus, setMicStatus,
    setInputDevices, setOutputDevices, updateSettings,
  } = useAudioStore();
  const levelInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const startLevelMeter = useCallback(() => {
    if (levelInterval.current) clearInterval(levelInterval.current);
    levelInterval.current = setInterval(() => {
      const level = audioService.getInputLevel();
      const clipping = audioService.isClipping();
      setMicStatus({ inputLevel: level, isClipping: clipping });
    }, 50);
  }, [setMicStatus]);

  const stopLevelMeter = useCallback(() => {
    if (levelInterval.current) {
      clearInterval(levelInterval.current);
      levelInterval.current = null;
    }
    setMicStatus({ inputLevel: 0, isClipping: false });
  }, [setMicStatus]);

  const startMic = useCallback(async (deviceId?: string) => {
    try {
      setMicStatus({ hasPermission: null });
      await audioService.enableMicMonitoring(deviceId ?? micStatus.deviceId);
      audioService.updateSettings(settings);

      // Enumerate devices after permission granted
      const [inputs, outputs] = await Promise.all([
        AudioService.getInputDevices(),
        AudioService.getOutputDevices(),
      ]);
      setInputDevices(inputs);
      setOutputDevices(outputs);

      setMicStatus({ isActive: true, hasPermission: true, deviceId: deviceId ?? micStatus.deviceId });
      startLevelMeter();

      if (isIOS()) {
        console.info('[Mic] iOS: Giọng hát phát qua loa được chọn trong cài đặt hệ thống.');
      }
    } catch (err: unknown) {
      const e = err as Error;
      if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
        setMicStatus({ isActive: false, hasPermission: false });
      } else {
        setMicStatus({ isActive: false, hasPermission: false });
        console.error('[Mic] Error:', e.message);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, micStatus.deviceId]);

  const stopMic = useCallback(async () => {
    stopLevelMeter();
    await audioService.disableMicMonitoring();
    setMicStatus({ isActive: false, inputLevel: 0, isClipping: false });
  }, [stopLevelMeter, setMicStatus]);

  const toggleMic = useCallback(async () => {
    if (micStatus.isActive) await stopMic();
    else await startMic();
  }, [micStatus.isActive, startMic, stopMic]);

  // Sync settings to audio service when active
  useEffect(() => {
    if (micStatus.isActive) audioService.updateSettings(settings);
  }, [settings, micStatus.isActive]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { stopLevelMeter(); };
  }, [stopLevelMeter]);

  return {
    micStatus,
    settings,
    startMic,
    stopMic,
    toggleMic,
    updateSettings,
  };
}
