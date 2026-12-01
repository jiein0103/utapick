import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { HistoryView } from './components/HistoryView';
import { PickerView } from './components/PickerView';
import { RecordView } from './components/RecordView';
import { SettingsView } from './components/SettingsView';
import { SongListView } from './components/SongListView';
import { Toast } from './components/Toast';
import { TopHeader } from './components/TopHeader';
import { useAudioRecorder } from './hooks/useAudioRecorder';
import {
  clearRecordingFolder,
  clearSavedLocalFolder,
  deleteRecordingFromFolder,
  listRecordings,
  loadSavedLocalFolderHandle,
  pickAndSaveLocalFolder,
  renameRecordingInFolder,
  type DirectoryHandleLike,
  type StoredRecording,
} from './utils/recordingStorage';
import {
  CURRENT_AI_ANALYSIS_VERSION,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_PICKER_FILTER,
  DEFAULT_SETTINGS,
} from './constants/karaoke';
import {
  parseGeminiChatResponse,
  type ClassifiedSongMetadata,
} from './services/geminiApi';
import { fetchAllPlaylistTracks } from './services/youtubeApi';
import type {
  AppSettings,
  HistoryEntry,
  PickerFilterState,
  Song,
  SyncProgressState,
  TabId,
  ToastMessage,
} from './types';
import {
  clearAllStorage,
  loadHistory,
  loadPickerFilter,
  loadSettings,
  loadSongs,
  saveHistory,
  savePickerFilter,
  saveSettings,
  saveSongs,
} from './utils/storage';
import { extractPlaylistId } from './utils/youtube';

const INITIAL_SYNC_PROGRESS: SyncProgressState = {
  phase: 'idle',
  message: '',
  current: 0,
  total: 0,
};

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('picker');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [songs, setSongs] = useState<Song[]>(() => loadSongs());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [pickerFilter, setPickerFilter] = useState<PickerFilterState>(() =>
    loadPickerFilter()
  );
  const [pickedSongId, setPickedSongId] = useState<string | null>(null);
  const [syncProgress, setSyncProgress] = useState<SyncProgressState>(
    INITIAL_SYNC_PROGRESS
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const songsRef = useRef<Song[]>(songs);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    songsRef.current = songs;
  }, [songs]);

  // localStorage 永続化
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveSongs(songs);
  }, [songs]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    savePickerFilter(pickerFilter);
  }, [pickerFilter]);

  const notify = useCallback(
    (type: ToastMessage['type'], text: string) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: `${Date.now()}-${Math.random()}`,
        type,
        text,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 3600);
    },
    []
  );

  const pickedSong = useMemo(
    () => (pickedSongId ? songs.find((s) => s.id === pickedSongId) ?? null : null),
    [pickedSongId, songs]
  );

  const [recordings, setRecordings] = useState<StoredRecording[]>([]);
  const [latestRecording, setLatestRecording] =
    useState<StoredRecording | null>(null);
  const [localFolderHandle, setLocalFolderHandle] =
    useState<DirectoryHandleLike | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const items = await listRecordings();
        setRecordings(items);
      } catch {
        // IndexedDB 非対応環境では空のまま
      }
      const handle = await loadSavedLocalFolderHandle();
      if (handle) {
        setLocalFolderHandle(handle);
      }
    })();
  }, []);

  const handleRecordingSaved = useCallback((saved: StoredRecording) => {
    setRecordings((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
    setLatestRecording(saved);
  }, []);

  const handleRecordingError = useCallback(
    (message: string) => {
      notify('error', message);
    },
    [notify]
  );

  const {
    isRecording,
    isEncoding,
    elapsedSec,
    startRecording,
    stopRecording,
  } = useAudioRecorder({
    localFolderHandle,
    onSaved: handleRecordingSaved,
    onError: handleRecordingError,
  });

  const handleRenameRecording = useCallback(
    async (id: string, nextTitle: string) => {
      try {
        await renameRecordingInFolder(id, nextTitle);
        setRecordings((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, title: nextTitle } : item
          )
        );
        setLatestRecording((prev) =>
          prev && prev.id === id ? { ...prev, title: nextTitle } : prev
        );
      } catch {
        notify('error', '録音名の変更に失敗しました。');
      }
    },
    [notify]
  );

  const handleDeleteRecording = useCallback(
    async (id: string) => {
      try {
        await deleteRecordingFromFolder(id);
        setRecordings((prev) => prev.filter((item) => item.id !== id));
        setLatestRecording((prev) => (prev && prev.id === id ? null : prev));
      } catch {
        notify('error', '録音の削除に失敗しました。');
      }
    },
    [notify]
  );

  const handleClearRecordings = useCallback(async () => {
    try {
      await clearRecordingFolder();
      setRecordings([]);
      setLatestRecording(null);
    } catch {
      notify('error', '録音フォルダの削除に失敗しました。');
    }
  }, [notify]);

  const handlePickLocalFolder = useCallback(async () => {
    try {
      const handle = await pickAndSaveLocalFolder();
      if (handle) {
        setLocalFolderHandle(handle);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      notify('error', '保存先フォルダの設定に失敗しました。');
    }
  }, [notify]);

  const handleClearLocalFolder = useCallback(async () => {
    try {
      await clearSavedLocalFolder();
      setLocalFolderHandle(null);
    } catch {
      // ignore
    }
  }, []);

  const applyClassifiedBatch = useCallback(
    (classifiedBatch: ClassifiedSongMetadata[]) => {
      const byId = new Map(classifiedBatch.map((item) => [item.id, item]));
      const now = new Date().toISOString();

      setSongs((prev) =>
        prev.map((song) => {
          const meta = byId.get(song.id);
          if (!meta) return song;

          if (song.isManuallyEdited) {
            return {
              ...song,
              titleReading:
                song.titleReading || meta.titleReading || undefined,
              artistReading:
                song.artistReading || meta.artistReading || undefined,
              chestHigh: song.chestHigh ?? meta.chestHigh,
              falsettoHigh: song.falsettoHigh ?? meta.falsettoHigh,
              aiAnalysisVersion: CURRENT_AI_ANALYSIS_VERSION,
              updatedAt: now,
            };
          }

          return {
            ...song,
            title: meta.title || song.title,
            titleReading: meta.titleReading || song.titleReading || undefined,
            artist: meta.artist || song.artist,
            artistReading:
              meta.artistReading || song.artistReading || undefined,
            genres: meta.genres,
            tempo: meta.tempo,
            estimatedBpm: meta.estimatedBpm,
            chestHigh: meta.chestHigh,
            falsettoHigh: meta.falsettoHigh,
            isClassified: true,
            isTitleLocalized: true,
            aiAnalysisVersion: CURRENT_AI_ANALYSIS_VERSION,
            updatedAt: now,
          };
        })
      );
    },
    []
  );

  const handleSyncPlaylist = useCallback(async () => {
    const youtubeKey = settings.youtubeApiKey.trim();
    const playlistId =
      settings.playlistId.trim() || extractPlaylistId(settings.playlistInput);

    if (!youtubeKey) {
      setSyncProgress({
        phase: 'error',
        message: '同期を開始できません',
        current: 0,
        total: 0,
        errorDetail: 'YouTube Data API v3 キーを入力してください。',
      });
      return;
    }

    if (!playlistId) {
      setSyncProgress({
        phase: 'error',
        message: '同期を開始できません',
        current: 0,
        total: 0,
        errorDetail:
          '有効な YouTube Music プレイリストURL または プレイリストIDを入力してください。',
      });
      return;
    }

    try {
      setSyncProgress({
        phase: 'fetching_youtube',
        message: 'YouTube プレイリストから楽曲を取得中...',
        current: 0,
        total: 0,
      });

      const { tracks, skippedUnavailable } = await fetchAllPlaylistTracks(
        youtubeKey,
        playlistId,
        (fetched, total) => {
          setSyncProgress({
            phase: 'fetching_youtube',
            message:
              total && total > 0
                ? `YouTube から取得中... ${fetched}/${total}曲`
                : `YouTube から取得中... ${fetched}曲`,
            current: fetched,
            total: total ?? 0,
          });
        }
      );

      const now = new Date().toISOString();
      const existingById = new Map(songsRef.current.map((s) => [s.id, s]));
      const fetchedIds = new Set(tracks.map((t) => t.id));
      const mergedSongs: Song[] = [];
      let newSongsCount = 0;
      let removedCount = 0;

      for (const track of tracks) {
        const existing = existingById.get(track.id);
        if (existing) {
          const keepExistingTitle =
            existing.isManuallyEdited || existing.isTitleLocalized;
          mergedSongs.push({
            ...existing,
            title: keepExistingTitle ? existing.title : track.title,
            artist: keepExistingTitle ? existing.artist : track.artist,
            channelTitle: track.channelTitle || existing.channelTitle,
            thumbnailUrl: track.thumbnailUrl || existing.thumbnailUrl,
            removedFromPlaylist: false,
          });
        } else {
          newSongsCount += 1;
          mergedSongs.push({
            id: track.id,
            title: track.title,
            artist: track.artist,
            channelTitle: track.channelTitle,
            thumbnailUrl: track.thumbnailUrl,
            genres: [],
            tempo: null,
            estimatedBpm: null,
            chestHigh: null,
            falsettoHigh: null,
            isClassified: false,
            isManuallyEdited: false,
            isTitleLocalized: false,
            removedFromPlaylist: false,
            addedAt: now,
            updatedAt: now,
          });
        }
      }

      for (const existing of songsRef.current) {
        if (fetchedIds.has(existing.id)) continue;

        if (existing.id.startsWith('manual-')) {
          mergedSongs.push(existing);
          continue;
        }

        if (settings.removeDeletedOnSync) {
          removedCount += 1;
        } else {
          mergedSongs.push({
            ...existing,
            removedFromPlaylist: true,
          });
        }
      }

      setSongs(mergedSongs);
      songsRef.current = mergedSongs;
      setSettings((prev) => ({
        ...prev,
        playlistId,
        lastSyncedAt: now,
      }));

      const incompleteCount = mergedSongs.filter(
        (s) =>
          !s.isClassified ||
          (s.aiAnalysisVersion ?? 0) < CURRENT_AI_ANALYSIS_VERSION ||
          !s.titleReading?.trim() ||
          !s.artistReading?.trim()
      ).length;

      const notes: string[] = [];
      if (newSongsCount > 0) notes.push(`新規 ${newSongsCount}曲`);
      if (removedCount > 0) notes.push(`削除反映 ${removedCount}曲`);
      if (skippedUnavailable > 0) {
        notes.push(`非公開等 ${skippedUnavailable}件スキップ`);
      }
      const suffix = notes.length > 0 ? `（${notes.join(' / ')}）` : '';

      setSyncProgress({
        phase: 'done',
        message:
          incompleteCount > 0
            ? `同期完了${suffix}：下の「AIで曲の音域・タグを整理」（対象 ${incompleteCount}曲）から分類できます`
            : `同期完了${suffix}：全${mergedSongs.length}曲・すべて分類済みです`,
        current: mergedSongs.length,
        total: mergedSongs.length,
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : '同期処理中に予期しないエラーが発生しました。';
      setSyncProgress({
        phase: 'error',
        message: '同期処理でエラーが発生しました',
        current: 0,
        total: 0,
        errorDetail: errorMessage,
      });
      notify('error', errorMessage);
    }
  }, [settings, notify]);

  const handleApplyGeminiChatJson = useCallback(
    (rawJsonText: string): number => {
      const parsedBatch = parseGeminiChatResponse(
        rawJsonText,
        songsRef.current
      );
      applyClassifiedBatch(parsedBatch);
      return parsedBatch.length;
    },
    [applyClassifiedBatch]
  );

  const handleMarkSung = useCallback((song: Song) => {
    const entry: HistoryEntry = {
      entryId: `${song.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      songId: song.id,
      title: song.title,
      artist: song.artist,
      thumbnailUrl: song.thumbnailUrl,
      sungAt: new Date().toISOString(),
    };
    setHistory((prev) => [...prev, entry]);
  }, []);

  const handleUnmarkSung = useCallback((song: Song) => {
    setHistory((prev) => {
      const lastIndex = [...prev]
        .map((item) => item.songId)
        .lastIndexOf(song.id);
      if (lastIndex === -1) return prev;
      return prev.filter((_, idx) => idx !== lastIndex);
    });
  }, []);

  const handleUpdateHistoryScore = useCallback(
    (entryId: string, score: number | null) => {
      setHistory((prev) =>
        prev.map((item) =>
          item.entryId === entryId ? { ...item, score } : item
        )
      );
    },
    []
  );

  const handleDeleteHistoryEntry = useCallback((entryId: string) => {
    setHistory((prev) => prev.filter((item) => item.entryId !== entryId));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const handleSaveSong = useCallback((updated: Song) => {
    setSongs((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
  }, []);

  const handleDeleteSong = useCallback(
    (songId: string) => {
      setSongs((prev) => prev.filter((s) => s.id !== songId));
      if (pickedSongId === songId) {
        setPickedSongId(null);
      }
    },
    [pickedSongId]
  );

  const handleRemoveDeletedPlaylistSongs = useCallback(() => {
    setSongs((prev) => prev.filter((s) => !s.removedFromPlaylist));
  }, []);

  const handleImportData = useCallback(
    (
      payload: {
        songs: Song[];
        history: HistoryEntry[];
        playlistInput?: string;
        playlistId?: string;
        geminiModel?: string;
      },
      mode: 'replace' | 'merge'
    ) => {
      if (mode === 'replace') {
        setSongs(payload.songs);
        setHistory(payload.history);
      } else {
        setSongs((prev) => {
          const map = new Map(prev.map((s) => [s.id, s]));
          for (const incoming of payload.songs) {
            map.set(incoming.id, incoming);
          }
          return Array.from(map.values());
        });
        setHistory((prev) => {
          const map = new Map(prev.map((h) => [h.entryId, h]));
          for (const incoming of payload.history) {
            map.set(incoming.entryId, incoming);
          }
          return Array.from(map.values());
        });
      }

      if (payload.playlistInput || payload.playlistId || payload.geminiModel) {
        setSettings((prev) => ({
          ...prev,
          playlistInput: prev.playlistInput || payload.playlistInput || '',
          playlistId: prev.playlistId || payload.playlistId || '',
          geminiModel:
            prev.geminiModel || payload.geminiModel || DEFAULT_GEMINI_MODEL,
        }));
      }

      setPickedSongId(null);
    },
    []
  );

  const handleResetAllData = useCallback(() => {
    clearAllStorage();
    setSettings({ ...DEFAULT_SETTINGS });
    setSongs([]);
    setHistory([]);
    setPickerFilter({ ...DEFAULT_PICKER_FILTER });
    setPickedSongId(null);
    setSyncProgress(INITIAL_SYNC_PROGRESS);
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#0B0B0B] text-white print:min-h-0 print:bg-white print:text-[#111111]">
      <TopHeader
        isRecording={isRecording}
        isEncoding={isEncoding}
        elapsedSec={elapsedSec}
        onStopRecording={stopRecording}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* Mobile-first centered app shell */}
      <div className="mx-auto flex min-h-[100dvh] max-w-[540px] flex-col bg-[#121212] pb-[72px] pt-[58px] sm:border-x sm:border-[#2E2E2E] print:min-h-0 print:max-w-none print:border-0 print:bg-white print:p-0">
        <main className="flex flex-1 flex-col">
          {activeTab === 'picker' && (
            <PickerView
              songs={songs}
              history={history}
              filter={pickerFilter}
              onChangeFilter={setPickerFilter}
              pickedSong={pickedSong}
              onPickSong={(song) => setPickedSongId(song?.id ?? null)}
              onMarkSung={handleMarkSung}
              onUnmarkSung={handleUnmarkSung}
              enableScoreRecording={settings.enableScoreRecording}
              onUpdateScore={handleUpdateHistoryScore}
              onNavigateSettings={() => setActiveTab('settings')}
            />
          )}

          {activeTab === 'songs' && (
            <SongListView
              songs={songs}
              onSaveSong={handleSaveSong}
              onDeleteSong={handleDeleteSong}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              history={history}
              enableScoreRecording={settings.enableScoreRecording}
              onUpdateScore={handleUpdateHistoryScore}
              onDeleteEntry={handleDeleteHistoryEntry}
              onClearHistory={handleClearHistory}
            />
          )}

          {activeTab === 'records' && (
            <RecordView
              pickedSongTitle={pickedSong?.title ?? null}
              isRecording={isRecording}
              isEncoding={isEncoding}
              elapsedSec={elapsedSec}
              recordings={recordings}
              latestRecording={latestRecording}
              localFolderHandle={localFolderHandle}
              onStartRecording={(customTitle) => {
                void startRecording(customTitle);
              }}
              onStopRecording={stopRecording}
              onRenameRecording={handleRenameRecording}
              onDeleteRecording={handleDeleteRecording}
              onClearRecordings={handleClearRecordings}
              onPickLocalFolder={handlePickLocalFolder}
              onClearLocalFolder={handleClearLocalFolder}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              songs={songs}
              history={history}
              excludeSungToday={pickerFilter.excludeSungToday}
              onToggleExcludeSungToday={() =>
                setPickerFilter((prev) => ({
                  ...prev,
                  excludeSungToday: !prev.excludeSungToday,
                }))
              }
              syncProgress={syncProgress}
              onUpdateSettings={setSettings}
              onSyncPlaylist={handleSyncPlaylist}
              onApplyGeminiChatJson={handleApplyGeminiChatJson}
              onRemoveDeletedPlaylistSongs={handleRemoveDeletedPlaylistSongs}
              onImportData={handleImportData}
              onResetAllData={handleResetAllData}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}

export default App;
