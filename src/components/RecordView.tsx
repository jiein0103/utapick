import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FolderOpen,
  Loader2,
  Mic,
  Pencil,
  Play,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatRecordingDuration,
  sanitizeAudioFileName,
} from '../hooks/useAudioRecorder';
import { formatDateTime } from '../utils/format';
import type { StoredRecording } from '../utils/recordingStorage';
import { AudioPlayer } from './AudioPlayer';
import { ConfirmModal } from './ConfirmModal';

interface RecordViewProps {
  pickedSongTitle: string | null;
  isRecording: boolean;
  isEncoding: boolean;
  elapsedSec: number;
  recordings: StoredRecording[];
  latestRecording: StoredRecording | null;
  onStartRecording: (customTitle?: string) => void;
  onStopRecording: () => void;
  onRenameRecording: (id: string, nextTitle: string) => Promise<void>;
  onDeleteRecording: (id: string) => Promise<void>;
  onClearRecordings: () => Promise<void>;
}

function formatSizeMb(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(2)} MB`;
}

function downloadMp3Recording(recording: StoredRecording) {
  const url = URL.createObjectURL(recording.blob);
  const link = document.createElement('a');
  const safeName = sanitizeAudioFileName(recording.title) || 'UtaPick録音';
  link.href = url;
  link.download = `${safeName}.mp3`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export function RecordView({
  pickedSongTitle,
  isRecording,
  isEncoding,
  elapsedSec,
  recordings,
  latestRecording,
  onStartRecording,
  onStopRecording,
  onRenameRecording,
  onDeleteRecording,
  onClearRecordings,
}: RecordViewProps) {
  const [viewMode, setViewMode] = useState<'recorder' | 'folder'>('recorder');
  const [titleInput, setTitleInput] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  // 抽選結果が変わったら録音前タイトルに自動反映
  useEffect(() => {
    if (!isRecording && pickedSongTitle) {
      setTitleInput(pickedSongTitle);
    }
  }, [pickedSongTitle, isRecording]);

  const handleStart = () => {
    onStartRecording(titleInput.trim() || pickedSongTitle || undefined);
  };

  const handleCommitRename = async (id: string) => {
    const cleaned = sanitizeAudioFileName(editingTitle);
    if (cleaned) {
      await onRenameRecording(id, cleaned);
    }
    setEditingId(null);
    setEditingTitle('');
  };

  if (viewMode === 'folder') {
    return (
      <div className="flex flex-1 flex-col px-4 pb-6 pt-4">
        {/* Folder Header */}
        <header className="flex items-center justify-between gap-2 pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setViewMode('recorder');
              }}
              aria-label="録音画面へ戻る"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#181818] text-white transition-colors hover:bg-[#242424]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex items-baseline gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">
                録音フォルダ
              </h1>
              <span className="text-sm font-medium tabular-nums text-[#A7A7A7]">
                {recordings.length}件
              </span>
            </div>
          </div>

          {recordings.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              aria-label="録音フォルダをすべて削除"
              title="録音フォルダをすべて削除"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#181818] text-[#E5534B] transition-colors hover:border-[#E5534B]/50 hover:bg-[#E5534B]/10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </header>

        {/* MP3 List */}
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
              const isEditing = editingId === item.id;

              return (
                <li
                  key={item.id}
                  className="rounded-2xl border border-[#2E2E2E] bg-[#181818] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                void handleCommitRename(item.id);
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            autoFocus
                            className="min-w-0 flex-1 rounded-lg border border-white/40 bg-[#121212] px-2.5 py-1 text-sm text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              void handleCommitRename(item.id);
                            }}
                            aria-label="名前を保存"
                            className="rounded-full bg-white p-1.5 text-[#121212]"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="キャンセル"
                            className="rounded-full border border-[#2E2E2E] bg-[#242424] p-1.5 text-[#A7A7A7]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <p className="break-words text-sm font-semibold text-white">
                          {item.title}
                          <span className="ml-0.5 text-xs font-normal text-[#737373]">
                            .mp3
                          </span>
                        </p>
                      )}

                      <p className="mt-1 text-[11px] tabular-nums text-[#A7A7A7]">
                        {formatDateTime(item.createdAt)} ・{' '}
                        {formatRecordingDuration(item.durationSec)} ・{' '}
                        {formatSizeMb(item.sizeBytes)}
                      </p>
                    </div>

                    {!isEditing && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setPlayingId(isPlaying ? null : item.id)
                          }
                          aria-label={isPlaying ? 'プレイヤーを閉じる' : '再生'}
                          title={isPlaying ? '閉じる' : '再生'}
                          className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                            isPlaying
                              ? 'border-white bg-white text-[#121212]'
                              : 'border-[#2E2E2E] bg-[#242424] text-white hover:bg-[#2E2E2E]'
                          }`}
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditingTitle(item.title);
                          }}
                          aria-label="ファイル名を変更"
                          title="ファイル名を変更"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7] transition-colors hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadMp3Recording(item)}
                          aria-label="MP3をダウンロード"
                          title="MP3をダウンロード"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7] transition-colors hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (playingId === item.id) setPlayingId(null);
                            void onDeleteRecording(item.id);
                          }}
                          aria-label="削除"
                          title="削除"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#737373] transition-colors hover:border-[#E5534B]/40 hover:bg-[#E5534B]/10 hover:text-[#E5534B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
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
          isOpen={confirmClearOpen}
          title="録音フォルダを空にする"
          description="録音フォルダに保存されているMP3をすべて削除します。"
          confirmLabel="すべて削除"
          isDanger
          onConfirm={() => {
            setPlayingId(null);
            void onClearRecordings();
            setConfirmClearOpen(false);
          }}
          onCancel={() => setConfirmClearOpen(false)}
        />
      </div>
    );
  }

  const isEditingLatest =
    latestRecording !== null && editingId === latestRecording.id;

  return (
    <div className="flex flex-1 flex-col gap-3.5 px-4 pb-6 pt-4">
      {/* Header（録音フォルダへ飛ぶボタンはここ1箇所のみ） */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold tracking-tight text-white">記録</h1>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setViewMode('folder');
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#181818] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#242424]"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span>録音フォルダ</span>
          <span className="tabular-nums text-[#A7A7A7]">
            ({recordings.length})
          </span>
        </button>
      </header>

      {/* Recorder Card */}
      <section className="rounded-2xl border border-[#2E2E2E] bg-[#181818] p-5">
        {/* ファイル名入力（デフォルトは抽選結果） */}
        <div>
          <label
            htmlFor="record-title-input"
            className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
          >
            録音ファイル名（MP3）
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

        {/* Timer & Status */}
        <div className="my-5 text-center">
          <p
            className={`text-4xl font-bold tracking-tight tabular-nums ${
              isRecording ? 'text-[#E5534B]' : 'text-white'
            }`}
          >
            {formatRecordingDuration(elapsedSec)}
          </p>
          <p className="mt-1.5 text-xs text-[#A7A7A7]">
            {isRecording
              ? '録音中（停止すると自動でMP3保存します）'
              : isEncoding
                ? 'MP3へ変換して録音フォルダに保存中...'
                : 'MP3形式で録音し、録音フォルダへ自動保存します'}
          </p>
        </div>

        {/* Record / Stop CTA */}
        {isRecording ? (
          <button
            type="button"
            onClick={onStopRecording}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E5534B]/50 bg-[#E5534B] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#d9463e]"
          >
            <Square className="h-4 w-4 fill-current" />
            <span>録音を停止してMP3保存</span>
          </button>
        ) : isEncoding ? (
          <button
            type="button"
            disabled
            className="flex w-full cursor-wait items-center justify-center gap-2 rounded-full border border-[#2E2E2E] bg-[#242424] px-6 py-3.5 text-sm font-semibold text-[#A7A7A7]"
          >
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>MP3変換中...</span>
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

      {/* Latest Saved Recording Preview */}
      {latestRecording && !isRecording && !isEncoding && (
        <section className="rounded-2xl border border-[#2E2E2E] bg-[#181818] p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-[#A7A7A7]">
                直前の録音（フォルダに保存済み）
              </p>

              {isEditingLatest ? (
                <div className="mt-1 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        void handleCommitRename(latestRecording.id);
                      } else if (e.key === 'Escape') {
                        setEditingId(null);
                      }
                    }}
                    autoFocus
                    className="min-w-0 flex-1 rounded-lg border border-white/40 bg-[#121212] px-2.5 py-1 text-sm text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void handleCommitRename(latestRecording.id);
                    }}
                    aria-label="名前を保存"
                    className="rounded-full bg-white p-1.5 text-[#121212]"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    aria-label="キャンセル"
                    className="rounded-full border border-[#2E2E2E] bg-[#242424] p-1.5 text-[#A7A7A7]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <p className="mt-0.5 break-words text-sm font-semibold text-white">
                  {latestRecording.title}
                  <span className="ml-0.5 text-xs font-normal text-[#737373]">
                    .mp3
                  </span>
                </p>
              )}

              <p className="mt-0.5 text-[11px] tabular-nums text-[#737373]">
                {formatRecordingDuration(latestRecording.durationSec)} ・{' '}
                {formatSizeMb(latestRecording.sizeBytes)}
              </p>
            </div>

            {!isEditingLatest && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(latestRecording.id);
                    setEditingTitle(latestRecording.title);
                  }}
                  aria-label="ファイル名を変更"
                  title="ファイル名を変更"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7] transition-colors hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => downloadMp3Recording(latestRecording)}
                  aria-label="MP3を端末に保存"
                  title="MP3を端末に保存"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7] transition-colors hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-3">
            <AudioPlayer
              blob={latestRecording.blob}
              fallbackDurationSec={latestRecording.durationSec}
            />
          </div>
        </section>
      )}
    </div>
  );
}
