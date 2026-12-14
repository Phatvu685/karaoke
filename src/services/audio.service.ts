// ============================================================
// Audio Service – Web Audio API graph for microphone karaoke
// ============================================================
// Architecture:
//  Mic Input
//  → MediaStreamSource
//  → Noise Gate (manual GainNode + AnalyserNode)
//  → EQ (Bass BiquadFilter + Treble BiquadFilter)
//  → Compressor (DynamicsCompressorNode)
//  → Echo (DelayNode + feedback GainNode)
//  → Reverb (ConvolverNode)
//  → Mic Gain (GainNode)
//  → Destination (default audio output)
// ============================================================

import { AudioSettings, DEFAULT_AUDIO_SETTINGS } from '@/types';
import { clamp } from '@/lib/utils';

export class AudioService {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;

  // Nodes
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private trebleFilter: BiquadFilterNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private echoDelayNode: DelayNode | null = null;
  private echoFeedbackNode: GainNode | null = null;
  private echoWetNode: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWetNode: GainNode | null = null;
  private reverbDryNode: GainNode | null = null;
  private micGainNode: GainNode | null = null;
  private monitorGainNode: GainNode | null = null;
  private noiseGateGain: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;

  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private noiseGateInterval: ReturnType<typeof setInterval> | null = null;
  private levelAnalyser: AnalyserNode | null = null;
  private levelBuffer: Float32Array = new Float32Array(0) as Float32Array<ArrayBuffer>;
  private _isMicMonitoring = false;
  private _isRecordingActive = false;
  private currentDeviceId: string | undefined = undefined;

  get isActive(): boolean {
    return this.ctx !== null && this.ctx.state !== 'closed';
  }

  get isMicMonitoring(): boolean {
    return this._isMicMonitoring;
  }

  get isRecordingActive(): boolean {
    return this._isRecordingActive;
  }

  get audioContext(): AudioContext | null {
    return this.ctx;
  }

  // ─── Initialise ──────────────────────────────────────────
  async init(deviceId?: string): Promise<void> {
    const keepMonitoring = this._isMicMonitoring;
    const keepRecording = this._isRecordingActive;
    await this.dispose();
    this._isMicMonitoring = keepMonitoring;
    this._isRecordingActive = keepRecording;
    this.currentDeviceId = deviceId;

    const constraints: MediaStreamConstraints = {
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        echoCancellation: this.settings.echoCancellation,
        noiseSuppression: this.settings.noiseSuppression,
        autoGainControl: this.settings.autoGainControl,
        sampleRate: 48000,
        channelCount: 1,
      },
      video: false,
    };

    this.stream = await navigator.mediaDevices.getUserMedia(constraints);

    // Use low-latency context
    this.ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: 48000 });
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.buildGraph();
    this.applyAllSettings();
    this.startNoiseGate();
  }

  // ─── Build audio node graph ───────────────────────────────
  private buildGraph(): void {
    if (!this.ctx || !this.stream) return;
    const ctx = this.ctx;

    this.sourceNode = ctx.createMediaStreamSource(this.stream);

    // Noise gate (simple gain toggling via analyser)
    this.analyserNode = ctx.createAnalyser();
    this.analyserNode.fftSize = 1024;
    this.analyserNode.smoothingTimeConstant = 0.3;

    this.noiseGateGain = ctx.createGain();
    this.noiseGateGain.gain.value = 1;

    // EQ
    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 200;
    this.bassFilter.gain.value = 0;

    this.trebleFilter = ctx.createBiquadFilter();
    this.trebleFilter.type = 'highshelf';
    this.trebleFilter.frequency.value = 4000;
    this.trebleFilter.gain.value = 0;

    // Compressor
    this.compressorNode = ctx.createDynamicsCompressor();
    this.compressorNode.threshold.value = -24;
    this.compressorNode.knee.value = 10;
    this.compressorNode.ratio.value = 4;
    this.compressorNode.attack.value = 0.005;
    this.compressorNode.release.value = 0.1;

    // Echo (delay with feedback)
    this.echoDelayNode = ctx.createDelay(2.0);
    this.echoDelayNode.delayTime.value = 0.3;
    this.echoFeedbackNode = ctx.createGain();
    this.echoFeedbackNode.gain.value = 0;
    this.echoWetNode = ctx.createGain();
    this.echoWetNode.gain.value = 0;

    // Reverb
    this.reverbNode = ctx.createConvolver();
    this.reverbWetNode = ctx.createGain();
    this.reverbWetNode.gain.value = 0;
    this.reverbDryNode = ctx.createGain();
    this.reverbDryNode.gain.value = 1;

    // Load impulse response for reverb
    this.loadImpulseResponse(ctx);

    // Mic gain (output)
    this.micGainNode = ctx.createGain();
    this.micGainNode.gain.value = this.settings.micVolume;

    // Separate speaker monitor gain so Mic On/Off and Recording work independently
    this.monitorGainNode = ctx.createGain();
    this.monitorGainNode.gain.value = this._isMicMonitoring ? 1 : 0;

    // Record stream destination (thu âm giọng hát kèm trọn bộ hiệu ứng Reverb/Echo/EQ/Compressor)
    this.recordDest = ctx.createMediaStreamDestination();
    this.micGainNode.connect(this.recordDest);

    // Level analyser (for VU meter)
    this.levelAnalyser = ctx.createAnalyser();
    this.levelAnalyser.fftSize = 512;
    this.levelBuffer = new Float32Array(this.levelAnalyser.fftSize) as Float32Array<ArrayBuffer>;

    // ─── Wire nodes ──────────────────────────────────────────
    // source → analyser → noiseGate → bass → treble → compressor
    this.sourceNode.connect(this.analyserNode);
    this.analyserNode.connect(this.noiseGateGain);
    this.noiseGateGain.connect(this.bassFilter);
    this.bassFilter.connect(this.trebleFilter);
    this.trebleFilter.connect(this.compressorNode);

    // compressor → dry path → micGain
    this.compressorNode.connect(this.reverbDryNode);
    this.reverbDryNode.connect(this.micGainNode);

    // compressor → reverb → reverbWet → micGain
    this.compressorNode.connect(this.reverbNode);
    this.reverbNode.connect(this.reverbWetNode);
    this.reverbWetNode.connect(this.micGainNode);

    // compressor → echo feedback loop
    this.compressorNode.connect(this.echoWetNode);
    this.echoWetNode.connect(this.echoDelayNode);
    this.echoDelayNode.connect(this.echoFeedbackNode);
    this.echoFeedbackNode.connect(this.echoDelayNode);
    this.echoDelayNode.connect(this.micGainNode);

    // micGain → levelAnalyser & monitorGain → destination
    this.micGainNode.connect(this.levelAnalyser);
    this.micGainNode.connect(this.monitorGainNode);
    this.monitorGainNode.connect(ctx.destination);
  }

  // ─── Independent Mic Monitoring vs Recording Controls ─────
  async enableMicMonitoring(deviceId?: string): Promise<void> {
    if (!this.isActive || (deviceId !== undefined && deviceId !== this.currentDeviceId)) {
      this._isMicMonitoring = true;
      await this.init(deviceId ?? this.currentDeviceId);
    } else {
      this._isMicMonitoring = true;
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      if (this.monitorGainNode && this.ctx) {
        this.monitorGainNode.gain.setTargetAtTime(1, this.ctx.currentTime, 0.02);
      }
    }
  }

  async disableMicMonitoring(): Promise<void> {
    this._isMicMonitoring = false;
    if (this.monitorGainNode && this.ctx) {
      this.monitorGainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    }
    if (!this._isRecordingActive) {
      await this.dispose();
    }
  }

  async enableRecording(deviceId?: string): Promise<MediaStream | null> {
    if (!this.isActive) {
      this._isRecordingActive = true;
      await this.init(deviceId ?? this.currentDeviceId);
    } else {
      this._isRecordingActive = true;
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
    }
    return this.getRecordStream();
  }

  async disableRecording(): Promise<void> {
    this._isRecordingActive = false;
    if (!this._isMicMonitoring) {
      await this.dispose();
    }
  }

  // ─── Reverb impulse response ─────────────────────────────
  private async loadImpulseResponse(ctx: AudioContext): Promise<void> {
    if (!this.reverbNode) return;
    try {
      // Generate a synthetic impulse response (exponential decay noise)
      const sampleRate = ctx.sampleRate;
      const duration = 2.5; // seconds
      const length = sampleRate * duration;
      const impulse = ctx.createBuffer(2, length, sampleRate);

      for (let channel = 0; channel < 2; channel++) {
        const channelData = impulse.getChannelData(channel);
        for (let i = 0; i < length; i++) {
          const decay = Math.pow(1 - i / length, 4);
          channelData[i] = (Math.random() * 2 - 1) * decay;
        }
      }
      this.reverbNode.buffer = impulse;
    } catch {
      // non-fatal
    }
  }

  // ─── Noise Gate (interval-based RMS check) ───────────────
  private startNoiseGate(): void {
    if (!this.analyserNode || !this.noiseGateGain) return;
    const analyser = this.analyserNode;
    const gate = this.noiseGateGain;
    const buffer = new Float32Array(analyser.fftSize);

    this.noiseGateInterval = setInterval(() => {
      analyser.getFloatTimeDomainData(buffer);
      let rms = 0;
      for (let i = 0; i < buffer.length; i++) rms += buffer[i] * buffer[i];
      rms = Math.sqrt(rms / buffer.length);

      const threshold = this.settings.noiseGate * 0.1;
      const target = rms > threshold ? 1 : 0;
      // Smooth transition
      gate.gain.setTargetAtTime(target, this.ctx!.currentTime, 0.02);
    }, 30);
  }

  // ─── Apply settings ───────────────────────────────────────
  applyAllSettings(): void {
    this.setMicVolume(this.settings.micVolume);
    this.setMicGain(this.settings.micGain);
    this.setEcho(this.settings.echo);
    this.setReverb(this.settings.reverb);
    this.setBass(this.settings.bass);
    this.setTreble(this.settings.treble);
  }

  updateSettings(partial: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...partial };

    if ('micVolume' in partial) this.setMicVolume(partial.micVolume!);
    if ('micGain' in partial) this.setMicGain(partial.micGain!);
    if ('echo' in partial) this.setEcho(partial.echo!);
    if ('reverb' in partial) this.setReverb(partial.reverb!);
    if ('bass' in partial) this.setBass(partial.bass!);
    if ('treble' in partial) this.setTreble(partial.treble!);
    if ('noiseGate' in partial) { /* handled in interval */ }
  }

  private setMicVolume(v: number): void {
    if (!this.micGainNode || !this.ctx) return;
    this.micGainNode.gain.setTargetAtTime(clamp(v, 0, 1), this.ctx.currentTime, 0.05);
  }

  private setMicGain(v: number): void {
    // micGain controls input amplification via compressor threshold offset
    if (!this.compressorNode || !this.ctx) return;
    const dbBoost = (v - 0.5) * 24; // -12dB to +12dB
    this.compressorNode.threshold.setTargetAtTime(-24 - dbBoost, this.ctx.currentTime, 0.05);
  }

  private setEcho(v: number): void {
    if (!this.echoWetNode || !this.echoFeedbackNode || !this.ctx) return;
    const wet = clamp(v, 0, 1);
    this.echoWetNode.gain.setTargetAtTime(wet * 0.6, this.ctx.currentTime, 0.05);
    this.echoFeedbackNode.gain.setTargetAtTime(wet * 0.5, this.ctx.currentTime, 0.05);
  }

  private setReverb(v: number): void {
    if (!this.reverbWetNode || !this.reverbDryNode || !this.ctx) return;
    const wet = clamp(v, 0, 1);
    this.reverbWetNode.gain.setTargetAtTime(wet, this.ctx.currentTime, 0.05);
    this.reverbDryNode.gain.setTargetAtTime(1 - wet * 0.4, this.ctx.currentTime, 0.05);
  }

  private setBass(db: number): void {
    if (!this.bassFilter || !this.ctx) return;
    this.bassFilter.gain.setTargetAtTime(clamp(db, -15, 15), this.ctx.currentTime, 0.05);
  }

  private setTreble(db: number): void {
    if (!this.trebleFilter || !this.ctx) return;
    this.trebleFilter.gain.setTargetAtTime(clamp(db, -15, 15), this.ctx.currentTime, 0.05);
  }

  // ─── Record stream ──────────────────────────────────────
  getRecordStream(): MediaStream | null {
    if (this.recordDest && this.recordDest.stream) {
      return this.recordDest.stream;
    }
    return this.stream;
  }

  // ─── Level meter ─────────────────────────────────────────
  getInputLevel(): number {
    if (!this.levelAnalyser) return 0;
    this.levelAnalyser.getFloatTimeDomainData(this.levelBuffer as unknown as Float32Array<ArrayBuffer>);
    let rms = 0;
    for (let i = 0; i < this.levelBuffer.length; i++) {
      rms += this.levelBuffer[i] * this.levelBuffer[i];
    }
    return Math.sqrt(rms / this.levelBuffer.length);
  }

  isClipping(): boolean {
    return this.getInputLevel() > 0.9;
  }

  // ─── Enumerate devices ───────────────────────────────────
  static async getInputDevices(): Promise<MediaDeviceInfo[]> {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'audioinput');
  }

  static async getOutputDevices(): Promise<MediaDeviceInfo[]> {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'audiooutput');
  }

  // ─── Dispose ─────────────────────────────────────────────
  async dispose(): Promise<void> {
    if (this.noiseGateInterval) {
      clearInterval(this.noiseGateInterval);
      this.noiseGateInterval = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      await this.ctx.close();
    }
    this.ctx = null;
    this.sourceNode = null;
    this.analyserNode = null;
    this.bassFilter = null;
    this.trebleFilter = null;
    this.compressorNode = null;
    this.echoDelayNode = null;
    this.echoFeedbackNode = null;
    this.echoWetNode = null;
    this.reverbNode = null;
    this.reverbWetNode = null;
    this.reverbDryNode = null;
    this.micGainNode = null;
    this.monitorGainNode = null;
    this.noiseGateGain = null;
    this.recordDest = null;
    this.levelAnalyser = null;
    this._isMicMonitoring = false;
    this._isRecordingActive = false;
    this.currentDeviceId = undefined;
  }
}

// Singleton
export const audioService = new AudioService();
