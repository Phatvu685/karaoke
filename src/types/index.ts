// ============================================================
// KARAOKE HUB – Core TypeScript Types
// ============================================================

// ─── YouTube ───────────────────────────────────────────────
export interface YouTubeSearchResult {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  duration?: string;
  publishedAt: string;
  description?: string;
}

export interface YouTubePlayerState {
  status: 'unstarted' | 'ended' | 'playing' | 'paused' | 'buffering' | 'cued';
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
}

// ─── Song / Queue ───────────────────────────────────────────
export interface Song {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string;
  duration?: string;
  addedBy?: string;
  addedByName?: string;
  addedAt: Date;
}

export interface QueueItem extends Song {
  queuePosition: number;
  roomId?: string;
}

// ─── Audio / Microphone ────────────────────────────────────
export interface AudioSettings {
  micVolume: number;         // 0–1
  musicVolume: number;       // 0–1
  echo: number;              // 0–1
  reverb: number;            // 0–1
  micGain: number;           // 0–1
  bass: number;              // -15 to +15 dB
  treble: number;            // -15 to +15 dB
  noiseGate: number;         // 0–1 (threshold)
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  micVolume: 0.8,
  musicVolume: 0.7,
  echo: 0.3,
  reverb: 0.2,
  micGain: 0.8,
  bass: 0,
  treble: 0,
  noiseGate: 0.1,
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: false,
};

export interface MicrophoneStatus {
  isActive: boolean;
  hasPermission: boolean | null;
  deviceId?: string;
  deviceLabel?: string;
  inputLevel: number;        // 0–1 (live RMS)
  isClipping: boolean;
}

export interface AudioOutputDevice {
  deviceId: string;
  label: string;
}

// ─── Room ───────────────────────────────────────────────────
export type RoomRole = 'owner' | 'member';

export interface Room {
  id: string;
  name: string;
  code: string;
  password?: string;
  ownerId: string;
  ownerName?: string;
  isPublic: boolean;
  memberCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoomMember {
  userId: string;
  roomId: string;
  role: RoomRole;
  joinedAt: Date;
  profile?: UserProfile;
}

export interface RoomPlaybackState {
  videoId: string | null;
  songId: string | null;
  isPlaying: boolean;
  currentTime: number;
  startedAt: number;         // epoch ms when play began
  volume: number;
  updatedAt: number;
}

// ─── User / Auth ────────────────────────────────────────────
export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Playlist ───────────────────────────────────────────────
export interface Playlist {
  id: string;
  name: string;
  userId: string;
  songCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlaylistSong {
  playlistId: string;
  songId: string;
  position: number;
  song?: Song;
}

// ─── Favorites / History ────────────────────────────────────
export interface FavoriteSong {
  userId: string;
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string;
  createdAt: Date;
}

export interface HistoryEntry {
  id: string;
  userId: string;
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string;
  playedAt: Date;
}

// ─── UI State ───────────────────────────────────────────────
export type SidebarTab = 'room' | 'search' | 'favorites' | 'history' | 'playlists' | 'my-room' | 'joined-rooms' | 'profile';

export interface UIState {
  isSidebarOpen: boolean;
  isQueueOpen: boolean;
  isMixerOpen: boolean;
  isSearchOpen: boolean;
  isFullscreen: boolean;
  activeSidebarTab: SidebarTab;
}

// ─── Recording ───────────────────────────────────────────────
export interface RecordingItem {
  id: string;
  songTitle: string;
  artist?: string;
  thumbnail?: string;
  duration: number; // in seconds
  blob: Blob;
  url: string;
  createdAt: Date;
  fileSize: string;
}

// ─── API ────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  status: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  nextPageToken?: string;
}
