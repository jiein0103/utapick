export type Genre =
  | 'J-POP'
  | 'アニソン'
  | 'ボカロ'
  | 'ロック'
  | 'バラード'
  | '洋楽'
  | 'R&B/ヒップホップ'
  | '歌謡曲/演歌'
  | 'その他';

export type Tempo =
  | 'スロー / バラード'
  | 'ミドルテンポ'
  | 'アップテンポ / スピード系';

export type TabId = 'picker' | 'songs' | 'history' | 'settings';

export interface Song {
  id: string;
  title: string;
  titleReading?: string;
  artist: string;
  artistReading?: string;
  channelTitle: string;
  thumbnailUrl: string;
  genres: Genre[];
  tempo: Tempo | null;
  estimatedBpm: number | null;
  chestHigh?: string | null;
  falsettoHigh?: string | null;
  isClassified: boolean;
  isManuallyEdited: boolean;
  isTitleLocalized?: boolean;
  aiAnalysisVersion?: number;
  removedFromPlaylist?: boolean;
  addedAt: string;
  updatedAt: string;
}

export interface HistoryEntry {
  entryId: string;
  songId: string;
  title: string;
  artist: string;
  thumbnailUrl: string;
  sungAt: string;
  score?: number | null;
}

export interface AppSettings {
  youtubeApiKey: string;
  geminiApiKey: string;
  geminiModel: string;
  playlistInput: string;
  playlistId: string;
  removeDeletedOnSync: boolean;
  enableScoreRecording: boolean;
  lastSyncedAt: string | null;
}

export type GenreMatchMode = 'OR' | 'AND';

export type PitchMatchMode = 'lte' | 'exact';

export interface PickerFilterState {
  includeGenres: Genre[];
  genreMatchMode: GenreMatchMode;
  excludeGenres: Genre[];
  tempos: Tempo[];
  maxChestHigh: string;
  chestHighMode: PitchMatchMode;
  maxFalsettoHigh: string;
  falsettoHighMode: PitchMatchMode;
  artistQuery: string;
  selectedArtist: string;
  excludeSungToday: boolean;
}

export interface ExportBackupData {
  version: number;
  exportedAt: string;
  appName: 'karaoke-app';
  songs: Song[];
  history: HistoryEntry[];
  playlistInput?: string;
  playlistId?: string;
  geminiModel?: string;
}

export interface SyncProgressState {
  phase: 'idle' | 'fetching_youtube' | 'classifying_gemini' | 'done' | 'error';
  message: string;
  current: number;
  total: number;
  errorDetail?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}
