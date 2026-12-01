import { useEffect, useState } from 'react';
import { FolderPlus, Trash2 } from 'lucide-react';
import {
  formatRecordingDuration,
  sanitizeAudioFileName,
} from '../hooks/useAudioRecorder';
import type { StoredRecording } from '../utils/recordingStorage';
import { AudioPlayer } from './AudioPlayer';

interface RecordingConfirmModalProps {
  recording: StoredRecording | null;
  onSave: (recording: StoredRecording) => Promise<void>;
  onDiscard: () => void;
}

export function RecordingConfirmModal({
  recording,
  onSave,
  onDiscard,
}: RecordingConfirmModalProps) {
  const [title, setTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (recording) {
      setTitle(recording.title);
      setIsSaving(false);
    }
  }, [recording]);

  if (!recording) return null;

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const cleaned = sanitizeAudioFileName(title) || recording.title;
      await onSave({
        ...recording,
        title: cleaned,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recording-confirm-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#2E2E2E] bg-[#181818] p-5 shadow-2xl">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="recording-confirm-title"
            className="text-base font-semibold text-white"
          >
            録音を保存しますか？
          </h2>
          <span className="text-xs font-medium tabular-nums text-[#A7A7A7]">
            {formatRecordingDuration(recording.durationSec)}
          </span>
        </div>

        {/* 試聴プレイヤー */}
        <div className="mt-3.5">
          <AudioPlayer
            blob={recording.blob}
            fallbackDurationSec={recording.durationSec}
          />
        </div>

        {/* ファイル名 */}
        <div className="mt-3.5">
          <label
            htmlFor="recording-confirm-name"
            className="mb-1 block text-xs font-medium text-[#A7A7A7]"
          >
            ファイル名
          </label>
          <input
            id="recording-confirm-name"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={isSaving}
            className="w-full rounded-xl border border-[#2E2E2E] bg-[#121212] px-3 py-2 text-sm text-white focus:border-white/40 focus:outline-none disabled:opacity-60"
          />
        </div>

        {/* 削除 / 保存 ボタン */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={onDiscard}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#242424] px-4 py-2.5 text-sm font-semibold text-[#E5534B] transition-colors hover:border-[#E5534B]/50 hover:bg-[#E5534B]/10 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            <span>削除</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              void handleSave();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#121212] transition-colors hover:bg-neutral-200 disabled:opacity-50"
          >
            <FolderPlus className="h-4 w-4" />
            <span>{isSaving ? '保存中...' : '保存'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
