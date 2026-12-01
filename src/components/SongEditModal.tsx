import { useEffect, useState } from 'react';
import { Music2, Trash2, X } from 'lucide-react';
import { GENRES, TEMPOS } from '../constants/karaoke';
import type { Genre, Song, Tempo } from '../types';
import { CHEST_HIGH_OPTIONS, FALSETTO_HIGH_OPTIONS } from '../utils/pitch';
import { normalizeReading } from '../utils/search';
import { PitchKeyboard } from './PitchKeyboard';

interface SongEditModalProps {
  song: Song | null;
  onClose: () => void;
  onSave: (updated: Song) => void;
  onDelete?: (songId: string) => void;
}

export function SongEditModal({
  song,
  onClose,
  onSave,
  onDelete,
}: SongEditModalProps) {
  const [title, setTitle] = useState('');
  const [titleReading, setTitleReading] = useState('');
  const [artist, setArtist] = useState('');
  const [artistReading, setArtistReading] = useState('');
  const [genres, setGenres] = useState<Genre[]>([]);
  const [tempo, setTempo] = useState<Tempo | ''>('');
  const [bpmInput, setBpmInput] = useState('');
  const [chestHigh, setChestHigh] = useState('');
  const [falsettoHigh, setFalsettoHigh] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!song) return;
    setTitle(song.title);
    setTitleReading(song.titleReading ?? '');
    setArtist(song.artist);
    setArtistReading(song.artistReading ?? '');
    setGenres(song.genres);
    setTempo(song.tempo ?? '');
    setBpmInput(song.estimatedBpm !== null ? String(song.estimatedBpm) : '');
    setChestHigh(song.chestHigh ?? '');
    setFalsettoHigh(song.falsettoHigh ?? '');
    setConfirmingDelete(false);
    setError('');
  }, [song]);

  if (!song) return null;

  const toggleGenre = (genre: Genre) => {
    setGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('曲名を入力してください。');
      return;
    }

    let parsedBpm: number | null = null;
    if (bpmInput.trim() !== '') {
      const n = Number(bpmInput);
      if (!Number.isFinite(n) || n < 30 || n > 300) {
        setError('推定BPMは30〜300の数値で入力してください。');
        return;
      }
      parsedBpm = Math.round(n);
    }

    const hasMetadata =
      genres.length > 0 ||
      tempo !== '' ||
      parsedBpm !== null ||
      chestHigh !== '' ||
      falsettoHigh !== '';

    const now = new Date().toISOString();
    onSave({
      ...song,
      title: trimmedTitle,
      titleReading: normalizeReading(titleReading) || undefined,
      artist: artist.trim() || '不明なアーティスト',
      artistReading: normalizeReading(artistReading) || undefined,
      genres,
      tempo: tempo || null,
      estimatedBpm: parsedBpm,
      chestHigh: chestHigh || null,
      falsettoHigh: falsettoHigh || null,
      isClassified: hasMetadata ? true : song.isClassified,
      isManuallyEdited: true,
      isTitleLocalized: true,
      updatedAt: now,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-edit-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-[520px] flex-col rounded-t-3xl border border-[#2E2E2E] bg-[#181818] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2E2E2E] px-5 py-4">
          <h2
            id="song-edit-modal-title"
            className="text-base font-semibold text-white"
          >
            曲情報を編集
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="rounded-full p-1.5 text-[#A7A7A7] hover:bg-[#242424] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {/* Preview strip */}
          <div className="flex items-center gap-3 rounded-xl border border-[#2E2E2E] bg-[#121212] p-2.5">
            {song.thumbnailUrl ? (
              <img
                src={song.thumbnailUrl}
                alt=""
                className="h-12 w-16 shrink-0 rounded-lg bg-[#242424] object-cover"
              />
            ) : (
              <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-[#242424] text-[#A7A7A7]">
                <Music2 className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-[#A7A7A7]">
                動画ID: {song.id}
              </p>
              {song.removedFromPlaylist && (
                <p className="mt-0.5 text-xs text-[#E5534B]">
                  プレイリストから削除済みの曲
                </p>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#E5534B]/50 bg-[#E5534B]/10 px-3.5 py-2.5 text-xs text-[#E5534B]">
              {error}
            </div>
          )}

          {/* Title, Artist & Readings */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="edit-song-title"
                className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
              >
                曲名
              </label>
              <input
                id="edit-song-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例: 夜に駆ける"
                className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edit-song-title-reading"
                className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
              >
                曲名の読み仮名（ひらがな）
              </label>
              <input
                id="edit-song-title-reading"
                type="text"
                value={titleReading}
                onChange={(e) => setTitleReading(e.target.value)}
                placeholder="例: よるにかける"
                className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edit-song-artist"
                className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
              >
                アーティスト名
              </label>
              <input
                id="edit-song-artist"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="例: YOASOBI"
                className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2.5 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edit-song-artist-reading"
                className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
              >
                歌手名の読み仮名（ひらがな）
              </label>
              <input
                id="edit-song-artist-reading"
                type="text"
                value={artistReading}
                onChange={(e) => setArtistReading(e.target.value)}
                placeholder="例: よあそび"
                className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
              />
            </div>
          </div>

          {/* Genres */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-[#A7A7A7]">
                ジャンル（複数選択可）
              </span>
              <span className="text-xs text-[#737373]">
                {genres.length}件選択中
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GENRES.map((genre) => {
                const selected = genres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleGenre(genre)}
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
          </div>

          {/* Tempo */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#A7A7A7]">
              スピード感
            </span>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {TEMPOS.map((t) => {
                const selected = tempo === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTempo(selected ? '' : t)}
                    className={`rounded-full border px-3 py-2 text-xs font-medium transition-colors ${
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

          {/* Estimated BPM */}
          <div>
            <label
              htmlFor="edit-song-bpm"
              className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
            >
              推定BPM
            </label>
            <input
              id="edit-song-bpm"
              type="number"
              inputMode="numeric"
              min={30}
              max={300}
              value={bpmInput}
              onChange={(e) => setBpmInput(e.target.value)}
              placeholder="例: 130"
              className="w-36 rounded-xl border border-[#2E2E2E] bg-[#242424] px-3.5 py-2 text-sm text-white placeholder-[#737373] focus:border-white/40 focus:outline-none"
            />
          </div>

          {/* Chest High & Falsetto High + Live Keyboard Preview */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="edit-song-chest-high"
                  className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
                >
                  地声最高音
                </label>
                <select
                  id="edit-song-chest-high"
                  value={chestHigh}
                  onChange={(e) => setChestHigh(e.target.value)}
                  className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3 py-2 text-sm text-white focus:border-white/40 focus:outline-none"
                >
                  <option value="">未設定</option>
                  {CHEST_HIGH_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-song-falsetto-high"
                  className="mb-1.5 block text-xs font-medium text-[#A7A7A7]"
                >
                  裏声最高音
                </label>
                <select
                  id="edit-song-falsetto-high"
                  value={falsettoHigh}
                  onChange={(e) => setFalsettoHigh(e.target.value)}
                  className="w-full rounded-xl border border-[#2E2E2E] bg-[#242424] px-3 py-2 text-sm text-white focus:border-white/40 focus:outline-none"
                >
                  <option value="">なし / 未設定</option>
                  {FALSETTO_HIGH_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-[#2E2E2E] bg-[#121212] p-3">
              <PitchKeyboard
                chestHigh={chestHigh || null}
                falsettoHigh={falsettoHigh || null}
              />
            </div>
          </div>

          {/* Footer actions inside form */}
          <div className="flex flex-col gap-2.5 border-t border-[#2E2E2E] pt-4">
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#2E2E2E] bg-[#242424] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2E2E2E]"
              >
                キャンセル
              </button>
              <button
                type="submit"
                className="rounded-full bg-white px-6 py-2.5 text-sm font-bold text-[#121212] hover:bg-neutral-200"
              >
                保存する
              </button>
            </div>

            {onDelete && (
              <div className="border-t border-[#2E2E2E] pt-3">
                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#2E2E2E] bg-[#121212] py-2.5 text-xs font-medium text-[#E5534B] hover:border-[#E5534B]/50 hover:bg-[#E5534B]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    この曲をリストから削除
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-full border border-[#E5534B]/50 bg-[#E5534B]/10 px-4 py-2">
                    <span className="text-xs text-white">
                      本当に削除しますか？
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(false)}
                        className="rounded-full border border-[#2E2E2E] bg-[#242424] px-3 py-1 text-xs text-white"
                      >
                        戻る
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(song.id)}
                        className="rounded-full bg-[#E5534B] px-3 py-1 text-xs font-semibold text-white"
                      >
                        削除実行
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
