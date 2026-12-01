/**
 * YouTube / YouTube Music のプレイリストURL、またはプレイリストID文字列から
 * list= パラメータ（プレイリストID）を抽出する。
 */
export function extractPlaylistId(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // URLとして解析を試みる
  try {
    const urlCandidate = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.includes('youtube.com') || trimmed.includes('youtu.be')
        ? `https://${trimmed}`
        : null;

    if (urlCandidate) {
      const url = new URL(urlCandidate);
      const listParam = url.searchParams.get('list');
      if (listParam) {
        return listParam.trim();
      }
    }
  } catch {
    // URL解析失敗時は正規表現フォールバックへ進む
  }

  // クエリ文字列に list= が含まれる場合
  const queryMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (queryMatch && queryMatch[1]) {
    return queryMatch[1];
  }

  // URLっぽいが list= が見つからない場合は空を返す
  if (trimmed.includes('http://') || trimmed.includes('https://') || trimmed.includes('/')) {
    return '';
  }

  // 直接プレイリストIDが入力された場合
  if (/^[a-zA-Z0-9_-]{8,}$/.test(trimmed)) {
    return trimmed;
  }

  return '';
}

/**
 * YouTube Music の自動生成チャンネル名（例: "YOASOBI - Topic"）から
 * アーティスト名を整形する。
 */
export function cleanArtistName(channelTitle: string): string {
  const trimmed = channelTitle.trim();
  if (!trimmed) return '不明なアーティスト';
  return trimmed
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/\s*-\s*トピック$/, '')
    .trim();
}

/**
 * 文字列に日本語（ひらがな・カタカナ・漢字）が含まれるかを判定する。
 */
export function containsJapanese(text: string): boolean {
  return /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(text);
}
