import type { Song } from '../types';

/**
 * 定番アーティスト（英語表記・漢字表記等）のひらがな読みフォールバック辞書。
 * AI分析前・未分類曲・新規追加曲でもひらがな検索が即座にヒットするようにする。
 */
const RAW_ARTIST_READING_ENTRIES: readonly [string, string][] = [
  ['Mrs. GREEN APPLE', 'みせすぐりーんあっぷる'],
  ['Official髭男dism', 'おふぃしゃるひげだんでぃずむ'],
  ['Vaundy', 'ばうんでぃ'],
  ['YOASOBI', 'よあそび'],
  ['King Gnu', 'きんぐぬー'],
  ['back number', 'ばっくなんばー'],
  ['RADWIMPS', 'らっどうぃんぷす'],
  ['ONE OK ROCK', 'わんおくろっく'],
  ['Ado', 'あど'],
  ['Eve', 'いぶ'],
  ['ヨルシカ', 'よるしか'],
  ['yorushika', 'よるしか'],
  ['BUMP OF CHICKEN', 'ばんぷおぶちきん'],
  ['SEKAI NO OWARI', 'せかいのおわり'],
  ['SPYAIR', 'すぱいえあ'],
  ['MAN WITH A MISSION', 'まんうぃずあみっしょん'],
  ['UVERworld', 'うーばーわーるど'],
  ['MY FIRST STORY', 'まいふぁーすとすとーりー'],
  ['Creepy Nuts', 'くりーぴーなっつ'],
  ['SUPER BEAVER', 'すーぱーびーばー'],
  ['Saucy Dog', 'さうしーどっぐ'],
  ['KANA-BOON', 'かなぶーん'],
  ['UNISON SQUARE GARDEN', 'ゆにぞんすくえあがーでん'],
  ['ASIAN KUNG-FU GENERATION', 'あじあんかんふーじぇねれーしょん'],
  ['ELLEGARDEN', 'えるれがーでん'],
  ['Mr.Children', 'みすたーちるどれん'],
  ['SPITZ', 'すぴっつ'],
  ["L'Arc-en-Ciel", 'らるくあんしえる'],
  ["L'Arc~en~Ciel", 'らるくあんしえる'],
  ["B'z", 'びーず'],
  ['GLAY', 'ぐれい'],
  ['GReeeeN', 'ぐりーん'],
  ['GRe4N BOYZ', 'ぐりーんぼーいず'],
  ['EXILE', 'えぐざいる'],
  ['Perfume', 'ぱふゅーむ'],
  ['NiziU', 'にじゅー'],
  ['TWICE', 'とぅわいす'],
  ['BTS', 'びーてぃーえす'],
  ['LiSA', 'りさ'],
  ['Aimer', 'えめ'],
  ['milet', 'みれい'],
  ['yama', 'やま'],
  ['tuki.', 'つき'],
  ['imase', 'いませ'],
  ['natori', 'なとり'],
  ['Aimyon', 'あいみょん'],
  ['Kenshi Yonezu', 'よねづけんし'],
  ['米津玄師', 'よねづけんし'],
  ['Yuuri', 'ゆうり'],
  ['優里', 'ゆうり'],
  ['Fujii Kaze', 'ふじいかぜ'],
  ['藤井風', 'ふじいかぜ'],
  ['Hikaru Utada', 'うただひかる'],
  ['宇多田ヒカル', 'うただひかる'],
  ['菅田将暉', 'すだまさき'],
  ['星野源', 'ほしのげん'],
  ['椎名林檎', 'しいなりんご'],
  ['東京事変', 'とうきょうじへん'],
  ['乃木坂46', 'のぎざかふぉーてぃーしっくす'],
  ['櫻坂46', 'さくらざかふぉーてぃーしっくす'],
  ['日向坂46', 'ひなたざかふぉーてぃーしっくす'],
  ['嵐', 'あらし'],
  ['ARASHI', 'あらし'],
  ['中島みゆき', 'なかじまみゆき'],
  ['松任谷由実', 'まつとうやゆみ'],
  ['槇原敬之', 'まきはらのりゆき'],
  ['秦基博', 'はたもとひろ'],
  ['平井堅', 'ひらいけん'],
  ['清水翔太', 'しみずしょうた'],
  ['幾田りら', 'いくたりら'],
  ['緑黄色社会', 'りょくおうしょくしゃかい'],
  ['ずっと真夜中でいいのに。', 'ずっとまよなかでいいのに'],
  ['ずっと真夜中でいいのに', 'ずっとまよなかでいいのに'],
  ['須田景凪', 'すだけいな'],
  ['美波', 'みなみ'],
  ['西野カナ', 'にしのかな'],
  ['浜崎あゆみ', 'はまさきあゆみ'],
  ['安室奈美恵', 'あむろなみえ'],
  ['大森元貴', 'おおもりもとき'],
  ['清水依与吏', 'しみずいより'],
  ['野田洋次郎', 'のだようじろう'],
];

/**
 * カタカナをひらがなへ変換する（全角・半角カタカナ両対応）。
 */
export function toHiragana(input: string): string {
  const nfkc = input.normalize('NFKC');
  return nfkc.replace(/[\u30A1-\u30F6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

/**
 * 読み仮名フィールド保存用の正規化（カタカナ→ひらがな、前後空白除去）。
 */
export function normalizeReading(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = toHiragana(raw).trim();
  return cleaned;
}

/**
 * 検索照合用の文字列正規化:
 * - 全角/半角を統一（NFKC）
 * - 英字を小文字化
 * - カタカナをひらがなへ変換
 * - スペース・ドット・記号を除去
 */
export function normalizeForSearch(input: string): string {
  if (!input) return '';
  return toHiragana(input)
    .toLowerCase()
    .replace(/[\s.・,、。'’"“”`~〜\-‐‑–—_()/（）【】「」『』［］[\]!！?？&＆:：;；/／]/g, '');
}

const NORMALIZED_ARTIST_DICTIONARY: ReadonlyArray<{
  key: string;
  reading: string;
}> = RAW_ARTIST_READING_ENTRIES.map(([name, reading]) => ({
  key: normalizeForSearch(name),
  reading: normalizeForSearch(reading),
}));

/**
 * フォールバック辞書からアーティスト名のひらがな読み候補を推定する。
 */
export function lookupFallbackArtistReadings(artistText: string): string[] {
  const normalized = normalizeForSearch(artistText);
  if (!normalized) return [];

  const matched: string[] = [];
  for (const entry of NORMALIZED_ARTIST_DICTIONARY) {
    if (normalized === entry.key || normalized.includes(entry.key)) {
      matched.push(entry.reading);
    }
  }
  return matched;
}

/**
 * 曲名がクエリに部分一致するか判定する。
 * 1) 元の曲名（大小・全半角・記号無視）
 * 2) カタカナ→ひらがな変換後
 * 3) titleReading（ひらがな読み仮名）
 */
export function matchesSongTitle(song: Song, query: string): boolean {
  const q = normalizeForSearch(query);
  if (!q) return true;

  if (normalizeForSearch(song.title).includes(q)) {
    return true;
  }

  if (song.titleReading && normalizeForSearch(song.titleReading).includes(q)) {
    return true;
  }

  return false;
}

/**
 * 歌手名がクエリに部分一致するか判定する。
 * 1) 元の歌手名・チャンネル名（大小・全半角・記号無視）
 * 2) カタカナ→ひらがな変換後
 * 3) artistReading（ひらがな読み仮名）
 * 4) 定番アーティストのフォールバック辞書
 */
export function matchesSongArtist(song: Song, query: string): boolean {
  const q = normalizeForSearch(query);
  if (!q) return true;

  if (normalizeForSearch(song.artist).includes(q)) {
    return true;
  }

  if (song.channelTitle && normalizeForSearch(song.channelTitle).includes(q)) {
    return true;
  }

  if (
    song.artistReading &&
    normalizeForSearch(song.artistReading).includes(q)
  ) {
    return true;
  }

  const fallbackReadings = [
    ...lookupFallbackArtistReadings(song.artist),
    ...(song.channelTitle
      ? lookupFallbackArtistReadings(song.channelTitle)
      : []),
  ];

  return fallbackReadings.some((reading) => reading.includes(q));
}
