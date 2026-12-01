import { useMemo, useState } from 'react';
import {
  Check,
  Gauge,
  Loader2,
  Mic,
  Music2,
  RotateCcw,
  Settings,
  Shuffle,
  Square,
} from 'lucide-react';
import { DEFAULT_PICKER_FILTER } from '../constants/karaoke';
import type { HistoryEntry, PickerFilterState, Song } from '../types';
import {
  countActivePickerFilters,
  filterSongsForPicker,
} from '../utils/filters';
import { PitchKeyboard } from './PitchKeyboard';
import { ScoreInputModal } from './ScoreInputModal';
import { SongFilterAccordion } from './SongFilterAccordion';

interface PickerViewProps {
  songs: Song[];
  history: HistoryEntry[];
  filter: PickerFilterState;
  onChangeFilter: (next: PickerFilterState) => void;
  pickedSong: Song | null;
  onPickSong: (song: Song | null) => void;
  onMarkSung: (song: Song, initialScore?: number | null) => void;
  onUnmarkSung: (song: Song) => void;
  enableScoreRecording: boolean;
  onUpdateScore: (entryId: string, score: number | null) => void;
  isRecording: boolean;
  isEncoding: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onNavigateSettings: () => void;
}

const PENDING_SCORE_ENTRY_ID = '__pending_score__';

export function PickerView({
  songs,
  history,
  filter,
  onChangeFilter,
  pickedSong,
  onPickSong,
  onMarkSung,
  onUnmarkSung,
  enableScoreRecording,
  onUpdateScore,
  isRecording,
  isEncoding,
  onStartRecording,
  onStopRecording,
  onNavigateSettings,
}: PickerViewProps) {
  const [scoringEntry, setScoringEntry] = useState<HistoryEntry | null>(null);

  const candidates = useMemo(
    () => filterSongsForPicker(songs, filter, history),
    [songs, filter, history]
  );

  const activeFilterCount = useMemo(
    () => countActivePickerFilters(filter),
    [filter]
  );

  const latestPickedHistoryEntry = useMemo(() => {
    if (!pickedSong) return null;
    for (let i = history.length - 1; i >= 0; i -= 1) {
      if (history[i].songId === pickedSong.id) {
        return history[i];
      }
    }
    return null;
  }, [pickedSong, history]);

  const isPickedSongSungToday = latestPickedHistoryEntry !== null;
  const hasPickedScore =
    latestPickedHistoryEntry !== null &&
    latestPickedHistoryEntry.score !== null &&
    latestPickedHistoryEntry.score !== undefined;

  const drawRandomSong = () => {
    if (candidates.length === 0) {
      onPickSong(null);
      return;
    }

    if (candidates.length === 1) {
      onPickSong(candidates[0]);
      return;
    }

    // 同じ曲を連続で引かないように調整
    const pool = pickedSong
      ? candidates.filter((s) => s.id !== pickedSong.id)
      : candidates;
    const effectivePool = pool.length > 0 ? pool : candidates;
    const randomIndex = Math.floor(Math.random() * effectivePool.length);
    onPickSong(effectivePool[randomIndex]);
  };

  const resetFilters = () => {
    onChangeFilter({
      ...DEFAULT_PICKER_FILTER,
      excludeSungToday: filter.excludeSungToday,
    });
  };

  const handleOpenScoreModal = () => {
    if (!pickedSong) return;
    if (latestPickedHistoryEntry) {
      setScoringEntry(latestPickedHistoryEntry);
      return;
    }
    setScoringEntry({
      entryId: PENDING_SCORE_ENTRY_ID,
      songId: pickedSong.id,
      title: pickedSong.title,
      artist: pickedSong.artist,
      thumbnailUrl: pickedSong.thumbnailUrl,
      sungAt: new Date().toISOString(),
      score: null,
    });
  };

  // 曲が1曲も登録されていない初期状態
  if (songs.length === 0) {
    return (
      <div className="flex flex-1 flex-col justify-center px-4 py-6">
        <div className="rounded-2xl border border-[#2E2E2E] bg-[#181818] p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7]">
            <Music2 className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-white">
            まだ曲が登録されていません
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#A7A7A7]">
            設定画面から YouTube Music
            のプレイリストを同期するか、バックアップJSONをインポートしてください。
          </p>
          <button
            type="button"
            onClick={onNavigateSettings}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#121212] transition-colors hover:bg-neutral-200"
          >
            <Settings className="h-4 w-4" />
            設定画面を開く
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-start gap-2.5 px-4 pb-3 pt-3 sm:gap-3 sm:pb-5 sm:pt-4">
      {/* 1. 選んだ曲（高さ固定：1画面に収まるコンパクト設計） */}
      <section aria-label="選んだ曲">
        {pickedSong ? (
          <article className="flex h-[312px] flex-col justify-between rounded-2xl border border-[#2E2E2E] bg-[#181818] p-3.5 sm:h-[364px] sm:p-5">
            {/* Top: Title, Artist + Square Thumbnail */}
            <div className="flex h-[78px] items-center justify-between gap-3 sm:h-[104px] sm:gap-4">
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 break-words text-[17px] font-bold leading-snug tracking-tight text-white sm:text-2xl">
                  {pickedSong.title}
                </h2>
                <p className="mt-0.5 truncate text-xs font-medium text-[#A7A7A7] sm:mt-1 sm:text-base">
                  {pickedSong.artist}
                </p>
              </div>

              {pickedSong.thumbnailUrl ? (
                <img
                  src={pickedSong.thumbnailUrl}
                  alt={pickedSong.title}
                  className="h-[78px] w-[78px] shrink-0 rounded-xl border border-[#2E2E2E] bg-[#242424] object-cover sm:h-[104px] sm:w-[104px]"
                />
              ) : (
                <div className="flex h-[78px] w-[78px] shrink-0 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#242424] text-[#737373] sm:h-[104px] sm:w-[104px]">
                  <Music2 className="h-8 w-8" />
                </div>
              )}
            </div>

            {/* Middle: Tags (all visible without scrolling) */}
            <div className="mt-2 flex min-h-[44px] flex-wrap content-start gap-1.5 border-t border-white/[0.06] pt-2">
              {pickedSong.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-0.5 text-[11px] font-medium text-white sm:px-3 sm:py-1 sm:text-xs"
                >
                  {genre}
                </span>
              ))}
              {pickedSong.tempo && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-0.5 text-[11px] text-[#A7A7A7] sm:px-3 sm:py-1 sm:text-xs">
                  <Gauge className="h-3 w-3" />
                  {pickedSong.tempo}
                </span>
              )}
              {pickedSong.estimatedBpm !== null && (
                <span className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-0.5 text-[11px] tabular-nums text-[#A7A7A7] sm:px-3 sm:py-1 sm:text-xs">
                  BPM {pickedSong.estimatedBpm}
                </span>
              )}
              {!pickedSong.isClassified && (
                <span className="rounded-full border border-[#2E2E2E] bg-[#121212] px-2.5 py-0.5 text-[11px] text-[#737373] sm:px-3 sm:py-1 sm:text-xs">
                  未分類
                </span>
              )}
            </div>

            {/* Bottom: Piano Keyboard Vocal Range */}
            <div className="mt-1.5 border-t border-white/[0.06] pt-1.5">
              <PitchKeyboard
                chestHigh={pickedSong.chestHigh}
                falsettoHigh={pickedSong.falsettoHigh}
              />
            </div>
          </article>
        ) : (
          <div className="flex h-[312px] flex-col items-center justify-center rounded-2xl border border-[#2E2E2E] bg-[#181818] px-5 py-6 text-center sm:h-[364px]">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#2E2E2E] bg-[#242424] text-[#A7A7A7]">
              <Shuffle className="h-5 w-5" />
            </div>
            {candidates.length > 0 ? (
              <p className="mt-3.5 text-base font-semibold text-white">
                次の1曲をランダムに選びます
              </p>
            ) : (
              <>
                <p className="mt-3.5 text-base font-semibold text-white">
                  条件に合う曲がありません
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A7A7A7]">
                  下の絞り込み条件を緩めるか、設定画面の除外設定を確認してみてください。
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#242424] px-4 py-2 text-xs font-medium text-white hover:bg-[#2E2E2E]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    絞り込み条件をリセット
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </section>

      {/* 2. ランダム選曲ボタン（全幅・以前のサイズ） */}
      <div>
        <button
          type="button"
          onClick={drawRandomSong}
          disabled={candidates.length === 0}
          className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#1DB954] px-6 py-3.5 text-base font-bold text-[#121212] transition-colors hover:bg-[#1AA34A] active:bg-[#178f40] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-not-allowed disabled:bg-[#242424] disabled:text-[#737373]"
        >
          <Shuffle className="h-5 w-5" strokeWidth={2.25} />
          <span>ランダム選曲</span>
        </button>
      </div>

      {/* 3. クイック操作行（歌った・点数記録・録音アイコン） */}
      <div
        className={`grid gap-2 ${
          enableScoreRecording ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        {/* 歌った（チェックボックス付き・白反転なし） */}
        <button
          type="button"
          role="checkbox"
          aria-checked={isPickedSongSungToday}
          disabled={!pickedSong}
          onClick={() => {
            if (!pickedSong) return;
            if (isPickedSongSungToday) {
              onUnmarkSung(pickedSong);
            } else {
              onMarkSung(pickedSong);
            }
          }}
          className={`flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm ${
            isPickedSongSungToday
              ? 'border-white/35 bg-[#242424] text-white'
              : 'border-[#2E2E2E] bg-[#181818] text-[#A7A7A7] hover:border-[#404040] hover:bg-[#242424] hover:text-white'
          }`}
        >
          <span
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
              isPickedSongSungToday
                ? 'border-white bg-white text-[#121212]'
                : 'border-[#737373] bg-transparent'
            }`}
          >
            {isPickedSongSungToday && (
              <Check className="h-3 w-3" strokeWidth={3} />
            )}
          </span>
          <span>歌った</span>
        </button>

        {/* 点数記録（記録後は記録した点数を表示・白反転なし） */}
        {enableScoreRecording && (
          <button
            type="button"
            title={
              hasPickedScore && latestPickedHistoryEntry
                ? `${latestPickedHistoryEntry.score}点`
                : '点数記録'
            }
            disabled={!pickedSong}
            onClick={handleOpenScoreModal}
            className={`flex h-11 items-center justify-center whitespace-nowrap rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm ${
              hasPickedScore
                ? 'border-white/35 bg-[#242424] text-white'
                : 'border-[#2E2E2E] bg-[#181818] text-[#A7A7A7] hover:border-[#404040] hover:bg-[#242424] hover:text-white'
            }`}
          >
            {hasPickedScore && latestPickedHistoryEntry
              ? `${latestPickedHistoryEntry.score}点`
              : '点数記録'}
          </button>
        )}

        {/* 録音（アイコンのみ・記録タブと同じ機能） */}
        <button
          type="button"
          aria-label={
            isRecording
              ? '録音を停止'
              : isEncoding
                ? '処理中'
                : '録音を開始'
          }
          title={
            isRecording
              ? '録音を停止'
              : isEncoding
                ? '処理中'
                : '録音を開始'
          }
          disabled={isEncoding}
          onClick={() => {
            if (isRecording) {
              onStopRecording();
            } else {
              onStartRecording();
            }
          }}
          className={`flex h-11 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-wait ${
            isRecording
              ? 'border-[#E5534B]/60 bg-[#E5534B] text-white hover:bg-[#d9463e]'
              : isEncoding
                ? 'border-[#2E2E2E] bg-[#242424] text-[#A7A7A7]'
                : 'border-[#2E2E2E] bg-[#181818] text-[#A7A7A7] hover:border-[#404040] hover:bg-[#242424] hover:text-white'
          }`}
        >
          {isRecording ? (
            <Square className="h-4 w-4 fill-current" />
          ) : isEncoding ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* 4. 絞り込み条件アコーディオン（対象曲数を右端1箇所に集約） */}
      <SongFilterAccordion
        songs={songs}
        filter={filter}
        onChangeFilter={onChangeFilter}
        showArtistFilter
        rightSummary={
          <span
            className={`font-medium tabular-nums ${
              candidates.length > 0 ? 'text-[#A7A7A7]' : 'text-[#E5534B]'
            }`}
          >
            対象 {candidates.length}曲
          </span>
        }
      />

      <ScoreInputModal
        entry={scoringEntry}
        onClose={() => setScoringEntry(null)}
        onSave={(entryId, score) => {
          if (entryId === PENDING_SCORE_ENTRY_ID) {
            if (pickedSong && score !== null) {
              onMarkSung(pickedSong, score);
            }
          } else {
            onUpdateScore(entryId, score);
          }
          setScoringEntry(null);
        }}
      />
    </div>
  );
}
