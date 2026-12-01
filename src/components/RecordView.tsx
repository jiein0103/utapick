import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Download,
  FolderOpen,
  Loader2,
  Mic,
  Play,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatRecordingDuration,
  sanitizeAudioFileName,
} from '../hooks/useAudioRecorder';
import type { StoredRecording } from '../utils/recordingStorage';
import { AudioPlayer } from './AudioPlayer';
import { ConfirmModal } from './ConfirmModal';

interface RecordViewProps {
  pickedSongTitle: string | null;
  isRecording: boolean;
  isEncoding: boolean;
  elapsedSec: number;
  recordings: StoredRecording[];
  onStartRecording: (customTitle?: string) => void;
  onStopRecording: () => void;
  onDeleteRecordings: (ids: string[]) => Promise<void>;
  onClearRecordings: () => Promise<void>;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 2000);
}

export function RecordView({
  pickedSongTitle,
  isRecording,
  isEncoding,
  elapsedSec,
  recordings,
  onStartRecording,
  onStopRecording,
  onDeleteRecordings,
  onClearRecordings,
}: RecordViewProps) {
  const [viewMode, setViewMode] = useState<'recorder' | 'folder'>('recorder');
  const [titleInput, setTitleInput] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDownloading, setIsDownloading] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // 抽選結果が変わったら録音前タイトルに自動反映
  useEffect(() => {
    if (!isRecording && pickedSongTitle) {
      setTitleInput(pickedSongTitle);
    }
  }, [pickedSongTitle, isRecording]);

  // 存在しなくなったIDを選択状態から除外
  useEffect(() => {
    const validIds = new Set(recordings.map((r) => r.id));
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      for (const id of prev) {
        if (validIds.has(id)) next.add(id);
      }
      return next.size === prev.size ? prev : next;
    });
  }, [recordings]);

  const selectedRecordings = useMemo(
    () => recordings.filter((item) => selectedIds.has(item.id)),
    [recordings, selectedIds]
  );

  const hasSelection = selectedRecordings.length > 0;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDownloadTargets = async () => {
    const targets = hasSelection ? selectedRecordings : recordings;
    if (targets.length === 0 || isDownloading) return;

    setIsDownloading(true);
    try {
      for (let i = 0; i < targets.length; i += 1) {
        const item = targets[i];
        const safeName = sanitizeAudioFileName(item.title) || 'UtaPick録音';
        triggerBlobDownload(item.blob, `${safeName}.mp3`);
        if (i < targets.length - 1) {
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, 350);
          });
        }
      }
    } finally {
      setIsDownloading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (hasSelection) {
      const idsToDelete = selectedRecordings.map((item) => item.id);
      if (playingId && selectedIds.has(playingId)) {
        setPlayingId(null);
      }
      await onDeleteRecordings(idsToDelete);
      setSelectedIds(new Set());
    } else {
      setPlayingId(null);
      setSelectedIds(new Set());
      await onClearRecordings();
    }
    setConfirmDeleteOpen(false);
  };

  const handleStart = () => {
    onStartRecording(titleInput.trim() || pickedSongTitle || undefined);
  };

  if (viewMode === 'folder') {
    return (
      <div className="flex flex-1 flex-col px-4 pb-6 pt-4">
        {/* Folder Header */}
        <header className="flex items-center justify-between gap-2 pb-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedIds(new Set());
                setViewMode('recorder');
              }}
              aria-label="録音画面へ戻る"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#181818] text-white transition-colors hover:bg-[#242424]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-baseline gap-2">
              <h1 className="truncate text-lg font-bold tracking-tight text-white">
                録音フォルダ
              </h1>
              {hasSelection ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-xs font-semibold tabular-nums text-white">
                    {selectedRecordings.length}件選択
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="rounded-full border border-[#2E2E2E] bg-[#181818] px-2 py-0.5 text-[11px] font-medium text-[#A7A7A7] hover:text-white"
                  >
                    解除
                  </button>
                </div>
              ) : (
                <span className="shrink-0 text-sm font-medium tabular-nums text-[#A7A7A7]">
                  {recordings.length}件
                </span>
              )}
            </div>
          </div>

          {recordings.length > 0 && (
            <div className="flex shrink-0 items-center gap-1.5">
              {/* 全部 / 選択のみダウンロード */}
              <button
                type="button"
                disabled={isDownloading}
                onClick={() => {
                  void handleDownloadTargets();
                }}
                aria-label={
                  hasSelection
                    ? `選択した${selectedRecordings.length}件をダウンロード`
                    : 'すべての録音をダウンロード'
                }
                title={
                  hasSelection
                    ? `選択した${selectedRecordings.length}件をダウンロード`
                    : 'すべてダウンロード'
                }
                className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
                  hasSelection
                    ? 'border-white bg-white text-[#121212] hover:bg-neutral-200'
                    : 'border-[#2E2E2E] bg-[#181818] text-white hover:bg-[#242424]'
                }`}
              >
                {isDownloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
              </button>

              {/* 全部 / 選択のみ削除 */}
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label={
                  hasSelection
                    ? `選択した${selectedRecordings.length}件を削除`
                    : 'すべての録音を削除'
                }
                title={
                  hasSelection
                    ? `選択した${selectedRecordings.length}件を削除`
                    : 'すべて削除'
                }
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#181818] text-[#E5534B] transition-colors hover:border-[#E5534B]/50 hover:bg-[#E5534B]/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </header>

        {/* Recording List */}
        {recordings.length === 0 ? (
          <div className="my-auto rounded-2xl border border-[#2E2E2E] bg-[#181818] px-5 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7]">
              <FolderOpen className="h-5 w-5" />
            </div>
            <p className="mt-3.5 text-sm font-medium text-[#A7A7A7]">
              録音フォルダは空です
            </p>
            <button
              type="button"
              onClick={() => setViewMode('recorder')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#121212] transition-colors hover:bg-neutral-200"
            >
              <Mic className="h-3.5 w-3.5" />
              録音画面へ戻る
            </button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {recordings.map((item) => {
              const isPlaying = playingId === item.id;
              const isSelected = selectedIds.has(item.id);

              return (
                <li
                  key={item.id}
                  className={`rounded-2xl border p-3 transition-colors ${
                    isSelected
                      ? 'border-white/40 bg-[#202020]'
                      : 'border-[#2E2E2E] bg-[#181818]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* 選択トグル（チェック＋タイトル＆時間エリア全体で押しやすい） */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      onClick={() => toggleSelect(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? 'border-white bg-white text-[#121212]'
                            : 'border-[#737373] bg-transparent'
                        }`}
                      >
                        {isSelected && (
                          <Check className="h-3 w-3" strokeWidth={3} />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-[#A7A7A7]">
                          {formatRecordingDuration(item.durationSec)}
                        </p>
                      </div>
                    </button>

                    {/* 大きめの再生ボタン（一番右） */}
                    <button
                      type="button"
                      onClick={() => setPlayingId(isPlaying ? null : item.id)}
                      aria-label={isPlaying ? 'プレイヤーを閉じる' : '再生'}
                      title={isPlaying ? '閉じる' : '再生'}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors active:scale-95 ${
                        isPlaying
                          ? 'border-white bg-white text-[#121212]'
                          : 'border-white/20 bg-[#242424] text-white hover:bg-[#2E2E2E]'
                      }`}
                    >
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </button>
                  </div>

                  {isPlaying && (
                    <div className="mt-3">
                      <AudioPlayer
                        blob={item.blob}
                        fallbackDurationSec={item.durationSec}
                        autoPlay
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <ConfirmModal
          isOpen={confirmDeleteOpen}
          title={
            hasSelection
              ? `選択した${selectedRecordings.length}件を削除`
              : '録音フォルダをすべて削除'
          }
          description={
            hasSelection
              ? '選択中の録音を削除します。'
              : '録音フォルダに保存されている録音をすべて削除します。'
          }
          confirmLabel={hasSelection ? '選択を削除' : 'すべて削除'}
          isDanger
          onConfirm={() => {
            void handleConfirmDelete();
          }}
          onCancel={() => setConfirmDeleteOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3.5 px-4 pb-6 pt-4">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold tracking-tight text-white">記録</h1>
      </header>

      {/* Recorder Card */}
      <section className="rounded-2xl border border-[#2E2E2E] bg-[#181818] p-5">
        {/* ファイル名入力（デフォルトは抽選結果） */}
        <div>
          <label
            htmlFor="record-title-input"
            className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
          >
            録音ファイル名
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="record-title-input"
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              disabled={isRecording || isEncoding}
              placeholder="曲名など（空欄なら日時で自動命名）"
              className="min-w-0 flex-1 rounded-xl border border-[#2E2E2E] bg-[#121212] px-3 py-2 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none disabled:opacity-60"
            />
            {titleInput && !isRecording && !isEncoding && (
              <button
                type="button"
                onClick={() => setTitleInput('')}
                aria-label="タイトルをクリア"
                className="rounded-full p-1.5 text-[#737373] hover:bg-[#242424] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* 録音中のみ秒数タイマーを表示 */}
        {isRecording ? (
          <div className="my-5 text-center">
            <p className="text-4xl font-bold tracking-tight tabular-nums text-[#E5534B]">
              {formatRecordingDuration(elapsedSec)}
            </p>
            <p className="mt-1.5 text-xs text-[#A7A7A7]">録音中</p>
          </div>
        ) : (
          <p className="my-4 text-center text-xs text-[#A7A7A7]">
            {isEncoding ? '処理中...' : '録音をブラウザに一時保存'}
          </p>
        )}

        {/* Record / Stop CTA */}
        {isRecording ? (
          <button
            type="button"
            onClick={onStopRecording}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E5534B]/50 bg-[#E5534B] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#d9463e]"
          >
            <Square className="h-4 w-4 fill-current" />
            <span>録音を停止</span>
          </button>
        ) : isEncoding ? (
          <button
            type="button"
            disabled
            className="flex w-full cursor-wait items-center justify-center gap-2 rounded-full border border-[#2E2E2E] bg-[#242424] px-6 py-3.5 text-sm font-semibold text-[#A7A7A7]"
          >
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>処理中...</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStart}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-[#121212] transition-colors hover:bg-neutral-200"
          >
            <Mic className="h-4 w-4" />
            <span>録音を開始</span>
          </button>
        )}
      </section>

      {/* 録音フォルダへ飛ぶボタン（ここ1箇所のみ） */}
      <button
        type="button"
        onClick={() => {
          setSelectedIds(new Set());
          setViewMode('folder');
        }}
        className="flex items-center justify-between gap-3 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-4 text-left transition-colors hover:bg-[#242424]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#242424] text-white">
            <FolderOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">録音フォルダ</p>
            <p className="mt-0.5 text-xs tabular-nums text-[#A7A7A7]">
              保存済み {recordings.length}件
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#737373]" />
      </button>
    </div>
  );
}
