import { useEffect, useMemo, useState } from 'react';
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

interface HistoryReportSheetProps {
  reportHistory: HistoryEntry[];
  enableScoreRecording: boolean;
  todayLabel: string;
}

function HistoryReportSheet({
  reportHistory,
  enableScoreRecording,
  todayLabel,
}: HistoryReportSheetProps) {
  return (
    <div className="text-[#111111]">
      <div className="flex items-end justify-between gap-3 border-b-2 border-[#111111] pb-3">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#555555]">
            UtaPick
          </p>
          <h2 className="mt-0.5 text-lg font-bold sm:text-2xl">
            カラオケ歌唱・点数記録
          </h2>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs tabular-nums text-[#444444] sm:text-sm">
            {todayLabel}
          </p>
          <p className="mt-0.5 text-xs font-semibold tabular-nums text-[#111111] sm:text-sm">
            全 {reportHistory.length}曲
          </p>
        </div>
      </div>

      {/* 曲一覧テーブル（点数順） */}
      <table className="mt-4 w-full border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-[#111111] text-left text-[11px] text-[#555555] sm:text-xs">
            <th className="py-2 pr-2 font-semibold sm:pr-3">曲名</th>
            <th className="py-2 pr-2 font-semibold sm:pr-3">アーティスト</th>
            <th className="w-11 whitespace-nowrap py-2 pr-2 font-semibold sm:w-16 sm:pr-3">
              時刻
            </th>
            {enableScoreRecording && (
              <th className="w-16 whitespace-nowrap py-2 text-right font-semibold sm:w-24">
                点数
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {reportHistory.map((entry) => {
            const hasScore =
              entry.score !== null && entry.score !== undefined;
            return (
              <tr
                key={`report-${entry.entryId}`}
                className="border-b border-[#E5E5E5] align-top"
              >
                <td className="break-words py-2.5 pr-2 font-semibold sm:pr-3">
                  {entry.title}
                </td>
                <td className="break-words py-2.5 pr-2 text-[#444444] sm:pr-3">
                  {entry.artist}
                </td>
                <td className="whitespace-nowrap py-2.5 pr-2 tabular-nums text-[#555555] sm:pr-3">
                  {formatTimeHHMM(entry.sungAt)}
                </td>
                {enableScoreRecording && (
                  <td className="whitespace-nowrap py-2.5 text-right font-semibold tabular-nums">
                    {hasScore ? `${entry.score}点` : '—'}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function HistoryView({
  history,
  enableScoreRecording,
  onUpdateScore,
  onDeleteEntry,
  onClearHistory,
}: HistoryViewProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [scoringEntry, setScoringEntry] = useState<HistoryEntry | null>(null);

  // 画面表示は常に古い順（歌唱順）
  const sortedHistory = useMemo(() => {
    return [...history].sort(
      (a, b) => new Date(a.sungAt).getTime() - new Date(b.sungAt).getTime()
    );
  }, [history]);

  // PDF・プレビュー用は点数が高い順（未入力は後ろ・同点は歌唱順）
  const reportHistory = useMemo(() => {
    return [...sortedHistory].sort((a, b) => {
      const aScore =
        typeof a.score === 'number' && Number.isFinite(a.score)
          ? a.score
          : null;
      const bScore =
        typeof b.score === 'number' && Number.isFinite(b.score)
          ? b.score
          : null;
      if (aScore !== null && bScore !== null) {
        if (bScore !== aScore) return bScore - aScore;
        return new Date(a.sungAt).getTime() - new Date(b.sungAt).getTime();
      }
      if (aScore !== null) return -1;
      if (bScore !== null) return 1;
      return new Date(a.sungAt).getTime() - new Date(b.sungAt).getTime();
    });
  }, [sortedHistory]);

  // 履歴が空になったらプレビューも閉じる
  useEffect(() => {
    if (history.length === 0 && previewOpen) {
      setPreviewOpen(false);
    }
  }, [history.length, previewOpen]);

  // Esc キーでプレビューを閉じる
  useEffect(() => {
    if (!previewOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewOpen]);

  const handlePrintPdf = () => {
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
                onClick={() => setPreviewOpen(true)}
                aria-label="記録をプレビュー・PDF保存"
                title="記録をプレビュー・PDF保存"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#181818] text-white transition-colors hover:bg-[#242424]"
              >
                <FileDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                aria-label="履歴をすべてリセット"
                title="履歴をすべてリセット"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#181818] text-[#E5534B] transition-colors hover:border-[#E5534B]/50 hover:bg-[#E5534B]/10"
              >
                <Trash2 className="h-4 w-4" />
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

      {/* プレビュー画面（スクリーンショット＆PDF保存用） */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#121212] print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="歌唱・点数記録プレビュー"
        >
          {/* 上部バー */}
          <div className="shrink-0 border-b border-white/[0.08] bg-[#121212]/95 backdrop-blur-md">
            <div className="mx-auto flex h-[56px] max-w-[540px] items-center justify-between px-4">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="プレビューを閉じる"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#181818] text-white transition-colors hover:bg-[#242424]"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#121212] transition-colors hover:bg-neutral-200"
              >
                <FileDown className="h-3.5 w-3.5" />
                PDFで保存
              </button>
            </div>
          </div>

          {/* 白紙レポート（そのままスクショ可能） */}
          <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-4 sm:py-6">
            <div className="mx-auto max-w-[540px] rounded-2xl bg-white p-5 shadow-xl sm:p-7">
              <HistoryReportSheet
                reportHistory={reportHistory}
                enableScoreRecording={enableScoreRecording}
                todayLabel={todayLabel}
              />
            </div>
          </div>
        </div>
      )}

      {/* PDF出力・印刷専用レイアウト */}
      <div className="hidden print:block">
        <HistoryReportSheet
          reportHistory={reportHistory}
          enableScoreRecording={enableScoreRecording}
          todayLabel={todayLabel}
        />
      </div>
    </>
  );
}
