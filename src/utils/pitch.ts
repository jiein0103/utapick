/**
 * 日本のカラオケ音域表記（lowA〜hihiG#）の正規化と高低比較ユーティリティ
 * 基準: mid2C = C4（中央ド）, mid2G = G4, hiA = A4 (440Hz), hiC = C5, hihiA = A5
 */

const NOTE_NAMES_IN_OCTAVE = [
  'A',
  'A#',
  'B',
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
] as const;

const OCTAVE_BANDS = ['low', 'mid1', 'mid2', 'hi', 'hihi'] as const;

export const ALL_KARAOKE_PITCHES: readonly string[] = OCTAVE_BANDS.flatMap(
  (band) => NOTE_NAMES_IN_OCTAVE.map((note) => `${band}${note}`)
);

const PITCH_INDEX_MAP = new Map<string, number>(
  ALL_KARAOKE_PITCHES.map((pitch, index) => [pitch, index])
);

const FLAT_TO_SHARP: Record<string, string> = {
  AB: 'G#',
  BB: 'A#',
  DB: 'C#',
  EB: 'D#',
  GB: 'F#',
};

/**
 * 抽選フィルター・編集モーダル用の代表的な地声最高音選択肢
 */
export const CHEST_HIGH_OPTIONS: readonly string[] = [
  'mid2C',
  'mid2C#',
  'mid2D',
  'mid2D#',
  'mid2E',
  'mid2F',
  'mid2F#',
  'mid2G',
  'mid2G#',
  'hiA',
  'hiA#',
  'hiB',
  'hiC',
  'hiC#',
  'hiD',
  'hiD#',
  'hiE',
  'hiF',
  'hiF#',
  'hiG',
  'hiG#',
  'hihiA',
  'hihiB',
  'hihiC',
] as const;

/**
 * 抽選フィルター・編集モーダル用の代表的な裏声最高音選択肢
 */
export const FALSETTO_HIGH_OPTIONS: readonly string[] = [
  'mid2E',
  'mid2F',
  'mid2F#',
  'mid2G',
  'mid2G#',
  'hiA',
  'hiA#',
  'hiB',
  'hiC',
  'hiC#',
  'hiD',
  'hiD#',
  'hiE',
  'hiF',
  'hiF#',
  'hiG',
  'hiG#',
  'hihiA',
  'hihiA#',
  'hihiB',
  'hihiC',
  'hihiC#',
  'hihiD',
  'hihiE',
] as const;

/**
 * 任意の音名文字列を正規化する。
 * 「なし」・空文字・無効な値は null を返す。
 */
export function normalizePitch(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;

  const cleaned = raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/[＃♯]/g, '#')
    .replace(/♭/g, 'b');

  if (
    !cleaned ||
    cleaned === 'なし' ||
    cleaned === '無し' ||
    cleaned === '-' ||
    cleaned === 'ー' ||
    cleaned.toLowerCase() === 'none' ||
    cleaned.toLowerCase() === 'n/a' ||
    cleaned.toLowerCase() === 'null'
  ) {
    return null;
  }

  const match = cleaned.match(/^(hihi|hi|mid2|mid1|low)([a-gA-G])([#b]?)$/i);
  if (!match) return null;

  const band = match[1].toLowerCase();
  const letter = match[2].toUpperCase();
  const accidental = match[3];

  let note = `${letter}${accidental}`;
  if (accidental === 'b') {
    const converted = FLAT_TO_SHARP[`${letter}B`];
    if (!converted) return null;
    note = converted;
  }

  const candidate = `${band}${note}`;
  return PITCH_INDEX_MAP.has(candidate) ? candidate : null;
}

export function getPitchIndex(pitch: string | null | undefined): number | null {
  if (!pitch) return null;
  const normalized = normalizePitch(pitch);
  if (!normalized) return null;
  return PITCH_INDEX_MAP.get(normalized) ?? null;
}
