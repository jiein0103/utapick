import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { CURRENT_AI_ANALYSIS_VERSION } from '../constants/karaoke';
import { buildGeminiChatPrompt } from '../services/geminiApi';
import type {
  AppSettings,
  HistoryEntry,
  Song,
  SyncProgressState,
} from '../types';
import { formatDateFileStamp, formatDateTime } from '../utils/format';
import { APP_MANUAL_PROMPT } from '../utils/manualPrompt';
import { createExportPayload, parseImportPayload } from '../utils/storage';
import { extractPlaylistId } from '../utils/youtube';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  settings: AppSettings;
  songs: Song[];
  history: HistoryEntry[];
  excludeSungToday: boolean;
  onToggleExcludeSungToday: () => void;
  syncProgress: SyncProgressState;
  onUpdateSettings: (next: AppSettings) => void;
  onSyncPlaylist: () => Promise<void>;
  onApplyGeminiChatJson: (rawJsonText: string) => number;
  onRemoveDeletedPlaylistSongs: () => void;
  onImportData: (
    payload: {
      songs: Song[];
      history: HistoryEntry[];
      playlistInput?: string;
      playlistId?: string;
      geminiModel?: string;
    },
    mode: 'replace' | 'merge'
  ) => void;
  onResetAllData: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function SettingsView({
  settings,
  songs,
  history,
  excludeSungToday,
  onToggleExcludeSungToday,
  syncProgress,
  onUpdateSettings,
  onSyncPlaylist,
  onApplyGeminiChatJson,
  onRemoveDeletedPlaylistSongs,
  onImportData,
  onResetAllData,
  onNotify,
}: SettingsViewProps) {
  const [showYoutubeKey, setShowYoutubeKey] = useState(false);
  const [confirmResetAllOpen, setConfirmResetAllOpen] = useState(false);

  const [copiedManual, setCopiedManual] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [chatJsonInput, setChatJsonInput] = useState('');
  const [chatImportError, setChatImportError] = useState('');

  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    songs: Song[];
    history: HistoryEntry[];
    playlistInput?: string;
    playlistId?: string;
    geminiModel?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isBusy = syncProgress.phase === 'fetching_youtube';

  const incompleteSongs = useMemo(
    () =>
      songs.filter(
        (s) =>
          !s.isClassified ||
          (s.aiAnalysisVersion ?? 0) < CURRENT_AI_ANALYSIS_VERSION ||
          !s.titleReading?.trim() ||
          !s.artistReading?.trim()
      ),
    [songs]
  );

  const CHAT_CHUNK_SIZE = 25;
  const nextBatchSongs = useMemo(
    () => incompleteSongs.slice(0, CHAT_CHUNK_SIZE),
    [incompleteSongs]
  );

  const removedFromPlaylistCount = songs.filter(
    (s) => s.removedFromPlaylist
  ).length;

  const progressPercent =
    syncProgress.total > 0
      ? Math.min(
          100,
          Math.round((syncProgress.current / syncProgress.total) * 100)
        )
      : 0;

  const handleCopyManualPrompt = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(APP_MANUAL_PROMPT);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = APP_MANUAL_PROMPT;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedManual(true);
      onNotify(
        'success',
        '説明書作成用プロンプトをコピーしました。AIに貼り付けて送信してください。'
      );
      window.setTimeout(() => setCopiedManual(false), 2000);
    } catch {
      onNotify('error', 'クリップボードへのコピーに失敗しました。');
    }
  };

  const handleCopyNextPrompt = async () => {
    if (nextBatchSongs.length === 0) return;
    const prompt = buildGeminiChatPrompt(nextBatchSongs);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(prompt);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = prompt;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedPrompt(true);
      onNotify(
        'success',
        `${nextBatchSongs.length}曲分の指示文をコピーしました。AIに貼り付けてください。`
      );
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      onNotify('error', 'クリップボードへのコピーに失敗しました。');
    }
  };

  const handleApplyChatJson = () => {
    setChatImportError('');
    if (!chatJsonInput.trim()) {
      setChatImportError('AI から返ってきた JSON を貼り付けてください。');
      return;
    }
    try {
      onApplyGeminiChatJson(chatJsonInput);
      setChatJsonInput('');
      setCopiedPrompt(false);
    } catch (err) {
      setChatImportError(
        err instanceof Error
          ? err.message
          : 'JSON の読み込みに失敗しました。'
      );
    }
  };

  const handlePlaylistInputChange = (value: string) => {
    const extracted = extractPlaylistId(value);
    onUpdateSettings({
      ...settings,
      playlistInput: value,
      playlistId: extracted,
    });
  };

  const handleExportJson = () => {
    const payload = createExportPayload(songs, history, settings);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karaoke-backup-${formatDateFileStamp()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('success', `全${songs.length}曲のデータをJSONでエクスポートしました。`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const parsed = parseImportPayload(text);
        if (songs.length === 0 && history.length === 0) {
          onImportData(parsed, 'replace');
        } else {
          setPendingImport({
            fileName: file.name,
            ...parsed,
          });
        }
      } catch (err) {
        onNotify(
          'error',
          err instanceof Error
            ? err.message
            : 'JSONファイルの読み込みに失敗しました。'
        );
      }
    };
    reader.onerror = () => {
      onNotify('error', 'ファイルの読み込み中にエラーが発生しました。');
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="flex flex-1 flex-col space-y-4 px-4 pb-8 pt-4">
      {/* Header */}
      <header>
        <h1 className="text-lg font-bold tracking-tight text-white">設定</h1>
        <p className="text-xs text-[#A7A7A7]">
          抽選ルール・プレイリスト同期・AI音域整理・バックアップ
        </p>
      </header>

      {/* AI Manual Generator Prompt */}
      <section className="space-y-2.5 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#A7A7A7]" />
          <h2 className="text-sm font-semibold text-white">使い方・説明書</h2>
        </div>
        <p className="text-xs text-[#A7A7A7]">
          下のボタンからプロンプトをコピーしてAIに貼り付けると、このアプリの説明書を作成できます。
        </p>
        <button
          type="button"
          onClick={handleCopyManualPrompt}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-[#242424] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/50 hover:bg-[#2E2E2E]"
        >
          {copiedManual ? (
            <>
              <Check className="h-3.5 w-3.5 text-white" />
              コピーしました
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              説明書作成用プロンプトをコピー
            </>
          )}
        </button>
      </section>

      {/* Picker / Recording Settings */}
      <section className="space-y-3 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-4">
        <h2 className="text-sm font-semibold text-white">抽選・記録設定</h2>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2E2E2E] bg-[#121212] px-3.5 py-3">
          <div className="pr-2">
            <p className="text-xs font-medium text-white">
              今日すでに歌った曲を除外する
            </p>
            <p className="mt-0.5 text-[11px] text-[#A7A7A7]">
              履歴に入っている曲を抽選対象から外します
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={excludeSungToday}
            onClick={onToggleExcludeSungToday}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              excludeSungToday ? 'bg-white' : 'bg-[#3A3A3A]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full transition-transform ${
                excludeSungToday
                  ? 'translate-x-6 bg-[#121212]'
                  : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2E2E2E] bg-[#121212] px-3.5 py-3">
          <div className="pr-2">
            <p className="text-xs font-medium text-white">点数を記録する</p>
            <p className="mt-0.5 text-[11px] text-[#A7A7A7]">
              履歴・抽選画面で採点結果を記録・表示します
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.enableScoreRecording}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                enableScoreRecording: !settings.enableScoreRecording,
              })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              settings.enableScoreRecording ? 'bg-white' : 'bg-[#3A3A3A]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full transition-transform ${
                settings.enableScoreRecording
                  ? 'translate-x-6 bg-[#121212]'
                  : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>
      </section>

      {/* YouTube Playlist Settings */}
      <section className="space-y-4 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-4">
        <div>
          <h2 className="text-sm font-semibold text-white">
            YouTube プレイリスト設定
          </h2>
          <p className="mt-1 text-xs text-[#A7A7A7]">
            APIキーはこの端末のブラウザ（localStorage）のみに保存されます。
          </p>
        </div>

        {/* YouTube Data API v3 Key */}
        <div>
          <label
            htmlFor="youtube-api-key"
            className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
          >
            YouTube Data API v3 キー
          </label>
          <div className="relative">
            <input
              id="youtube-api-key"
              type={showYoutubeKey ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              value={settings.youtubeApiKey}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  youtubeApiKey: e.target.value,
                })
              }
              placeholder="AIzaSy..."
              className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] py-2.5 pl-3.5 pr-11 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowYoutubeKey((v) => !v)}
              aria-label={
                showYoutubeKey
                  ? 'YouTube APIキーを隠す'
                  : 'YouTube APIキーを表示'
              }
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#A7A7A7] hover:text-white"
            >
              {showYoutubeKey ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Playlist URL or ID */}
        <div>
          <label
            htmlFor="playlist-input"
            className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
          >
            YouTube Music プレイリストURL または ID
          </label>
          <input
            id="playlist-input"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={settings.playlistInput}
            onChange={(e) => handlePlaylistInputChange(e.target.value)}
            placeholder="https://music.youtube.com/playlist?list=PL..."
            className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
          />
          {settings.playlistInput.trim() && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
              {settings.playlistId ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />
                  <span className="truncate text-[#A7A7A7]">
                    抽出されたID:{' '}
                    <code className="font-mono text-white">
                      {settings.playlistId}
                    </code>
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#E5534B]" />
                  <span className="text-[#E5534B]">
                    list= パラメータまたは有効なプレイリストIDを検出できません
                  </span>
                </>
              )}
            </div>
          )}
          <p className="mt-1 text-[11px] text-[#737373]">
            ※ プレイリストの公開設定は「限定公開」または「公開」にしてください。
          </p>
        </div>

        {/* Removed songs handling toggle */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2E2E2E] bg-[#121212] px-3.5 py-3">
          <div className="pr-2">
            <p className="text-xs font-medium text-white">
              プレイリストから削除された曲を自動で消す
            </p>
            <p className="mt-0.5 text-[11px] text-[#737373]">
              OFFの場合、削除された曲も「プレイリスト外」として残します
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.removeDeletedOnSync}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                removeDeletedOnSync: !settings.removeDeletedOnSync,
              })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
              settings.removeDeletedOnSync ? 'bg-white' : 'bg-[#3A3A3A]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full transition-transform ${
                settings.removeDeletedOnSync
                  ? 'translate-x-6 bg-[#121212]'
                  : 'translate-x-1 bg-white'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Unified Sync + Gemini Chat Workflow Section */}
      <section className="space-y-4 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            プレイリスト同期・AI整理
          </h2>
          <span className="text-[11px] text-[#A7A7A7]">
            最終同期: {formatDateTime(settings.lastSyncedAt)}
          </span>
        </div>

        {/* Stats strip: 同期のみ / 分類済み */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-[#2E2E2E] bg-[#121212] px-3 py-2.5">
            <p className="text-[11px] text-[#A7A7A7]">同期のみ</p>
            <p
              className={`mt-0.5 text-base font-bold tabular-nums ${
                incompleteSongs.length > 0 ? 'text-[#E5534B]' : 'text-white'
              }`}
            >
              {incompleteSongs.length}
            </p>
          </div>
          <div className="rounded-xl border border-[#2E2E2E] bg-[#121212] px-3 py-2.5">
            <p className="text-[11px] text-[#A7A7A7]">分類済み</p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-white">
              {songs.length - incompleteSongs.length}
            </p>
          </div>
        </div>

        {/* Step 1: YouTube Sync */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={onSyncPlaylist}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3.5 text-sm font-bold text-[#121212] transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:bg-[#242424] disabled:text-[#737373]"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            YouTubeのプレイリストを同期
          </button>

          {syncProgress.phase !== 'idle' && (
            <div
              className={`rounded-xl border p-3.5 ${
                syncProgress.phase === 'error'
                  ? 'border-[#E5534B]/50 bg-[#E5534B]/10'
                  : 'border-[#2E2E2E] bg-[#121212]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`font-medium ${
                    syncProgress.phase === 'error'
                      ? 'text-[#E5534B]'
                      : 'text-white'
                  }`}
                >
                  {syncProgress.message}
                </span>
                {syncProgress.total > 0 && isBusy && (
                  <span className="shrink-0 tabular-nums text-[#A7A7A7]">
                    {progressPercent}%
                  </span>
                )}
              </div>

              {isBusy && (
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#242424]">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-300"
                    style={{
                      width:
                        syncProgress.total > 0 ? `${progressPercent}%` : '35%',
                    }}
                  />
                </div>
              )}

              {syncProgress.errorDetail && (
                <p className="mt-1.5 text-xs leading-relaxed text-[#E5534B]">
                  {syncProgress.errorDetail}
                </p>
              )}
            </div>
          )}

          {removedFromPlaylistCount > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2E2E2E] bg-[#121212] px-3.5 py-2.5">
              <p className="text-xs text-[#A7A7A7]">
                プレイリスト外になった曲が {removedFromPlaylistCount}曲 あります
              </p>
              <button
                type="button"
                onClick={onRemoveDeletedPlaylistSongs}
                className="shrink-0 rounded-full border border-[#2E2E2E] bg-[#242424] px-3 py-1 text-xs font-medium text-white hover:bg-[#2E2E2E]"
              >
                まとめて削除
              </button>
            </div>
          )}
        </div>

        {/* Step 2: AI Chat Enrichment */}
        <div className="space-y-3 border-t border-[#2E2E2E] pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white">
              AIで曲の音域・タグを整理
            </span>
            <span className="text-xs tabular-nums text-[#A7A7A7]">
              対象 {incompleteSongs.length}曲
            </span>
          </div>

          <p className="text-[11px] leading-relaxed text-[#A7A7A7]">
            指示文をコピー → AIに貼って送信 → 返答JSONを下に貼って反映
          </p>

          {nextBatchSongs.length === 0 ? (
            <div className="rounded-xl border border-[#2E2E2E] bg-[#121212] px-3.5 py-3 text-xs text-[#A7A7A7]">
              {songs.length === 0
                ? '先に上の「YouTubeのプレイリストを同期」を実行してください。'
                : 'すべて分類済みです。'}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleCopyNextPrompt}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-[#242424] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-white/50 hover:bg-[#2E2E2E]"
            >
              {copiedPrompt ? (
                <>
                  <Check className="h-3.5 w-3.5 text-white" />
                  コピーしました（{nextBatchSongs.length}曲分）
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  指示文をコピー（{nextBatchSongs.length}曲分）
                </>
              )}
            </button>
          )}

          <div className="space-y-2 pt-0.5">
            <textarea
              rows={4}
              value={chatJsonInput}
              onChange={(e) => {
                setChatJsonInput(e.target.value);
                if (chatImportError) setChatImportError('');
              }}
              placeholder="AI から返ってきた JSON を貼り付け"
              aria-label="AIの返答JSON貼り付け欄"
              className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] p-3 font-mono text-xs text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
            />

            {chatImportError && (
              <p className="text-xs text-[#E5534B]">{chatImportError}</p>
            )}

            <button
              type="button"
              disabled={!chatJsonInput.trim() || songs.length === 0}
              onClick={handleApplyChatJson}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-white/30 bg-[#242424] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2E2E2E] disabled:cursor-not-allowed disabled:border-[#2E2E2E] disabled:text-[#737373]"
            >
              結果を反映する
            </button>
          </div>
        </div>
      </section>

      {/* Data Management (Export / Import / Reset) */}
      <section className="space-y-3 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-4">
        <div>
          <h2 className="text-sm font-semibold text-white">
            データ移行・バックアップ
          </h2>
          <p className="mt-1 text-xs text-[#A7A7A7]">
            PCとスマホ間で全曲データ・タグ・履歴をJSONファイルで移行できます（APIキーは含まれません）。
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={songs.length === 0 && history.length === 0}
            className="flex items-center justify-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#242424] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#2E2E2E] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-4 w-4 text-[#A7A7A7]" />
            JSONエクスポート
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#242424] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#2E2E2E]"
          >
            <Upload className="h-4 w-4 text-[#A7A7A7]" />
            JSONインポート
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Danger Zone */}
        <div className="border-t border-[#2E2E2E] pt-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setConfirmResetAllOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#121212] px-4 py-2.5 text-xs font-medium text-[#E5534B] hover:border-[#E5534B]/50 hover:bg-[#E5534B]/10 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            全データを初期化
          </button>
        </div>
      </section>

      {/* Import Merge / Replace Modal */}
      {pendingImport && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPendingImport(null)}
        >
          <div
            className="w-full max-w-[420px] rounded-2xl border border-[#2E2E2E] bg-[#181818] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-white">
              インポート方法を選択
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A7A7A7]">
              ファイル「{pendingImport.fileName}」から 曲データ{' '}
              <span className="font-semibold text-white">
                {pendingImport.songs.length}曲
              </span>{' '}
              / 履歴{' '}
              <span className="font-semibold text-white">
                {pendingImport.history.length}件
              </span>{' '}
              を読み込みました。
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  onImportData(pendingImport, 'merge');
                  setPendingImport(null);
                }}
                className="w-full rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#121212] hover:bg-neutral-200"
              >
                既存データと統合する（マージ）
              </button>
              <button
                type="button"
                onClick={() => {
                  onImportData(pendingImport, 'replace');
                  setPendingImport(null);
                }}
                className="w-full rounded-full border border-[#2E2E2E] bg-[#242424] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2E2E2E]"
              >
                現在のデータを上書きする
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="w-full rounded-full px-4 py-2 text-xs text-[#A7A7A7] hover:text-white"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset All Confirm Modal */}
      <ConfirmModal
        isOpen={confirmResetAllOpen}
        title="全データを初期化"
        description="保存されているすべての曲データ、タグ情報、歌唱履歴、設定をブラウザから完全に削除します。この操作は取り消せません。"
        confirmLabel="完全に初期化する"
        isDanger
        onConfirm={() => {
          onResetAllData();
          setConfirmResetAllOpen(false);
        }}
        onCancel={() => setConfirmResetAllOpen(false)}
      />
    </div>
  );
}
