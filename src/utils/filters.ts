import type { HistoryEntry, PickerFilterState, Song } from '../types';
import { getPitchIndex } from './pitch';
import { matchesSongArtist } from './search';

export function filterSongsForPicker(
  songs: Song[],
  filter: PickerFilterState,
  history: HistoryEntry[]
): Song[] {
  const sungSongIds = new Set(history.map((h) => h.songId));
  const artistQueryTrimmed = filter.artistQuery.trim();
  const maxChestIdx = getPitchIndex(filter.maxChestHigh);
  const maxFalsettoIdx =
    filter.maxFalsettoHigh === 'none'
      ? null
      : getPitchIndex(filter.maxFalsettoHigh);

  return songs.filter((song) => {
    // 今日歌った曲を除外
    if (filter.excludeSungToday && sungSongIds.has(song.id)) {
      return false;
    }

    // 除外ジャンル（NOT検索）
    if (filter.excludeGenres.length > 0) {
      const hasExcluded = filter.excludeGenres.some((g) =>
        song.genres.includes(g)
      );
      if (hasExcluded) return false;
    }

    // 含めるジャンル（AND / OR検索）
    if (filter.includeGenres.length > 0) {
      if (filter.genreMatchMode === 'AND') {
        const matchesAll = filter.includeGenres.every((g) =>
          song.genres.includes(g)
        );
        if (!matchesAll) return false;
      } else {
        const matchesAny = filter.includeGenres.some((g) =>
          song.genres.includes(g)
        );
        if (!matchesAny) return false;
      }
    }

    // スピード感（複数選択可・空ならすべて）
    if (filter.tempos.length > 0) {
      if (!song.tempo || !filter.tempos.includes(song.tempo)) {
        return false;
      }
    }

    // 地声最高音フィルター（以下 / のみ）
    if (maxChestIdx !== null) {
      const songChestIdx = getPitchIndex(song.chestHigh);
      if (songChestIdx === null) return false;
      if (filter.chestHighMode === 'exact') {
        if (songChestIdx !== maxChestIdx) return false;
      } else if (songChestIdx > maxChestIdx) {
        return false;
      }
    }

    // 裏声最高音フィルター（なし / 以下 / のみ）
    if (filter.maxFalsettoHigh === 'none') {
      if (!song.isClassified || getPitchIndex(song.falsettoHigh) !== null) {
        return false;
      }
    } else if (maxFalsettoIdx !== null) {
      const songFalsettoIdx = getPitchIndex(song.falsettoHigh);
      if (filter.falsettoHighMode === 'exact') {
        if (songFalsettoIdx !== maxFalsettoIdx) return false;
      } else if (songFalsettoIdx === null) {
        if (!song.isClassified) return false;
      } else if (songFalsettoIdx > maxFalsettoIdx) {
        return false;
      }
    }

    // アーティスト選択
    if (filter.selectedArtist && song.artist !== filter.selectedArtist) {
      return false;
    }

    // アーティストテキスト検索（ひらがな・読み仮名対応）
    if (artistQueryTrimmed && !matchesSongArtist(song, artistQueryTrimmed)) {
      return false;
    }

    return true;
  });
}

export function getArtistCounts(
  songs: Song[]
): { artist: string; count: number }[] {
  const map = new Map<string, number>();
  for (const song of songs) {
    const key = song.artist.trim() || '不明なアーティスト';
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([artist, count]) => ({ artist, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.artist.localeCompare(b.artist, 'ja');
    });
}

export function countActivePickerFilters(filter: PickerFilterState): number {
  let count = 0;
  if (filter.includeGenres.length > 0) count += 1;
  if (filter.excludeGenres.length > 0) count += 1;
  if (filter.tempos.length > 0) count += 1;
  if (filter.maxChestHigh) count += 1;
  if (filter.maxFalsettoHigh) count += 1;
  if (filter.selectedArtist || filter.artistQuery.trim()) count += 1;
  return count;
}
