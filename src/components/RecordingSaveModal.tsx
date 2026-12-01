import { useEffect, useMemo, useState } from 'react';
import { Download, Share2, Trash2, X } from 'lucide-react';
import {
  formatRecordingDuration,
  sanitizeAudioFileName,
  type RecordedAudio,
} from '../hooks/useAudioRecorder';

interface RecordingSaveModalProps {
  recording: RecordedAudio | null;
  onDiscard: () => void;
}

export function RecordingSaveModal({
  recording,
  onDiscard,
}: RecordingSaveModalProps) {
  const [fileName, setFileName] = useState('');
  const [hasSaved, setHasSaved] = useState(false);

  useEffect(() => {
    if (recording) {
      setFileName(recording.suggestedBaseName);
      setHasSaved(false);
    }
  }, [recording]);

  const canNativeShare = useMemo(() => {
    if (!recording || typeof navigator === 'undefined') return false;
    if (typeof navigator.share !== 'function') return false;
    if (typeof navigator.canShare !== 'function') return false;
    try {
      const sampleFile = new File(
        [recording.blob],
        `recording.${recording.extension}`,
        { type: recording.mimeType }
      );
      return navigator.canShare({ files: [sampleFile] });
    } catch {
      return false;
    }
  }, [recording]);

  if (!recording) return null;

  const getFinalFileName = () => {
    const cleaned =
      sanitizeAudioFileName(fileName) || recording.suggestedBaseName;
    return `${cleaned}.${recording.extension}`;
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = recording.url;
    link.download = getFinalFileName();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setHasSaved(true);
  };

  const handleShare = async () => {
    try {
      const file = new File([recording.blob], getFinalFileName(), {
        type: recording.mimeType,
      });
      await navigator.share({
        files: [file],
        title: getFinalFileName(),
      });
      setHasSaved(true);
    } catch {
      // ユーザーキャンセル時は何もしない
    }
  };

  const sizeMb = (recording.blob.size / (1024 * 1024)).toFixed(2);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recording-save-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#2E2E2E] bg-[#181818] p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              id="recording-save-modal-title"
              className="text-base font-semibold text-white"
            >
              録音を保存
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-[#A7A7A7]">
              {formatRecordingDuration(recording.durationSec)} /{' '}
              {recording.extension.toUpperCase()} / {sizeMb} MB
            </p>
          </div>
          <button
            type="button"
            onClick={onDiscard}
            aria-label="閉じて破棄"
            className="rounded-full p-1.5 text-[#A7A7A7] transition-colors hover:bg-[#242424] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 試聴プレイヤー */}
        <div className="mt-4 rounded-xl border border-[#2E2E2E] bg-[#121212] p-2.5">
          <audio
            controls
            src={recording.url}
            className="h-10 w-full"
            preload="metadata"
          />
        </div>

        {/* ファイル名編集 */}
        <div className="mt-4">
          <label
            htmlFor="recording-filename-input"
            className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
          >
            ファイル名
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="recording-filename-input"
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-[#2E2E2E] bg-[#121212] px-3 py-2 text-sm text-white focus:border-white/50 focus:outline-none"
            />
            <span className="shrink-0 text-xs font-medium text-[#737373]">
              .{recording.extension}
            </span>
          </div>
        </div>

        {/* アクション */}
        <div className="mt-5 flex flex-col gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#121212] transition-colors hover:bg-neutral-200"
            >
              <Download className="h-4 w-4" />
              端末に保存
            </button>
            {canNativeShare && (
              <button
                type="button"
                onClick={handleShare}
                aria-label="共有"
                title="共有"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#242424] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2E2E2E]"
              >
                <Share2 className="h-4 w-4" />
                共有
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onDiscard}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#181818] px-4 py-2 text-xs font-medium text-[#A7A7A7] transition-colors hover:border-[#E5534B]/40 hover:bg-[#E5534B]/10 hover:text-[#E5534B]"
          >
            {hasSaved ? (
              '閉じる'
            ) : (
              <>
                <Trash2 className="h-3.5 w-3.5" />
                保存せず破棄して閉じる
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
