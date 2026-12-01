import type { AppSettings, Genre, PickerFilterState, Tempo } from '../types';

export const GENRES: readonly Genre[] = [
  'J-POP',
  'アニソン',
  'ボカロ',
  'ロック',
  'バラード',
  '洋楽',
  'R&B/ヒップホップ',
  '歌謡曲/演歌',
  'その他',
] as const;

export const TEMPOS: readonly Tempo[] = [
  'スロー / バラード',
  'ミドルテンポ',
  'アップテンポ / スピード系',
] as const;

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export const GEMINI_BATCH_SIZE = 10;

/**
 * AI自動整理の最新スキーマ世代
 * v3: Geminiチャット連携による音域・タグ・読み仮名確定済み
 */
export const CURRENT_AI_ANALYSIS_VERSION = 3;

export const DEFAULT_SETTINGS: AppSettings = {
  youtubeApiKey: '',
  geminiApiKey: '',
  geminiModel: DEFAULT_GEMINI_MODEL,
  playlistInput: '',
  playlistId: '',
  removeDeletedOnSync: false,
  enableScoreRecording: true,
  lastSyncedAt: null,
};

export const DEFAULT_PICKER_FILTER: PickerFilterState = {
  includeGenres: [],
  genreMatchMode: 'OR',
  excludeGenres: [],
  tempos: [],
  maxChestHigh: '',
  chestHighMode: 'lte',
  maxFalsettoHigh: '',
  falsettoHighMode: 'lte',
  artistQuery: '',
  selectedArtist: '',
  excludeSungToday: true,
};

export const STORAGE_KEYS = {
  SETTINGS: 'karaoke_app_settings_v1',
  SONGS: 'karaoke_app_songs_v1',
  HISTORY: 'karaoke_app_history_v1',
  PICKER_FILTER: 'karaoke_app_picker_filter_v1',
} as const;
