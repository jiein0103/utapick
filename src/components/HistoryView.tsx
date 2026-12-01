import { useMemo, useState } from 'react';
import { ArrowDownUp, Clock, Music2, Trash2, X } from 'lucide-react';
import type { HistoryEntry } from '../types';
import { formatTimeHHMM } from '../utils/format';
import { ConfirmModal } from './ConfirmModal';
import { ScoreInputModal } from './ScoreInputModal';

interface HistoryViewProps {
  history: HistoryEntry[];
  enableScoreRecording: boolean;
  onUpdateScore: (entryId: string, score: number | null) => void;
  onDeleteEntry: (entryId: string) => void;
  onClearHistory: () => void;
}

export function HistoryView({
  history,
  enableScoreRecording,
  onUpdateScore,
  onDeleteEntry,
  onClearHistory,
}: HistoryViewProps) {
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [scoringEntry, setScoringEntry] = useState<HistoryEntry | null>(null);

  const sortedHistory = useMemo(() => {
    const asc = [...history].sort(
      (a, b) => new Date(a.sungAt).getTime() - new Date(b.sungAt).getTime()
    );
    return order === 'asc' ? asc : [...asc].reverse();
  }, [history, order]);

  return (
    <div className="flex flex-1 flex-col px-4 pb-6 pt-4">
      {/* Header */}
      <header className="flex items-center justify-between gap-2 pb-4">
        <div className="flex items-baseline gap-2">
          <h1 className="text-lg font-bold tracking-tight text-white">
            今日歌った曲
          </h1>
          <span className="text-sm font-medium tabular-nums text-[#A7A7A7]">
            {history.length}曲
          </span>
        </div>
        {history.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#2E2E2E] bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#A7A7A7] hover:bg-[#242424] hover:text-white"
            >
              <ArrowDownUp className="h-3.5 w-3.5" />
              {order === 'asc' ? '古い順' : '新しい順'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              aria-label="履歴をすべてリセット"
              className="inline-flex items-center gap-1 rounded-full border border-[#2E2E2E] bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#E5534B] hover:border-[#E5534B]/50 hover:bg-[#E5534B]/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              リセット
            </button>
          </div>
        )}
      </header>

      {/* History List */}
      {sortedHistory.length === 0 ? (
        <div className="my-auto rounded-2xl border border-[#2E2E2E] bg-[#181818] px-5 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7]">
            <Clock className="h-5 w-5" />
          </div>
          <p className="mt-3.5 text-sm font-medium text-[#A7A7A7]">
            まだ履歴がありません
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {sortedHistory.map((entry) => {
            const hasScore =
              entry.score !== null && entry.score !== undefined;
            return (
              <li
                key={entry.entryId}
                className="flex items-center gap-3 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-3"
              >
                {/* Thumbnail */}
                {entry.thumbnailUrl ? (
                  <img
                    src={entry.thumbnailUrl}
                    alt=""
                    loading="lazy"
                    className="h-11 w-11 shrink-0 rounded-xl bg-[#242424] object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#242424] text-[#737373]">
                    <Music2 className="h-4 w-4" />
                  </div>
                )}

                {/* Title, Artist, Time */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {entry.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-[#A7A7A7]">
                    <span className="truncate">{entry.artist}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] tabular-nums text-[#737373]">
                      <Clock className="h-3 w-3" />
                      {formatTimeHHMM(entry.sungAt)}
                    </span>
                  </div>
                </div>

                {/* Score pill (when score recording is ON) */}
                {enableScoreRecording &&
                  (hasScore ? (
                    <div className="inline-flex shrink-0 items-center rounded-full border border-white/30 bg-[#242424]">
                      <button
                        type="button"
                        onClick={() => setScoringEntry(entry)}
                        className="py-1.5 pl-3 pr-1.5 text-xs font-semibold tabular-nums text-white hover:text-neutral-200"
                      >
                        {entry.score}点
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateScore(entry.entryId, null)}
                        aria-label={`${entry.title} の点数を消す`}
                        className="mr-1 rounded-full p-1 text-[#A7A7A7] transition-colors hover:bg-[#2E2E2E] hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setScoringEntry(entry)}
                      className="shrink-0 rounded-full border border-[#2E2E2E] bg-[#242424] px-3 py-1.5 text-xs font-semibold text-[#A7A7A7] transition-colors hover:text-white"
                    >
                      + 点数
                    </button>
                  ))}

                {/* Delete single item */}
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.entryId)}
                  aria-label={`${entry.title} を履歴から削除`}
                  className="rounded-full p-2 text-[#737373] transition-colors hover:bg-[#242424] hover:text-[#E5534B]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ScoreInputModal
        entry={scoringEntry}
        onClose={() => setScoringEntry(null)}
        onSave={(entryId, score) => {
          onUpdateScore(entryId, score);
          setScoringEntry(null);
        }}
      />

      <ConfirmModal
        isOpen={confirmResetOpen}
        title="履歴をリセット"
        confirmLabel="すべてリセット"
        isDanger
        onConfirm={() => {
          onClearHistory();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
