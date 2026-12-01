import { GENRES, TEMPOS } from '../constants/karaoke';
import type { Genre, Song, Tempo } from '../types';
import { normalizePitch } from '../utils/pitch';
import { normalizeReading } from '../utils/search';

export interface ClassifiedSongMetadata {
  id: string;
  title: string;
  titleReading: string;
  artist: string;
  artistReading: string;
  genres: Genre[];
  tempo: Tempo;
  estimatedBpm: number;
  chestHigh: string | null;
  falsettoHigh: string | null;
}

function normalizeTempo(value: unknown, bpm: number): Tempo {
  if (typeof value === 'string' && (TEMPOS as readonly string[]).includes(value)) {
    return value as Tempo;
  }
  if (typeof value === 'string') {
    if (value.includes('スロー') || value.includes('バラード')) {
      return 'スロー / バラード';
    }
    if (value.includes('アップ') || value.includes('スピード')) {
      return 'アップテンポ / スピード系';
    }
    if (value.includes('ミドル')) {
      return 'ミドルテンポ';
    }
  }
  if (bpm < 95) return 'スロー / バラード';
  if (bpm >= 135) return 'アップテンポ / スピード系';
  return 'ミドルテンポ';
}

function normalizeGenres(value: unknown): Genre[] {
  if (!Array.isArray(value)) return ['その他'];
  const valid = Array.from(
    new Set(
      value.filter(
        (g): g is Genre =>
          typeof g === 'string' && (GENRES as readonly string[]).includes(g)
      )
    )
  ).slice(0, 3);
  return valid.length > 0 ? valid : ['その他'];
}

function normalizeBpm(value: unknown): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number.parseFloat(value)
        : Number.NaN;
  if (!Number.isFinite(num)) return 120;
  return Math.max(40, Math.min(260, Math.round(num)));
}

function parseGeminiJsonArray(rawText: string): Record<string, unknown>[] {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
    if (!arrayMatch) {
      throw new Error(
        'JSON を解析できませんでした。AI の返答に含まれる JSON 部分をそのまま貼り付けてください。'
      );
    }
    parsed = JSON.parse(arrayMatch[0]);
  }

  if (Array.isArray(parsed)) {
    return parsed.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object'
    );
  }

  if (parsed && typeof parsed === 'object') {
    const record = parsed as Record<string, unknown>;
    for (const key of ['songs', 'items', 'results', 'data']) {
      if (Array.isArray(record[key])) {
        return (record[key] as unknown[]).filter(
          (item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === 'object'
        );
      }
    }
  }

  throw new Error('期待される JSON 配列形式が見つかりませんでした。');
}

/**
 * Google AI Pro 等の Gemini チャットへ貼り付けるための Web検索付き音域・分類プロンプトを生成する。
 */
export function buildGeminiChatPrompt(batch: Song[]): string {
  const songInputList = batch.map((s) => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
  }));

  return [
    '以下のカラオケ楽曲リストについて、Web検索を使って各曲の原曲キーにおける正確な「地声最高音」「裏声最高音」およびメタデータを調べ、JSON配列のみで返してください。',
    '',
    '【ルール】',
    '- 入力されたすべての曲の `id` をそのまま変更せず出力すること。',
    '- 可能な限りWeb上の音域データベース（音域.com 等）を検索し、正確な原曲キーの最高音を確認すること。',
    '- chestHigh: 地声最高音（ミックスボイス含む）を日本のカラオケ音名表記で出力（例: mid2G, hiA, hiA#, hiB, hiC, hiD, hihiA）。基準: mid2C=C4, mid2G=G4, hiA=A4, hiC=C5, hihiA=A5。フラットは # 表記に統一（Bb→A#）。不明時は ""。',
    '- falsettoHigh: 裏声（ファルセット）最高音を同じ音名表記で出力。裏声がない曲は "なし" または ""。',
    '- title: 日本のカラオケ（DAM/JOYSOUND）の公式曲名（英語訳・ローマ字の邦楽は日本語に戻し、Official MV等の余分な文字は除去。洋楽や元々英語表記が公式の曲はそのまま）。',
    '- artist: 日本のカラオケの公式アーティスト名（例: Kenshi Yonezu → 米津玄師）。',
    '- titleReading: titleのすべてひらがな読み（スペース・記号なし）。',
    '- artistReading: artistのすべてひらがな読み（スペース・記号なし）。',
    `- genres: ${JSON.stringify(GENRES)} から1〜3個選択。`,
    `- tempo: ${JSON.stringify(TEMPOS)} から1つ選択。`,
    '- estimatedBpm: おおよそのBPM（40〜260の整数）。',
    '- 出力はJSONコードブロック（```json ... ```）のみとし、前後の解説は不要です。',
    '',
    '【出力形式例】',
    '[{"id":"example","title":"夜に駆ける","titleReading":"よるにかける","artist":"YOASOBI","artistReading":"よあそび","genres":["J-POP"],"tempo":"アップテンポ / スピード系","estimatedBpm":130,"chestHigh":"hiC","falsettoHigh":"hihiA"}]',
    '',
    '【対象楽曲リスト】',
    JSON.stringify(songInputList),
  ].join('\n');
}

/**
 * Gemini チャットから返ってきた JSON テキストを解析し、既存曲と照合可能な更新データ配列へ変換する。
 */
export function parseGeminiChatResponse(
  rawText: string,
  existingSongs: Song[]
): ClassifiedSongMetadata[] {
  const rawItems = parseGeminiJsonArray(rawText);
  const byId = new Map(existingSongs.map((s) => [s.id, s]));
  const results: ClassifiedSongMetadata[] = [];

  for (const item of rawItems) {
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const original = byId.get(id);
    if (!id || !original) continue;

    const estimatedBpm =
      item.estimatedBpm !== undefined
        ? normalizeBpm(item.estimatedBpm)
        : (original.estimatedBpm ?? 120);

    const genres =
      Array.isArray(item.genres) && item.genres.length > 0
        ? normalizeGenres(item.genres)
        : original.genres.length > 0
          ? original.genres
          : (['その他'] as Genre[]);

    const tempo =
      item.tempo !== undefined
        ? normalizeTempo(item.tempo, estimatedBpm)
        : (original.tempo ?? normalizeTempo(null, estimatedBpm));

    const title =
      typeof item.title === 'string' && item.title.trim()
        ? item.title.trim()
        : original.title;

    const artist =
      typeof item.artist === 'string' && item.artist.trim()
        ? item.artist.trim()
        : original.artist;

    const titleReading =
      typeof item.titleReading === 'string' && item.titleReading.trim()
        ? normalizeReading(item.titleReading)
        : (original.titleReading ?? '');

    const artistReading =
      typeof item.artistReading === 'string' && item.artistReading.trim()
        ? normalizeReading(item.artistReading)
        : (original.artistReading ?? '');

    const chestHigh =
      'chestHigh' in item
        ? normalizePitch(item.chestHigh)
        : (original.chestHigh ?? null);

    const falsettoHigh =
      'falsettoHigh' in item
        ? normalizePitch(item.falsettoHigh)
        : (original.falsettoHigh ?? null);

    results.push({
      id,
      title,
      titleReading,
      artist,
      artistReading,
      genres,
      tempo,
      estimatedBpm,
      chestHigh,
      falsettoHigh,
    });
  }

  if (results.length === 0) {
    throw new Error(
      '登録済みの曲IDと一致するデータが見つかりませんでした。プロンプトの id を変更せずに生成されたJSONを貼り付けてください。'
    );
  }

  return results;
}
