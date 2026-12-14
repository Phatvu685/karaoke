// ============================================================
// Zustand Store – Global app state
// ============================================================
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  Song,
  AudioSettings,
  MicrophoneStatus,
  UIState,
  SidebarTab,
  UserProfile,
  YouTubeSearchResult,
  RecordingItem,
  DEFAULT_AUDIO_SETTINGS,
} from '@/types';

// ─── Player Store ──────────────────────────────────────────
interface PlayerState {
  currentSong: Song | null;
  queue: Song[];
  history: Song[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLooping: boolean;
  isShuffle: boolean;
  showCaptions: boolean;
  seekHandler: ((seconds: number) => void) | null;

  // Actions
  setCurrentSong: (song: Song | null) => void;
  setQueue: (queue: Song[]) => void;
  addToQueue: (song: Song) => void;
  prioritizeSong: (song: Song) => void;
  removeFromQueue: (songId: string) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  playNext: () => void;
  playPrev: () => void;
  setIsPlaying: (v: boolean) => void;
  setCurrentTime: (t: number) => void;
  setDuration: (d: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleLoop: () => void;
  toggleShuffle: () => void;
  toggleCaptions: () => void;
  setShowCaptions: (v: boolean) => void;
  registerSeekHandler: (fn: ((seconds: number) => void) | null) => void;
  seekTo: (seconds: number) => void;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      currentSong: null,
      queue: [],
      history: [],
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      volume: 0.7,
      isMuted: false,
      isLooping: false,
      isShuffle: false,
      showCaptions: false,
      seekHandler: null,

      toggleCaptions: () => set({ showCaptions: !get().showCaptions }),
      setShowCaptions: (v) => set({ showCaptions: v }),
      registerSeekHandler: (fn) => set({ seekHandler: fn }),
      seekTo: (seconds: number) => {
        const fn = get().seekHandler;
        if (fn) {
          fn(seconds);
        } else {
          const player = (typeof window !== 'undefined'
            ? (window as unknown as Record<string, unknown>).__karaokePlayer
            : null) as { seek?: (t: number) => void } | null;
          if (player?.seek) player.seek(seconds);
        }
        set({ currentTime: seconds });
      },

      setCurrentSong: (song) => {
        const { currentSong, history } = get();
        if (currentSong && (!song || currentSong.id !== song.id)) {
          set({ history: [currentSong, ...history.filter(h => h.id !== currentSong.id)].slice(0, 50) });
        }
        set({ currentSong: song, currentTime: 0, duration: 0, isPlaying: song ? true : false });
      },
      setQueue: (queue) => set({ queue }),
      addToQueue: (song) => {
        const { queue, currentSong, setCurrentSong, setIsPlaying } = get();
        // If room is empty and nothing is playing, play immediately!
        if (!currentSong) {
          setCurrentSong(song);
          setIsPlaying(true);
          return;
        }
        set({ queue: [...queue, song] });
      },
      prioritizeSong: (song) => {
        const { queue, currentSong, setCurrentSong, setIsPlaying } = get();
        if (!currentSong) {
          setCurrentSong(song);
          setIsPlaying(true);
          return;
        }
        const filtered = queue.filter(s => s.id !== song.id);
        set({ queue: [song, ...filtered] });
      },
      removeFromQueue: (songId) =>
        set({ queue: get().queue.filter((s) => s.id !== songId) }),
      reorderQueue: (from, to) => {
        const q = [...get().queue];
        const [item] = q.splice(from, 1);
        q.splice(to, 0, item);
        set({ queue: q });
      },
      playNext: () => {
        const { queue, isShuffle, setCurrentSong } = get();
        if (queue.length === 0) {
          set({ isPlaying: false, currentSong: null, currentTime: 0, duration: 0 });
          return;
        }
        let next: Song;
        let newQueue: Song[];
        if (isShuffle) {
          const idx = Math.floor(Math.random() * queue.length);
          next = queue[idx];
          newQueue = queue.filter((_, i) => i !== idx);
        } else {
          [next, ...newQueue] = queue;
        }
        set({ queue: newQueue });
        setCurrentSong(next);
        set({ isPlaying: true });
      },
      playPrev: () => {
        const { history, setCurrentSong, currentSong, queue } = get();
        if (history.length === 0) return;
        const [prev, ...rest] = history;
        set({ history: rest });
        if (currentSong) set({ queue: [currentSong, ...queue] });
        setCurrentSong(prev);
        set({ isPlaying: true });
      },
      setIsPlaying: (v) => set({ isPlaying: v }),
      setCurrentTime: (t) => set({ currentTime: t }),
      setDuration: (d) => set({ duration: d }),
      setVolume: (v) => set({ volume: v, isMuted: false }),
      toggleMute: () => set({ isMuted: !get().isMuted }),
      toggleLoop: () => set({ isLooping: !get().isLooping }),
      toggleShuffle: () => set({ isShuffle: !get().isShuffle }),
    }),
    {
      name: 'karaoke-player',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        volume: s.volume,
        isMuted: s.isMuted,
        isLooping: s.isLooping,
        isShuffle: s.isShuffle,
        showCaptions: s.showCaptions,
      }),
    }
  )
);

// ─── Audio Store ───────────────────────────────────────────
interface AudioState {
  settings: AudioSettings;
  micStatus: MicrophoneStatus;
  inputDevices: MediaDeviceInfo[];
  outputDevices: MediaDeviceInfo[];

  updateSettings: (partial: Partial<AudioSettings>) => void;
  resetSettings: () => void;
  setMicStatus: (s: Partial<MicrophoneStatus>) => void;
  setInputDevices: (d: MediaDeviceInfo[]) => void;
  setOutputDevices: (d: MediaDeviceInfo[]) => void;
}

export const useAudioStore = create<AudioState>()(
  persist(
    (set) => ({
      settings: { ...DEFAULT_AUDIO_SETTINGS },
      micStatus: {
        isActive: false,
        hasPermission: null,
        inputLevel: 0,
        isClipping: false,
      },
      inputDevices: [],
      outputDevices: [],

      updateSettings: (partial) =>
        set((s) => ({ settings: { ...s.settings, ...partial } })),
      resetSettings: () => set({ settings: { ...DEFAULT_AUDIO_SETTINGS } }),
      setMicStatus: (s) =>
        set((prev) => ({ micStatus: { ...prev.micStatus, ...s } })),
      setInputDevices: (d) => set({ inputDevices: d }),
      setOutputDevices: (d) => set({ outputDevices: d }),
    }),
    {
      name: 'karaoke-audio',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ settings: s.settings }),
    }
  )
);

// ─── UI Store ──────────────────────────────────────────────
interface UIStoreState extends UIState {
  setSidebarOpen: (v: boolean) => void;
  toggleSidebar: () => void;
  setQueueOpen: (v: boolean) => void;
  toggleQueue: () => void;
  setMixerOpen: (v: boolean) => void;
  toggleMixer: () => void;
  setSearchOpen: (v: boolean) => void;
  setFullscreen: (v: boolean) => void;
  setActiveSidebarTab: (tab: SidebarTab) => void;
}

export const useUIStore = create<UIStoreState>()((set) => ({
  isSidebarOpen: true,
  isQueueOpen: false,
  isMixerOpen: false,
  isSearchOpen: false,
  isFullscreen: false,
  activeSidebarTab: 'room',

  setSidebarOpen: (v) => set({ isSidebarOpen: v }),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  setQueueOpen: (v) => set({ isQueueOpen: v }),
  toggleQueue: () => set((s) => ({ isQueueOpen: !s.isQueueOpen })),
  setMixerOpen: (v) => set({ isMixerOpen: v }),
  toggleMixer: () => set((s) => ({ isMixerOpen: !s.isMixerOpen })),
  setSearchOpen: (v) => set({ isSearchOpen: v }),
  setFullscreen: (v) => set({ isFullscreen: v }),
  setActiveSidebarTab: (tab) =>
    set({ activeSidebarTab: tab, isSidebarOpen: true }),
}));

// ─── Auth/User Store ───────────────────────────────────────
interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  setUser: (u: UserProfile | null) => void;
  setLoading: (v: boolean) => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  isLoading: true,
  setUser: (u) => set({ user: u }),
  setLoading: (v) => set({ isLoading: v }),
}));

// ─── Search Store ──────────────────────────────────────────
interface SearchState {
  query: string;
  results: YouTubeSearchResult[];
  isSearching: boolean;
  error: string | null;
  nextPageToken?: string;
  karaokeOnly: boolean;

  setQuery: (q: string) => void;
  setResults: (r: YouTubeSearchResult[]) => void;
  appendResults: (r: YouTubeSearchResult[], token?: string) => void;
  setSearching: (v: boolean) => void;
  setError: (e: string | null) => void;
  clearResults: () => void;
  setKaraokeOnly: (v: boolean) => void;
  toggleKaraokeOnly: () => void;
}

export const useSearchStore = create<SearchState>()((set) => ({
  query: '',
  results: [],
  isSearching: false,
  error: null,
  nextPageToken: undefined,
  karaokeOnly: true,

  setQuery: (q) => set({ query: q }),
  setResults: (r) => set({ results: r, error: null }),
  appendResults: (r, token) =>
    set((s) => ({ results: [...s.results, ...r], nextPageToken: token })),
  setSearching: (v) => set({ isSearching: v }),
  setError: (e) => set({ error: e }),
  clearResults: () => set({ results: [], nextPageToken: undefined, error: null }),
  setKaraokeOnly: (v) => set({ karaokeOnly: v }),
  toggleKaraokeOnly: () => set((s) => ({ karaokeOnly: !s.karaokeOnly })),
}));

// ─── Recording Store ───────────────────────────────────────
interface RecordingState {
  isRecording: boolean;
  recordingTime: number; // seconds
  currentRecording: RecordingItem | null;
  recordings: RecordingItem[];
  isPreviewOpen: boolean;

  setIsRecording: (v: boolean) => void;
  setRecordingTime: (time: number) => void;
  setCurrentRecording: (item: RecordingItem | null) => void;
  addRecording: (item: RecordingItem) => void;
  deleteRecording: (id: string) => void;
  setPreviewOpen: (open: boolean) => void;
}

export const useRecordingStore = create<RecordingState>()((set) => ({
  isRecording: false,
  recordingTime: 0,
  currentRecording: null,
  recordings: [],
  isPreviewOpen: false,

  setIsRecording: (v) => set({ isRecording: v }),
  setRecordingTime: (time) => set({ recordingTime: time }),
  setCurrentRecording: (item) => set({ currentRecording: item }),
  addRecording: (item) =>
    set((s) => ({
      recordings: [item, ...s.recordings],
      currentRecording: item,
      isPreviewOpen: true,
    })),
  deleteRecording: (id) =>
    set((s) => ({
      recordings: s.recordings.filter((r) => r.id !== id),
      currentRecording: s.currentRecording?.id === id ? null : s.currentRecording,
    })),
  setPreviewOpen: (open) => set({ isPreviewOpen: open }),
}));

