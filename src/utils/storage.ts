import {
  CURRENT_AI_ANALYSIS_VERSION,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_PICKER_FILTER,
  DEFAULT_SETTINGS,
  GENRES,
  STORAGE_KEYS,
  TEMPOS,
} from '../constants/karaoke';
import type {
  AppSettings,
  ExportBackupData,
  Genre,
  HistoryEntry,
  PickerFilterState,
  Song,
  Tempo,
} from '../types';
import { normalizePitch } from './pitch';
import { normalizeReading } from './search';
import { extractPlaylistId } from './youtube';

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadSettings(): AppSettings {
  const parsed = safeParseJson<Partial<AppSettings>>(
    localStorage.getItem(STORAGE_KEYS.SETTINGS)
  );
  if (!parsed) return { ...DEFAULT_SETTINGS };

  const playlistInput =
    typeof parsed.playlistInput === 'string' ? parsed.playlistInput : '';
  const playlistId =
    typeof parsed.playlistId === 'string' && parsed.playlistId
      ? parsed.playlistId
      : extractPlaylistId(playlistInput);

  return {
    youtubeApiKey:
      typeof parsed.youtubeApiKey === 'string' ? parsed.youtubeApiKey : '',
    geminiApiKey:
      typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : '',
    geminiModel:
      typeof parsed.geminiModel === 'string' && parsed.geminiModel.trim()
        ? parsed.geminiModel.trim()
        : DEFAULT_GEMINI_MODEL,
    playlistInput,
    playlistId,
    removeDeletedOnSync: Boolean(parsed.removeDeletedOnSync),
    enableScoreRecording:
      typeof parsed.enableScoreRecording === 'boolean'
        ? parsed.enableScoreRecording
        : true,
    lastSyncedAt:
      typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
  };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function normalizeSong(raw: unknown): Song | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;

  const validGenres = Array.isArray(obj.genres)
    ? Array.from(
        new Set(
          obj.genres.filter((g): g is Genre =>
            typeof g === 'string' && (GENRES as readonly string[]).includes(g)
          )
        )
      )
    : [];

  const tempo: Tempo | null =
    typeof obj.tempo === 'string' &&
    (TEMPOS as readonly string[]).includes(obj.tempo)
      ? (obj.tempo as Tempo)
      : null;

  const estimatedBpm =
    typeof obj.estimatedBpm === 'number' &&
    Number.isFinite(obj.estimatedBpm) &&
    obj.estimatedBpm >= 30 &&
    obj.estimatedBpm <= 300
      ? Math.round(obj.estimatedBpm)
      : null;

  const now = new Date().toISOString();
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : now;
  const rawVersion =
    typeof obj.aiAnalysisVersion === 'number' &&
    Number.isFinite(obj.aiAnalysisVersion)
      ? obj.aiAnalysisVersion
      : undefined;

  // 2026-12-01 19:05:30 JST (10:05:30 UTC) 以降に Gemini チャットで反映済みの曲は v3 へ自動移行
  const geminiChatLaunchMs = Date.parse('2026-12-01T10:05:30.000Z');
  const updatedAtMs = Date.parse(updatedAt);
  const migratedVersion =
    rawVersion !== undefined && rawVersion >= CURRENT_AI_ANALYSIS_VERSION
      ? rawVersion
      : Boolean(obj.isClassified) &&
          Number.isFinite(updatedAtMs) &&
          updatedAtMs >= geminiChatLaunchMs
        ? CURRENT_AI_ANALYSIS_VERSION
        : rawVersion;

  return {
    id: obj.id.trim(),
    title: obj.title.trim(),
    titleReading: normalizeReading(obj.titleReading) || undefined,
    artist:
      typeof obj.artist === 'string' && obj.artist.trim()
        ? obj.artist.trim()
        : '不明なアーティスト',
    artistReading: normalizeReading(obj.artistReading) || undefined,
    channelTitle:
      typeof obj.channelTitle === 'string' ? obj.channelTitle : '',
    thumbnailUrl:
      typeof obj.thumbnailUrl === 'string' ? obj.thumbnailUrl : '',
    genres: validGenres,
    tempo,
    estimatedBpm,
    chestHigh: normalizePitch(obj.chestHigh),
    falsettoHigh: normalizePitch(obj.falsettoHigh),
    isClassified: Boolean(obj.isClassified),
    isManuallyEdited: Boolean(obj.isManuallyEdited),
    isTitleLocalized: Boolean(obj.isTitleLocalized),
    aiAnalysisVersion: migratedVersion,
    removedFromPlaylist: Boolean(obj.removedFromPlaylist),
    addedAt: typeof obj.addedAt === 'string' ? obj.addedAt : now,
    updatedAt,
  };
}

export function loadSongs(): Song[] {
  const parsed = safeParseJson<unknown[]>(
    localStorage.getItem(STORAGE_KEYS.SONGS)
  );
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map(normalizeSong)
    .filter((song): song is Song => song !== null);
}

export function saveSongs(songs: Song[]): void {
  localStorage.setItem(STORAGE_KEYS.SONGS, JSON.stringify(songs));
}

export function normalizeHistoryEntry(raw: unknown): HistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.songId !== 'string' || !obj.songId.trim()) return null;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;

  const parsedScore =
    typeof obj.score === 'number' &&
    Number.isFinite(obj.score) &&
    obj.score >= 0 &&
    obj.score <= 100
      ? Math.round(obj.score * 1000) / 1000
      : null;

  return {
    entryId:
      typeof obj.entryId === 'string' && obj.entryId.trim()
        ? obj.entryId.trim()
        : `${obj.songId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    songId: obj.songId.trim(),
    title: obj.title.trim(),
    artist:
      typeof obj.artist === 'string' && obj.artist.trim()
        ? obj.artist.trim()
        : '不明なアーティスト',
    thumbnailUrl:
      typeof obj.thumbnailUrl === 'string' ? obj.thumbnailUrl : '',
    sungAt:
      typeof obj.sungAt === 'string' ? obj.sungAt : new Date().toISOString(),
    score: parsedScore,
  };
}

export function loadHistory(): HistoryEntry[] {
  const parsed = safeParseJson<unknown[]>(
    localStorage.getItem(STORAGE_KEYS.HISTORY)
  );
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map(normalizeHistoryEntry)
    .filter((entry): entry is HistoryEntry => entry !== null);
}

export function saveHistory(history: HistoryEntry[]): void {
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
}

export function loadPickerFilter(): PickerFilterState {
  const parsed = safeParseJson<Partial<PickerFilterState>>(
    localStorage.getItem(STORAGE_KEYS.PICKER_FILTER)
  );
  if (!parsed) return { ...DEFAULT_PICKER_FILTER };

  return {
    includeGenres: Array.isArray(parsed.includeGenres)
      ? parsed.includeGenres.filter((g): g is Genre =>
          (GENRES as readonly string[]).includes(g)
        )
      : [],
    genreMatchMode: parsed.genreMatchMode === 'AND' ? 'AND' : 'OR',
    excludeGenres: Array.isArray(parsed.excludeGenres)
      ? parsed.excludeGenres.filter((g): g is Genre =>
          (GENRES as readonly string[]).includes(g)
        )
      : [],
    tempos: Array.isArray(parsed.tempos)
      ? parsed.tempos.filter((t): t is Tempo =>
          (TEMPOS as readonly string[]).includes(t)
        )
      : [],
    maxChestHigh:
      typeof parsed.maxChestHigh === 'string'
        ? normalizePitch(parsed.maxChestHigh) ?? ''
        : '',
    chestHighMode: parsed.chestHighMode === 'exact' ? 'exact' : 'lte',
    maxFalsettoHigh:
      parsed.maxFalsettoHigh === 'none'
        ? 'none'
        : typeof parsed.maxFalsettoHigh === 'string'
          ? normalizePitch(parsed.maxFalsettoHigh) ?? ''
          : '',
    falsettoHighMode: parsed.falsettoHighMode === 'exact' ? 'exact' : 'lte',
    artistQuery: typeof parsed.artistQuery === 'string' ? parsed.artistQuery : '',
    selectedArtist:
      typeof parsed.selectedArtist === 'string' ? parsed.selectedArtist : '',
    excludeSungToday:
      typeof parsed.excludeSungToday === 'boolean'
        ? parsed.excludeSungToday
        : true,
  };
}

export function savePickerFilter(filter: PickerFilterState): void {
  localStorage.setItem(STORAGE_KEYS.PICKER_FILTER, JSON.stringify(filter));
}

export function clearAllStorage(): void {
  localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  localStorage.removeItem(STORAGE_KEYS.SONGS);
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
  localStorage.removeItem(STORAGE_KEYS.PICKER_FILTER);
}

export function createExportPayload(
  songs: Song[],
  history: HistoryEntry[],
  settings: AppSettings
): ExportBackupData {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    appName: 'karaoke-app',
    songs,
    history,
    playlistInput: settings.playlistInput || undefined,
    playlistId: settings.playlistId || undefined,
    geminiModel: settings.geminiModel || DEFAULT_GEMINI_MODEL,
  };
}

export function parseImportPayload(jsonText: string): {
  songs: Song[];
  history: HistoryEntry[];
  playlistInput?: string;
  playlistId?: string;
  geminiModel?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('JSONファイルの形式が正しくありません。');
  }

  // Song配列が直接渡された場合にも対応
  if (Array.isArray(parsed)) {
    const songs = parsed
      .map(normalizeSong)
      .filter((s): s is Song => s !== null);
    if (songs.length === 0) {
      throw new Error('有効な曲データが見つかりませんでした。');
    }
    return { songs, history: [] };
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('バックアップデータの形式が不正です。');
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.songs)) {
    throw new Error('バックアップファイルに songs データが含まれていません。');
  }

  const songs = obj.songs
    .map(normalizeSong)
    .filter((s): s is Song => s !== null);

  const history = Array.isArray(obj.history)
    ? obj.history
        .map(normalizeHistoryEntry)
        .filter((h): h is HistoryEntry => h !== null)
    : [];

  return {
    songs,
    history,
    playlistInput:
      typeof obj.playlistInput === 'string' ? obj.playlistInput : undefined,
    playlistId:
      typeof obj.playlistId === 'string' ? obj.playlistId : undefined,
    geminiModel:
      typeof obj.geminiModel === 'string' ? obj.geminiModel : undefined,
  };
}
