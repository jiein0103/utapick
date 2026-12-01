import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Filter,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  DEFAULT_PICKER_FILTER,
  GENRES,
  TEMPOS,
} from '../constants/karaoke';
import type { Genre, PickerFilterState, Song, Tempo } from '../types';
import { countActivePickerFilters, getArtistCounts } from '../utils/filters';
import { CHEST_HIGH_OPTIONS, FALSETTO_HIGH_OPTIONS } from '../utils/pitch';

interface SongFilterAccordionProps {
  songs: Song[];
  filter: PickerFilterState;
  onChangeFilter: (next: PickerFilterState) => void;
  rightSummary?: React.ReactNode;
  showArtistFilter?: boolean;
}

export function SongFilterAccordion({
  songs,
  filter,
  onChangeFilter,
  rightSummary,
  showArtistFilter = true,
}: SongFilterAccordionProps) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const artistCounts = useMemo(() => getArtistCounts(songs), [songs]);
  const activeFilterCount = useMemo(
    () => countActivePickerFilters(filter),
    [filter]
  );

  const toggleIncludeGenre = (genre: Genre) => {
    const exists = filter.includeGenres.includes(genre);
    const nextInclude = exists
      ? filter.includeGenres.filter((g) => g !== genre)
      : [...filter.includeGenres, genre];
    const nextExclude = exists
      ? filter.excludeGenres
      : filter.excludeGenres.filter((g) => g !== genre);

    onChangeFilter({
      ...filter,
      includeGenres: nextInclude,
      excludeGenres: nextExclude,
    });
  };

  const toggleExcludeGenre = (genre: Genre) => {
    const exists = filter.excludeGenres.includes(genre);
    const nextExclude = exists
      ? filter.excludeGenres.filter((g) => g !== genre)
      : [...filter.excludeGenres, genre];
    const nextInclude = exists
      ? filter.includeGenres
      : filter.includeGenres.filter((g) => g !== genre);

    onChangeFilter({
      ...filter,
      includeGenres: nextInclude,
      excludeGenres: nextExclude,
    });
  };

  const toggleTempo = (tempo: Tempo) => {
    const exists = filter.tempos.includes(tempo);
    onChangeFilter({
      ...filter,
      tempos: exists
        ? filter.tempos.filter((t) => t !== tempo)
        : [...filter.tempos, tempo],
    });
  };

  const resetFilters = () => {
    onChangeFilter({
      ...DEFAULT_PICKER_FILTER,
      excludeSungToday: filter.excludeSungToday,
    });
  };

  return (
    <section className="rounded-2xl border border-[#2E2E2E] bg-[#181818]">
      <button
        type="button"
        onClick={() => setIsFilterOpen((v) => !v)}
        aria-expanded={isFilterOpen}
        className="flex w-full items-center justify-between px-4 py-3.5 text-left"
      >
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-[#A7A7A7]" />
          <span className="text-sm font-semibold text-white">絞り込み条件</span>
          {activeFilterCount > 0 && (
            <span className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2 py-0.5 text-[11px] font-medium text-white">
              {activeFilterCount}件適用
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs">
          {rightSummary}
          {isFilterOpen ? (
            <ChevronUp className="h-4 w-4 text-[#A7A7A7]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#A7A7A7]" />
          )}
        </div>
      </button>

      {/* Active filter summary pills when collapsed */}
      {!isFilterOpen && activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#2E2E2E] px-4 py-3">
          {filter.includeGenres.length > 0 && (
            <span className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-1 text-[11px] text-white">
              {filter.includeGenres.join(
                filter.genreMatchMode === 'AND' ? ' & ' : ' / '
              )}
            </span>
          )}
          {filter.excludeGenres.map((g) => (
            <span
              key={`ex-${g}`}
              className="rounded-full border border-[#E5534B]/40 bg-[#242424] px-2.5 py-1 text-[11px] text-[#E5534B]"
            >
              除外: {g}
            </span>
          ))}
          {filter.tempos.map((t) => (
            <span
              key={`tm-${t}`}
              className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-1 text-[11px] text-white"
            >
              {t}
            </span>
          ))}
          {filter.maxChestHigh && (
            <span className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-1 text-[11px] tabular-nums text-white">
              地声 {filter.maxChestHigh}
              {filter.chestHighMode === 'lte' ? '以下' : ''}
            </span>
          )}
          {filter.maxFalsettoHigh && (
            <span className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-1 text-[11px] tabular-nums text-white">
              {filter.maxFalsettoHigh === 'none'
                ? '裏声なし'
                : `裏声 ${filter.maxFalsettoHigh}${
                    filter.falsettoHighMode === 'lte' ? '以下' : ''
                  }`}
            </span>
          )}
          {showArtistFilter &&
            (filter.selectedArtist || filter.artistQuery.trim()) && (
              <span className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2.5 py-1 text-[11px] text-white">
                歌手: {filter.selectedArtist || filter.artistQuery.trim()}
              </span>
            )}
          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#242424] px-2.5 py-1 text-[11px] font-semibold text-white hover:border-white/50 hover:bg-[#2E2E2E]"
          >
            <RotateCcw className="h-3 w-3" />
            リセット
          </button>
        </div>
      )}

      {/* Expanded filter controls */}
      {isFilterOpen && (
        <div className="space-y-4 border-t border-[#2E2E2E] px-4 py-4">
          {/* Include Genres + AND/OR */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">
                ジャンル（含める）
              </span>
              <div className="inline-flex rounded-full border border-[#2E2E2E] bg-[#121212] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    onChangeFilter({ ...filter, genreMatchMode: 'OR' })
                  }
                  className={`rounded-full px-3 py-1 font-semibold transition-colors ${
                    filter.genreMatchMode === 'OR'
                      ? 'bg-white text-[#121212]'
                      : 'text-[#A7A7A7] hover:text-white'
                  }`}
                >
                  OR検索
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeFilter({ ...filter, genreMatchMode: 'AND' })
                  }
                  className={`rounded-full px-3 py-1 font-semibold transition-colors ${
                    filter.genreMatchMode === 'AND'
                      ? 'bg-white text-[#121212]'
                      : 'text-[#A7A7A7] hover:text-white'
                  }`}
                >
                  AND検索
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GENRES.map((genre) => {
                const selected = filter.includeGenres.includes(genre);
                return (
                  <button
                    key={`inc-${genre}`}
                    type="button"
                    onClick={() => toggleIncludeGenre(genre)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-white bg-white text-[#121212]'
                        : 'border-[#2E2E2E] bg-[#242424] text-[#A7A7A7] hover:text-white'
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-[#737373]">
              {filter.genreMatchMode === 'OR'
                ? 'OR: 選択したジャンルのいずれかを含む曲'
                : 'AND: 選択したジャンルをすべて含む曲'}
            </p>
          </div>

          {/* Exclude Genres (NOT) */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-white">
              除外ジャンル（NOT検索・例: バラード以外）
            </span>
            <div className="flex flex-wrap gap-1.5">
              {GENRES.map((genre) => {
                const excluded = filter.excludeGenres.includes(genre);
                return (
                  <button
                    key={`exc-${genre}`}
                    type="button"
                    onClick={() => toggleExcludeGenre(genre)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      excluded
                        ? 'border-[#E5534B] bg-[#E5534B]/15 text-[#E5534B]'
                        : 'border-[#2E2E2E] bg-[#242424] text-[#A7A7A7] hover:text-white'
                    }`}
                  >
                    {excluded && <X className="h-3 w-3" />}
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tempo */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-white">
              スピード感（複数選択可）
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onChangeFilter({ ...filter, tempos: [] })}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  filter.tempos.length === 0
                    ? 'border-white bg-white text-[#121212]'
                    : 'border-[#2E2E2E] bg-[#242424] text-[#A7A7A7] hover:text-white'
                }`}
              >
                すべて
              </button>
              {TEMPOS.map((t) => {
                const selected = filter.tempos.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTempo(t)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-white bg-white text-[#121212]'
                        : 'border-[#2E2E2E] bg-[#242424] text-[#A7A7A7] hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pitch Range Filter (地声最高音・裏声最高音) */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-white">
              最高音
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {/* 地声 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] text-[#A7A7A7]">地声</span>
                  <div className="inline-flex rounded-full border border-[#2E2E2E] bg-[#121212] p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeFilter({ ...filter, chestHighMode: 'lte' })
                      }
                      className={`rounded-full px-2 py-0.5 font-semibold transition-colors ${
                        filter.chestHighMode === 'lte'
                          ? 'bg-white text-[#121212]'
                          : 'text-[#A7A7A7] hover:text-white'
                      }`}
                    >
                      以下
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeFilter({ ...filter, chestHighMode: 'exact' })
                      }
                      className={`rounded-full px-2 py-0.5 font-semibold transition-colors ${
                        filter.chestHighMode === 'exact'
                          ? 'bg-white text-[#121212]'
                          : 'text-[#A7A7A7] hover:text-white'
                      }`}
                    >
                      のみ
                    </button>
                  </div>
                </div>
                <select
                  aria-label="地声最高音"
                  value={filter.maxChestHigh}
                  onChange={(e) =>
                    onChangeFilter({
                      ...filter,
                      maxChestHigh: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3 py-2 text-xs text-white focus:border-white/40 focus:outline-none"
                >
                  <option value="">指定なし</option>
                  {CHEST_HIGH_OPTIONS.map((pitch) => (
                    <option key={pitch} value={pitch}>
                      {pitch}
                    </option>
                  ))}
                </select>
              </div>

              {/* 裏声 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] text-[#A7A7A7]">裏声</span>
                  <div
                    className={`inline-flex rounded-full border border-[#2E2E2E] bg-[#121212] p-0.5 text-[10px] ${
                      filter.maxFalsettoHigh === 'none' ? 'opacity-40' : ''
                    }`}
                  >
                    <button
                      type="button"
                      disabled={filter.maxFalsettoHigh === 'none'}
                      onClick={() =>
                        onChangeFilter({ ...filter, falsettoHighMode: 'lte' })
                      }
                      className={`rounded-full px-2 py-0.5 font-semibold transition-colors ${
                        filter.falsettoHighMode === 'lte'
                          ? 'bg-white text-[#121212]'
                          : 'text-[#A7A7A7] hover:text-white'
                      }`}
                    >
                      以下
                    </button>
                    <button
                      type="button"
                      disabled={filter.maxFalsettoHigh === 'none'}
                      onClick={() =>
                        onChangeFilter({ ...filter, falsettoHighMode: 'exact' })
                      }
                      className={`rounded-full px-2 py-0.5 font-semibold transition-colors ${
                        filter.falsettoHighMode === 'exact'
                          ? 'bg-white text-[#121212]'
                          : 'text-[#A7A7A7] hover:text-white'
                      }`}
                    >
                      のみ
                    </button>
                  </div>
                </div>
                <select
                  aria-label="裏声最高音"
                  value={filter.maxFalsettoHigh}
                  onChange={(e) =>
                    onChangeFilter({
                      ...filter,
                      maxFalsettoHigh: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3 py-2 text-xs text-white focus:border-white/40 focus:outline-none"
                >
                  <option value="">指定なし</option>
                  <option value="none">なし</option>
                  {FALSETTO_HIGH_OPTIONS.map((pitch) => (
                    <option key={pitch} value={pitch}>
                      {pitch}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Artist Filter */}
          {showArtistFilter && (
            <div>
              <span className="mb-2 block text-xs font-semibold text-white">
                アーティスト絞り込み
              </span>
              <div className="space-y-2">
                <select
                  aria-label="アーティスト一覧から選択"
                  value={filter.selectedArtist}
                  onChange={(e) =>
                    onChangeFilter({
                      ...filter,
                      selectedArtist: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2.5 text-xs text-white focus:border-white/40 focus:outline-none"
                >
                  <option value="">すべてのアーティスト</option>
                  {artistCounts.map(({ artist, count }) => (
                    <option key={artist} value={artist}>
                      {artist} ({count}曲)
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A7A7A7]" />
                  <input
                    type="text"
                    value={filter.artistQuery}
                    onChange={(e) =>
                      onChangeFilter({
                        ...filter,
                        artistQuery: e.target.value,
                      })
                    }
                    placeholder="アーティスト名で絞り込み"
                    className="w-full rounded-full border border-[#2E2E2E] bg-[#242424] py-2.5 pl-9 pr-9 text-xs text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
                  />
                  {filter.artistQuery && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeFilter({ ...filter, artistQuery: '' })
                      }
                      aria-label="検索文字をクリア"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#A7A7A7] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Reset button */}
          {activeFilterCount > 0 && (
            <div className="flex justify-end border-t border-[#2E2E2E] pt-3">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#242424] px-4 py-1.5 text-xs font-semibold text-white hover:border-white/50 hover:bg-[#2E2E2E]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                絞り込み条件をリセット
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
