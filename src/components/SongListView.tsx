import { useMemo, useState } from 'react';
import {
  Edit3,
  Mic,
  Music2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { DEFAULT_PICKER_FILTER } from '../constants/karaoke';
import type { PickerFilterState, Song } from '../types';
import {
  countActivePickerFilters,
  filterSongsForPicker,
} from '../utils/filters';
import { matchesSongArtist, matchesSongTitle } from '../utils/search';
import { SongEditModal } from './SongEditModal';
import { SongFilterAccordion } from './SongFilterAccordion';

type SortOption = 'added_desc' | 'title_asc' | 'artist_asc' | 'bpm_desc';

interface SongListViewProps {
  songs: Song[];
  onSaveSong: (song: Song) => void;
  onDeleteSong: (songId: string) => void;
}

const INITIAL_LIST_FILTER: PickerFilterState = {
  ...DEFAULT_PICKER_FILTER,
  excludeSungToday: false,
};

export function SongListView({
  songs,
  onSaveSong,
  onDeleteSong,
}: SongListViewProps) {
  const [titleQuery, setTitleQuery] = useState('');
  const [artistQuery, setArtistQuery] = useState('');
  const [listFilter, setListFilter] =
    useState<PickerFilterState>(INITIAL_LIST_FILTER);
  const [sortBy, setSortBy] = useState<SortOption>('added_desc');

  const [editingSong, setEditingSong] = useState<Song | null>(null);

  const activeFilterCount = useMemo(
    () => countActivePickerFilters(listFilter),
    [listFilter]
  );

  const filteredSongs = useMemo(() => {
    const byPanel = filterSongsForPicker(songs, listFilter, []);
    const list = byPanel.filter((song) => {
      if (titleQuery.trim() && !matchesSongTitle(song, titleQuery)) {
        return false;
      }
      if (artistQuery.trim() && !matchesSongArtist(song, artistQuery)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'title_asc':
          return a.title.localeCompare(b.title, 'ja');
        case 'artist_asc': {
          const cmp = a.artist.localeCompare(b.artist, 'ja');
          return cmp !== 0 ? cmp : a.title.localeCompare(b.title, 'ja');
        }
        case 'bpm_desc':
          return (b.estimatedBpm ?? -1) - (a.estimatedBpm ?? -1);
        case 'added_desc':
        default:
          return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
      }
    });
  }, [songs, listFilter, titleQuery, artistQuery, sortBy]);

  const hasActiveFilters =
    Boolean(titleQuery.trim()) ||
    Boolean(artistQuery.trim()) ||
    activeFilterCount > 0;

  const clearAllFilters = () => {
    setTitleQuery('');
    setArtistQuery('');
    setListFilter({ ...INITIAL_LIST_FILTER });
  };

  return (
    <div className="flex flex-1 flex-col px-4 pb-6 pt-4">
      {/* Header */}
      <header className="pb-3">
        <h1 className="text-lg font-bold tracking-tight text-white">
          曲一覧・編集
        </h1>
      </header>

      {/* Search Inputs */}
      <div className="space-y-2 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-3.5">
        {/* Title Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A7A7]" />
          <input
            type="text"
            value={titleQuery}
            onChange={(e) => setTitleQuery(e.target.value)}
            placeholder="曲名で検索"
            aria-label="曲名で検索"
            className="w-full rounded-full border border-[#2E2E2E] bg-[#242424] py-2.5 pl-10 pr-9 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
          />
          {titleQuery && (
            <button
              type="button"
              onClick={() => setTitleQuery('')}
              aria-label="曲名検索をクリア"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#A7A7A7] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Artist Search */}
        <div className="relative">
          <Mic className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A7A7]" />
          <input
            type="text"
            value={artistQuery}
            onChange={(e) => setArtistQuery(e.target.value)}
            placeholder="歌手名で検索"
            aria-label="歌手名で検索"
            className="w-full rounded-full border border-[#2E2E2E] bg-[#242424] py-2.5 pl-10 pr-9 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
          />
          {artistQuery && (
            <button
              type="button"
              onClick={() => setArtistQuery('')}
              aria-label="歌手名検索をクリア"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#A7A7A7] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Shared Filter Accordion (same functionality as Picker) */}
      <div className="mt-2.5">
        <SongFilterAccordion
          songs={songs}
          filter={listFilter}
          onChangeFilter={(next) =>
            setListFilter({ ...next, excludeSungToday: false })
          }
          showArtistFilter={false}
        />
      </div>

      {/* Result Count, Clear & Sort */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <p className="text-xs tabular-nums text-[#A7A7A7]">
            表示中 {filteredSongs.length} / 全{songs.length}曲
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#242424] px-3 py-1 text-xs font-semibold text-white transition-colors hover:border-white/50 hover:bg-[#2E2E2E]"
            >
              <RotateCcw className="h-3 w-3" />
              クリア
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#A7A7A7]" />
          <select
            aria-label="並び替え"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-full border border-[#2E2E2E] bg-[#242424] px-3 py-1.5 text-xs text-white focus:border-white/40 focus:outline-none"
          >
            <option value="added_desc">追加が新しい順</option>
            <option value="title_asc">曲名順</option>
            <option value="artist_asc">アーティスト順</option>
            <option value="bpm_desc">BPMが高い順</option>
          </select>
        </div>
      </div>

      {/* Songs List */}
      <div className="mt-2.5 space-y-2">
        {filteredSongs.length === 0 ? (
          <div className="rounded-2xl border border-[#2E2E2E] bg-[#181818] px-4 py-10 text-center">
            <Music2 className="mx-auto h-8 w-8 text-[#737373]" />
            <p className="mt-3 text-sm font-medium text-white">
              {songs.length === 0
                ? '曲が登録されていません'
                : '条件に一致する曲がありません'}
            </p>
            <p className="mt-1 text-xs text-[#A7A7A7]">
              {songs.length === 0
                ? '設定画面から YouTube プレイリストを同期してください。'
                : '検索キーワードや絞り込み条件を変更してください。'}
            </p>
          </div>
        ) : (
          filteredSongs.map((song) => (
            <button
              key={song.id}
              type="button"
              onClick={() => setEditingSong(song)}
              className="flex w-full items-start gap-3 rounded-2xl border border-[#2E2E2E] bg-[#181818] p-3 text-left transition-colors hover:bg-[#242424] active:bg-[#242424]"
            >
              {/* Thumbnail */}
              {song.thumbnailUrl ? (
                <img
                  src={song.thumbnailUrl}
                  alt=""
                  loading="lazy"
                  className="h-14 w-14 shrink-0 rounded-xl bg-[#242424] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#2E2E2E] bg-[#242424] text-[#737373]">
                  <Music2 className="h-5 w-5" />
                </div>
              )}

              {/* Content */}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="line-clamp-1 text-sm font-semibold text-white">
                    {song.title}
                  </h2>
                  <Edit3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#737373]" />
                </div>
                <p className="mt-0.5 truncate text-xs text-[#A7A7A7]">
                  {song.artist}
                </p>

                {/* Tags */}
                <div className="mt-2 flex flex-wrap gap-1">
                  {!song.isClassified && (
                    <span className="rounded-full border border-[#E5534B]/40 bg-[#E5534B]/10 px-2 py-0.5 text-[10px] font-medium text-[#E5534B]">
                      未分類
                    </span>
                  )}
                  {song.removedFromPlaylist && (
                    <span className="rounded-full border border-[#2E2E2E] bg-[#121212] px-2 py-0.5 text-[10px] text-[#737373]">
                      プレイリスト外
                    </span>
                  )}
                  {song.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-full border border-[#2E2E2E] bg-[#242424] px-2 py-0.5 text-[10px] text-white"
                    >
                      {g}
                    </span>
                  ))}
                  {song.tempo && (
                    <span className="rounded-full border border-[#2E2E2E] bg-[#121212] px-2 py-0.5 text-[10px] text-[#A7A7A7]">
                      {song.tempo}
                    </span>
                  )}
                  {song.estimatedBpm !== null && (
                    <span className="rounded-full border border-[#2E2E2E] bg-[#121212] px-2 py-0.5 text-[10px] tabular-nums text-[#A7A7A7]">
                      BPM {song.estimatedBpm}
                    </span>
                  )}
                  {song.chestHigh && (
                    <span className="rounded-full border border-[#2E2E2E] bg-[#121212] px-2 py-0.5 text-[10px] tabular-nums text-[#A7A7A7]">
                      地声 {song.chestHigh}
                    </span>
                  )}
                  {song.falsettoHigh && (
                    <span className="rounded-full border border-[#2E2E2E] bg-[#121212] px-2 py-0.5 text-[10px] tabular-nums text-[#A7A7A7]">
                      裏声 {song.falsettoHigh}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Edit Modal */}
      <SongEditModal
        song={editingSong}
        onClose={() => setEditingSong(null)}
        onSave={(updated) => {
          onSaveSong(updated);
          setEditingSong(null);
        }}
        onDelete={(songId) => {
          onDeleteSong(songId);
          setEditingSong(null);
        }}
      />
    </div>
  );
}
