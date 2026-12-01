import { useMemo, useState } from 'react';
import { Clock, FileDown, Music2, Trash2, X } from 'lucide-react';
import type { HistoryEntry } from '../types';
import { formatDateFileStamp, formatTimeHHMM } from '../utils/format';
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
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [scoringEntry, setScoringEntry] = useState<HistoryEntry | null>(null);

  // 常に古い順（歌唱順）で表示
  const sortedHistory = useMemo(() => {
    return [...history].sort(
      (a, b) => new Date(a.sungAt).getTime() - new Date(b.sungAt).getTime()
    );
  }, [history]);

  const scoreStats = useMemo(() => {
    const scores = sortedHistory
      .map((item) => item.score)
      .filter((s): s is number => typeof s === 'number' && Number.isFinite(s));

    if (scores.length === 0) {
      return { count: 0, avg: null as number | null, max: null as number | null };
    }

    const sum = scores.reduce((acc, v) => acc + v, 0);
    return {
      count: scores.length,
      avg: Math.round((sum / scores.length) * 1000) / 1000,
      max: Math.max(...scores),
    };
  }, [sortedHistory]);

  const handleExportPdf = () => {
    const previousTitle = document.title;
    document.title = `UtaPick_カラオケ記録_${formatDateFileStamp()}`;
    window.print();
    window.setTimeout(() => {
      document.title = previousTitle;
    }, 500);
  };

  const todayLabel = new Date().toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return (
    <>
      {/* 画面表示用 UI */}
      <div className="flex flex-1 flex-col px-4 pb-6 pt-4 print:hidden">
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
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1 rounded-full border border-[#2E2E2E] bg-[#181818] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#242424]"
              >
                <FileDown className="h-3.5 w-3.5" />
                PDF保存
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

      {/* PDF出力・印刷専用レイアウト */}
      <div className="hidden text-[#111111] print:block">
        <div className="flex items-end justify-between border-b-2 border-[#111111] pb-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#555555]">
              UtaPick
            </p>
            <h1 className="mt-0.5 text-2xl font-bold">カラオケ歌唱・点数記録</h1>
          </div>
          <p className="text-sm tabular-nums text-[#444444]">{todayLabel}</p>
        </div>

        {/* 集計サマリー */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-[#D4D4D4] px-3.5 py-2.5">
            <p className="text-[11px] text-[#666666]">歌唱曲数</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums">
              {sortedHistory.length}曲
            </p>
          </div>
          {enableScoreRecording && (
            <>
              <div className="rounded-lg border border-[#D4D4D4] px-3.5 py-2.5">
                <p className="text-[11px] text-[#666666]">平均点</p>
                <p className="mt-0.5 text-lg font-bold tabular-nums">
                  {scoreStats.avg !== null ? `${scoreStats.avg}点` : '—'}
                </p>
              </div>
              <div className="rounded-lg border border-[#D4D4D4] px-3.5 py-2.5">
                <p className="text-[11px] text-[#666666]">最高点</p>
                <p className="mt-0.5 text-lg font-bold tabular-nums">
                  {scoreStats.max !== null ? `${scoreStats.max}点` : '—'}
                </p>
              </div>
            </>
          )}
        </div>

        {/* 曲一覧テーブル */}
        <table className="mt-5 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#111111] text-left text-xs text-[#555555]">
              <th className="py-2 pr-3 font-semibold">曲名</th>
              <th className="py-2 pr-3 font-semibold">アーティスト</th>
              <th className="w-16 py-2 pr-3 font-semibold">時刻</th>
              {enableScoreRecording && (
                <th className="w-24 py-2 text-right font-semibold">点数</th>
              )}
            </tr>
          </thead>
          <tbody>
            {sortedHistory.map((entry) => {
              const hasScore =
                entry.score !== null && entry.score !== undefined;
              return (
                <tr
                  key={`print-${entry.entryId}`}
                  className="border-b border-[#E5E5E5]"
                >
                  <td className="py-2.5 pr-3 font-semibold">{entry.title}</td>
                  <td className="py-2.5 pr-3 text-[#444444]">{entry.artist}</td>
                  <td className="py-2.5 pr-3 tabular-nums text-[#555555]">
                    {formatTimeHHMM(entry.sungAt)}
                  </td>
                  {enableScoreRecording && (
                    <td className="py-2.5 text-right font-semibold tabular-nums">
                      {hasScore ? `${entry.score}点` : '—'}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
