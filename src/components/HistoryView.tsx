import { useEffect, useMemo, useState } from 'react';
import { Clock, FileDown, Music2, Plus, Trash2, X } from 'lucide-react';
import type { HistoryEntry } from '../types';
import { formatDateFileStamp, formatTimeHHMM } from '../utils/format';
import {
  formatFiveDigitScorePreview,
  parseScoreInput,
} from '../utils/score';
import { ConfirmModal } from './ConfirmModal';

export interface ManualHistoryInput {
  title: string;
  artist: string;
  score: number | null;
}

interface HistoryViewProps {
  history: HistoryEntry[];
  enableScoreRecording: boolean;
  onAddManualHistory: (input: ManualHistoryInput) => void;
  onDeleteEntry: (entryId: string) => void;
  onClearHistory: () => void;
}

interface HistoryReportSheetProps {
  reportHistory: HistoryEntry[];
  todayLabel: string;
}

function HistoryReportSheet({
  reportHistory,
  todayLabel,
}: HistoryReportSheetProps) {
  return (
    <div className="text-[#111111]">
      <div className="border-b-2 border-[#111111] pb-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold tracking-wider text-[#555555]">
            UtaPick
          </p>
          <p className="shrink-0 whitespace-nowrap text-xs font-medium tabular-nums text-[#444444] sm:text-sm">
            {todayLabel} ・ 全 {reportHistory.length}曲
          </p>
        </div>
        <h2 className="mt-1 whitespace-nowrap text-base font-bold sm:text-xl">
          カラオケ点数記録（点数順）
        </h2>
      </div>

      {/* 曲一覧（採点済みのみ・点数順・改行崩れを防ぐ縦2段レイアウト） */}
      {reportHistory.length === 0 ? (
        <p className="py-10 text-center text-sm text-[#666666]">
          点数が記録された曲がありません
        </p>
      ) : (
        <div className="mt-3">
          <div className="flex items-center justify-between border-b border-[#111111] pb-1.5 text-[11px] font-semibold text-[#555555]">
            <div className="flex items-center gap-2.5">
              <span className="w-6 text-center">#</span>
              <span>曲名 / アーティスト</span>
            </div>
            <span>点数</span>
          </div>

          <ol className="divide-y divide-[#E5E5E5]">
            {reportHistory.map((entry, index) => (
              <li
                key={`report-${entry.entryId}`}
                className="flex break-inside-avoid items-center gap-2.5 py-2.5"
              >
                <span className="w-6 shrink-0 text-center text-xs font-bold tabular-nums text-[#555555]">
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold leading-snug text-[#111111]">
                    {entry.title}
                  </p>
                  {entry.artist && (
                    <p className="mt-0.5 text-xs leading-snug text-[#555555]">
                      {entry.artist}
                    </p>
                  )}
                </div>

                <div className="shrink-0 text-right">
                  <p className="whitespace-nowrap text-sm font-bold tabular-nums text-[#111111] sm:text-base">
                    {entry.score}点
                  </p>
                  <p className="mt-0.5 whitespace-nowrap text-[11px] tabular-nums text-[#777777]">
                    {formatTimeHHMM(entry.sungAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

interface ManualHistoryModalProps {
  isOpen: boolean;
  enableScoreRecording: boolean;
  onClose: () => void;
  onAdd: (input: ManualHistoryInput) => void;
}

function ManualHistoryModal({
  isOpen,
  enableScoreRecording,
  onClose,
  onAdd,
}: ManualHistoryModalProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [scoreText, setScoreText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setArtist('');
    setScoreText('');
    setError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const autoDecimalPreview = formatFiveDigitScorePreview(scoreText);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('曲名を入力してください。');
      return;
    }

    let parsedScore: number | null = null;
    if (enableScoreRecording) {
      const parsed = parseScoreInput(scoreText);
      if (!parsed.ok) {
        setError(parsed.error ?? '点数の入力形式を確認してください。');
        return;
      }
      parsedScore = parsed.value;
    }

    onAdd({
      title: trimmedTitle,
      artist: artist.trim(),
      score: parsedScore,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-history-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] rounded-2xl border border-[#2E2E2E] bg-[#181818] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="manual-history-modal-title"
            className="text-base font-semibold text-white"
          >
            履歴に曲を追加
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="rounded-full p-1 text-[#A7A7A7] hover:bg-[#242424] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div className="rounded-xl border border-[#E5534B]/50 bg-[#E5534B]/10 px-3 py-2 text-xs text-[#E5534B]">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="manual-history-title"
              className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
            >
              曲名
            </label>
            <input
              id="manual-history-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2.5 text-sm text-white focus:border-white/40 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="manual-history-artist"
              className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
            >
              アーティスト（任意）
            </label>
            <input
              id="manual-history-artist"
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2.5 text-sm text-white focus:border-white/40 focus:outline-none"
            />
          </div>

          {enableScoreRecording && (
            <div>
              <label
                htmlFor="manual-history-score"
                className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
              >
                採点結果（任意）
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="manual-history-score"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="例: 89.764 / 89764"
                  value={scoreText}
                  onChange={(e) => {
                    setScoreText(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2.5 text-base font-semibold tabular-nums text-white placeholder:text-xs placeholder:font-normal placeholder:text-[#737373] focus:border-white/40 focus:outline-none"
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
          )}

          <div className="flex items-center justify-end gap-2 pt-1.5">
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
              追加
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function HistoryView({
  history,
  enableScoreRecording,
  onAddManualHistory,
  onDeleteEntry,
  onClearHistory,
}: HistoryViewProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [manualAddOpen, setManualAddOpen] = useState(false);

  // 画面表示は常に新しい順（直近に歌った曲が上）
  const sortedHistory = useMemo(() => {
    return [...history].sort(
      (a, b) => new Date(b.sungAt).getTime() - new Date(a.sungAt).getTime()
    );
  }, [history]);

  // PDF・プレビュー用は点数が記録されている曲のみを点数が高い順に表示
  const reportHistory = useMemo(() => {
    return [...history]
      .filter(
        (entry) =>
          typeof entry.score === 'number' && Number.isFinite(entry.score)
      )
      .sort((a, b) => {
        const diff = (b.score as number) - (a.score as number);
        if (diff !== 0) return diff;
        return new Date(b.sungAt).getTime() - new Date(a.sungAt).getTime();
      });
  }, [history]);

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

          <div className="flex items-center gap-1.5">
            {/* プレイリストにない曲を追加（PDFボタンの左） */}
            <button
              type="button"
              onClick={() => setManualAddOpen(true)}
              aria-label="履歴に曲を手動追加"
              title="履歴に曲を手動追加"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#181818] text-white transition-colors hover:bg-[#242424]"
            >
              <Plus className="h-4 w-4" />
            </button>

            {history.length > 0 && (
              <>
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
              </>
            )}
          </div>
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
                      {entry.artist && (
                        <span className="truncate">{entry.artist}</span>
                      )}
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] tabular-nums text-[#737373]">
                        <Clock className="h-3 w-3" />
                        {formatTimeHHMM(entry.sungAt)}
                      </span>
                    </div>
                  </div>

                  {/* Score display only (read-only) */}
                  {enableScoreRecording && hasScore && (
                    <span className="shrink-0 rounded-full border border-white/20 bg-[#242424] px-3 py-1.5 text-xs font-semibold tabular-nums text-white">
                      {entry.score}点
                    </span>
                  )}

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

        <ManualHistoryModal
          isOpen={manualAddOpen}
          enableScoreRecording={enableScoreRecording}
          onClose={() => setManualAddOpen(false)}
          onAdd={onAddManualHistory}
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
                disabled={reportHistory.length === 0}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#121212] transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:bg-[#242424] disabled:text-[#737373]"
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
          todayLabel={todayLabel}
        />
      </div>
    </>
  );
}
