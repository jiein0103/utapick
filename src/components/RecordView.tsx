import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Download,
  FolderOpen,
  HardDrive,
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
import {
  supportsLocalFolderPicker,
  type DirectoryHandleLike,
  type StoredRecording,
} from '../utils/recordingStorage';
import { ConfirmModal } from './ConfirmModal';

interface RecordViewProps {
  pickedSongTitle: string | null;
  isRecording: boolean;
  isEncoding: boolean;
  elapsedSec: number;
  recordings: StoredRecording[];
  latestRecording: StoredRecording | null;
  localFolderHandle: DirectoryHandleLike | null;
  onStartRecording: (customTitle?: string) => void;
  onStopRecording: () => void;
  onRenameRecording: (id: string, nextTitle: string) => Promise<void>;
  onDeleteRecording: (id: string) => Promise<void>;
  onClearRecordings: () => Promise<void>;
  onPickLocalFolder: () => Promise<void>;
  onClearLocalFolder: () => Promise<void>;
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

interface InlineAudioPlayerProps {
  blob: Blob;
  autoPlay?: boolean;
}

function InlineAudioPlayer({ blob, autoPlay = false }: InlineAudioPlayerProps) {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    setAudioUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  if (!audioUrl) return null;

  return (
    <audio
      controls
      autoPlay={autoPlay}
      src={audioUrl}
      preload="metadata"
      className="h-10 w-full"
    />
  );
}

export function RecordView({
  pickedSongTitle,
  isRecording,
  isEncoding,
  elapsedSec,
  recordings,
  latestRecording,
  localFolderHandle,
  onStartRecording,
  onStopRecording,
  onRenameRecording,
  onDeleteRecording,
  onClearRecordings,
  onPickLocalFolder,
  onClearLocalFolder,
}: RecordViewProps) {
  const [viewMode, setViewMode] = useState<'recorder' | 'folder'>('recorder');
  const [titleInput, setTitleInput] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const canPickLocalFolder = useMemo(() => supportsLocalFolderPicker(), []);

  // 抽選曲が変わったら、録音前かつ未入力なら曲名を自動セット
  useEffect(() => {
    if (!isRecording && pickedSongTitle) {
      setTitleInput(pickedSongTitle);
    }
  }, [pickedSongTitle, isRecording]);

  const totalSizeBytes = useMemo(
    () => recordings.reduce((sum, item) => sum + item.sizeBytes, 0),
    [recordings]
  );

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
              onClick={() => setViewMode('recorder')}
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

        {/* PC向け：ローカル実フォルダへの自動保存設定（対応ブラウザのみ表示） */}
        {canPickLocalFolder && (
          <div className="mb-3.5 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7]">
                  <HardDrive className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">
                    PC保存先フォルダ
                  </p>
                  <p className="truncate text-[11px] text-[#A7A7A7]">
                    {localFolderHandle
                      ? `自動保存先: ${localFolderHandle.name}`
                      : '指定するとPCの1フォルダへ自動保存'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void onPickLocalFolder();
                  }}
                  className="rounded-full border border-[#2E2E2E] bg-[#242424] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2E2E2E]"
                >
                  {localFolderHandle ? '変更' : '選択'}
                </button>
                {localFolderHandle && (
                  <button
                    type="button"
                    onClick={() => {
                      void onClearLocalFolder();
                    }}
                    aria-label="PC保存先フォルダを解除"
                    className="rounded-full p-1.5 text-[#A7A7A7] transition-colors hover:bg-[#242424] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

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
                          aria-label="名前を変更"
                          title="名前を変更"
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
                    <div className="mt-3 rounded-xl border border-[#2E2E2E] bg-[#121212] p-2">
                      <InlineAudioPlayer blob={item.blob} autoPlay />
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
          description="アプリ内の録音フォルダに保存されているMP3をすべて削除します。"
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

  return (
    <div className="flex flex-1 flex-col gap-3.5 px-4 pb-6 pt-4">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold tracking-tight text-white">記録</h1>
        <button
          type="button"
          onClick={() => setViewMode('folder')}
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
        {/* Title input */}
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
        <div className="my-6 text-center">
          <p
            className={`text-4xl font-bold tracking-tight tabular-nums ${
              isRecording ? 'text-[#E5534B]' : 'text-white'
            }`}
          >
            {formatRecordingDuration(elapsedSec)}
          </p>
          <p className="mt-1.5 text-xs text-[#A7A7A7]">
            {isRecording
              ? '録音中（停止すると自動でMP3に変換してフォルダへ保存します）'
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
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#A7A7A7]">
                直前の録音（フォルダに保存済み）
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-white">
                {latestRecording.title}.mp3
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-[#737373]">
                {formatRecordingDuration(latestRecording.durationSec)} ・{' '}
                {formatSizeMb(latestRecording.sizeBytes)}
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-[#2E2E2E] bg-[#121212] p-2">
            <InlineAudioPlayer blob={latestRecording.blob} />
          </div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setViewMode('folder')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#121212] transition-colors hover:bg-neutral-200"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              録音フォルダへ
            </button>
            <button
              type="button"
              onClick={() => downloadMp3Recording(latestRecording)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#242424] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2E2E2E]"
            >
              <Download className="h-3.5 w-3.5" />
              端末に保存
            </button>
          </div>
        </section>
      )}

      {/* Jump to Folder Card */}
      <button
        type="button"
        onClick={() => setViewMode('folder')}
        className="flex items-center justify-between gap-3 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-4 text-left transition-colors hover:bg-[#242424]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#242424] text-white">
            <FolderOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">録音フォルダを開く</p>
            <p className="mt-0.5 text-xs tabular-nums text-[#A7A7A7]">
              保存済み {recordings.length}件
              {recordings.length > 0 ? `（合計 ${formatSizeMb(totalSizeBytes)}）` : ''}
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-[#737373]" />
      </button>
    </div>
  );
}
