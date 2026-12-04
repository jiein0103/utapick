import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { HistoryEntry } from '../types';
import {
  formatFiveDigitScorePreview,
  parseScoreInput,
} from '../utils/score';

interface ScoreInputModalProps {
  entry: HistoryEntry | null;
  onClose: () => void;
  onSave: (entryId: string, score: number | null) => void;
}

export function ScoreInputModal({
  entry,
  onClose,
  onSave,
}: ScoreInputModalProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!entry) return;
    setValue(
      entry.score !== null && entry.score !== undefined
        ? String(entry.score)
        : ''
    );
    setError('');
  }, [entry]);

  if (!entry) return null;

  const autoDecimalPreview = formatFiveDigitScorePreview(value);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseScoreInput(value);
    if (!parsed.ok) {
      setError(parsed.error ?? '点数の入力形式を確認してください。');
      return;
    }

    onSave(entry.entryId, parsed.value);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="score-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] rounded-2xl border border-[#2E2E2E] bg-[#181818] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="score-modal-title"
              className="text-base font-semibold text-white"
            >
              点数を記録
            </h2>
            <p className="mt-0.5 truncate text-xs text-[#A7A7A7]">
              {entry.title} / {entry.artist}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="rounded-full p-1 text-[#A7A7A7] hover:bg-[#242424] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-[#E5534B]/50 bg-[#E5534B]/10 px-3 py-2 text-xs text-[#E5534B]">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="score-input-field"
              className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
            >
              採点結果
            </label>
            <div className="flex items-center gap-2">
              <input
                id="score-input-field"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                autoFocus
                placeholder="例: 89.764 / 89764"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError('');
                }}
                className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2.5 text-lg font-semibold tabular-nums text-white placeholder:text-sm placeholder:font-normal placeholder:text-[#737373] focus:border-white/40 focus:outline-none"
              />
              <span className="shrink-0 text-sm font-medium text-[#A7A7A7]">
                点
              </span>
            </div>
            {autoDecimalPreview && (
              <p className="mt-1.5 text-xs tabular-nums text-[#1DB954]">
                → {autoDecimalPreview}点 として登録されます
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#2E2E2E] bg-[#242424] px-4 py-2 text-sm font-medium text-white hover:bg-[#2E2E2E]"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="rounded-full bg-white px-5 py-2 text-sm font-bold text-[#121212] hover:bg-neutral-200"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
