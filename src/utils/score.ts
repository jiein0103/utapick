export interface ScoreParseResult {
  ok: boolean;
  value: number | null;
  error?: string;
}

const FIVE_DIGITS_PATTERN = /^\d{5}$/;

function normalizeScoreText(raw: string): string {
  return raw.normalize('NFKC').trim();
}

/**
 * 5桁の数字（例: "89764"）が入力されている場合、2桁目の後ろに小数点を入れた文字列（"89.764"）を返す。
 * それ以外は null を返す。
 */
export function formatFiveDigitScorePreview(raw: string): string | null {
  const normalized = normalizeScoreText(raw);
  if (!FIVE_DIGITS_PATTERN.test(normalized)) {
    return null;
  }
  return `${normalized.slice(0, 2)}.${normalized.slice(2)}`;
}

/**
 * 点数入力文字列を 0〜100 の数値（小数第3位まで）へ変換する。
 * 小数点なしの5桁数字（例: 89764）は自動的に 2桁目の後ろへ小数点を挿入（89.764）して解釈する。
 */
export function parseScoreInput(raw: string): ScoreParseResult {
  const normalized = normalizeScoreText(raw);
  if (normalized === '') {
    return { ok: true, value: null };
  }

  const candidate = FIVE_DIGITS_PATTERN.test(normalized)
    ? `${normalized.slice(0, 2)}.${normalized.slice(2)}`
    : normalized;

  const num = Number(candidate);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return {
      ok: false,
      value: null,
      error: '点数は 0〜100 の数値（または5桁の数字 例: 89764）で入力してください。',
    };
  }

  const rounded = Math.round(num * 1000) / 1000;
  return { ok: true, value: rounded };
}
