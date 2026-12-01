import { cleanArtistName, containsJapanese } from '../utils/youtube';

export interface YouTubePlaylistTrack {
  id: string;
  title: string;
  artist: string;
  channelTitle: string;
  thumbnailUrl: string;
}

export interface YouTubeFetchResult {
  tracks: YouTubePlaylistTrack[];
  skippedUnavailable: number;
}

interface YouTubeThumbnail {
  url?: string;
}

interface YouTubePlaylistItem {
  snippet?: {
    title?: string;
    channelTitle?: string;
    videoOwnerChannelTitle?: string;
    thumbnails?: {
      maxres?: YouTubeThumbnail;
      standard?: YouTubeThumbnail;
      high?: YouTubeThumbnail;
      medium?: YouTubeThumbnail;
      default?: YouTubeThumbnail;
    };
    resourceId?: {
      videoId?: string;
    };
  };
}

interface YouTubeApiErrorBody {
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{
      reason?: string;
      message?: string;
    }>;
  };
}

interface YouTubePlaylistItemsResponse extends YouTubeApiErrorBody {
  nextPageToken?: string;
  pageInfo?: {
    totalResults?: number;
  };
  items?: YouTubePlaylistItem[];
}

interface YouTubeVideoItem {
  id?: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    localized?: {
      title?: string;
    };
  };
  localizations?: Record<
    string,
    {
      title?: string;
    }
  >;
}

interface YouTubeVideosResponse extends YouTubeApiErrorBody {
  items?: YouTubeVideoItem[];
}

function buildYouTubeErrorMessage(
  status: number,
  body: YouTubeApiErrorBody | null
): string {
  const reason = body?.error?.errors?.[0]?.reason ?? '';
  const apiMessage = body?.error?.message ?? '';

  if (reason === 'keyInvalid' || apiMessage.includes('API key not valid')) {
    return 'YouTube Data API キーが無効です。設定画面で正しいAPIキーが入力されているか確認してください。';
  }
  if (
    reason === 'quotaExceeded' ||
    reason === 'dailyLimitExceeded' ||
    reason === 'rateLimitExceeded'
  ) {
    return 'YouTube Data API の利用上限（クォータ）を超過しました。時間をおいて再度お試しください。';
  }
  if (reason === 'accessNotConfigured') {
    return 'Google Cloud Console で YouTube Data API v3 が有効化されていません。APIライブラリから有効化してください。';
  }
  if (reason === 'playlistItemsNotAccessible' || status === 403) {
    return 'プレイリストにアクセスできません。プレイリストが「非公開」になっている場合は、YouTube Music / YouTube で「限定公開」または「公開」に変更してください。';
  }
  if (reason === 'playlistNotFound' || status === 404) {
    return '指定されたプレイリストが見つかりませんでした。プレイリストURL・IDが正しいか、公開設定が「限定公開」または「公開」になっているか確認してください。';
  }
  if (status === 400) {
    return `YouTube API リクエストエラー (400): プレイリストIDまたはAPIキーの形式を確認してください。${apiMessage ? `（${apiMessage}）` : ''}`;
  }

  return `YouTube Data API でエラーが発生しました (HTTP ${status})。${apiMessage ? `詳細: ${apiMessage}` : ''}`;
}

/**
 * videos.list (hl=ja, part=snippet,localizations) を使って
 * 日本語ローカライズタイトルを取得する（50件ずつバッチ取得）。
 */
async function fetchJapaneseLocalizedTitles(
  apiKey: string,
  videoIds: string[]
): Promise<Map<string, { title?: string; channelTitle?: string }>> {
  const localizedMap = new Map<
    string,
    { title?: string; channelTitle?: string }
  >();

  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const params = new URLSearchParams({
      part: 'snippet,localizations',
      hl: 'ja',
      id: chunk.join(','),
      key: apiKey,
    });

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?${params.toString()}`
      );
      if (!response.ok) continue;

      const data = (await response.json()) as YouTubeVideosResponse;
      for (const item of data.items ?? []) {
        const id = item.id?.trim();
        if (!id) continue;

        const jaExplicit =
          item.localizations?.ja?.title?.trim() ||
          item.localizations?.['ja-JP']?.title?.trim() ||
          '';
        const hlLocalized = item.snippet?.localized?.title?.trim() || '';
        const defaultTitle = item.snippet?.title?.trim() || '';

        // 日本語タイトルを最優先で選択
        let bestTitle = jaExplicit;
        if (!bestTitle) {
          if (hlLocalized && containsJapanese(hlLocalized)) {
            bestTitle = hlLocalized;
          } else if (defaultTitle && containsJapanese(defaultTitle)) {
            bestTitle = defaultTitle;
          } else {
            bestTitle = hlLocalized || defaultTitle;
          }
        }

        localizedMap.set(id, {
          title: bestTitle || undefined,
          channelTitle: item.snippet?.channelTitle?.trim() || undefined,
        });
      }
    } catch {
      // videos.list の補足取得に失敗しても playlistItems の取得結果で続行する
    }
  }

  return localizedMap;
}

export async function fetchAllPlaylistTracks(
  apiKey: string,
  playlistId: string,
  onProgress?: (fetchedCount: number, totalResults: number | null) => void
): Promise<YouTubeFetchResult> {
  const trimmedKey = apiKey.trim();
  const trimmedPlaylistId = playlistId.trim();

  if (!trimmedKey) {
    throw new Error('YouTube Data API v3 キーが設定されていません。');
  }
  if (!trimmedPlaylistId) {
    throw new Error(
      '有効なプレイリストURLまたはプレイリストIDが設定されていません。'
    );
  }

  const tracks: YouTubePlaylistTrack[] = [];
  const seenIds = new Set<string>();
  let skippedUnavailable = 0;
  let pageToken: string | undefined = undefined;
  let totalResults: number | null = null;
  let pageCount = 0;
  const maxPages = 100;

  while (pageCount < maxPages) {
    pageCount += 1;

    const params = new URLSearchParams({
      part: 'snippet',
      maxResults: '50',
      playlistId: trimmedPlaylistId,
      key: trimmedKey,
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const url = `https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`;

    let response: Response;
    try {
      response = await fetch(url);
    } catch {
      throw new Error(
        'YouTube Data API への接続に失敗しました。インターネット接続を確認してください。'
      );
    }

    let data: YouTubePlaylistItemsResponse | null = null;
    try {
      data = (await response.json()) as YouTubePlaylistItemsResponse;
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new Error(buildYouTubeErrorMessage(response.status, data));
    }

    if (!data) {
      throw new Error('YouTube Data API から不正なレスポンスが返されました。');
    }

    if (typeof data.pageInfo?.totalResults === 'number') {
      totalResults = data.pageInfo.totalResults;
    }

    const items = data.items ?? [];
    for (const item of items) {
      const snippet = item.snippet;
      const videoId = snippet?.resourceId?.videoId?.trim();
      const rawTitle = snippet?.title?.trim() ?? '';

      if (
        !videoId ||
        !rawTitle ||
        rawTitle === 'Deleted video' ||
        rawTitle === 'Private video' ||
        rawTitle === '削除された動画' ||
        rawTitle === '非公開動画'
      ) {
        skippedUnavailable += 1;
        continue;
      }

      if (seenIds.has(videoId)) {
        continue;
      }
      seenIds.add(videoId);

      const rawChannel =
        snippet?.videoOwnerChannelTitle?.trim() ||
        snippet?.channelTitle?.trim() ||
        '';
      const thumbs = snippet?.thumbnails;
      const thumbnailUrl =
        thumbs?.high?.url ||
        thumbs?.medium?.url ||
        thumbs?.standard?.url ||
        thumbs?.default?.url ||
        '';

      tracks.push({
        id: videoId,
        title: rawTitle,
        artist: cleanArtistName(rawChannel),
        channelTitle: rawChannel,
        thumbnailUrl,
      });
    }

    onProgress?.(tracks.length, totalResults);

    if (!data.nextPageToken) {
      break;
    }
    pageToken = data.nextPageToken;
  }

  // 日本語ローカライズタイトルを videos.list (hl=ja) で補完
  if (tracks.length > 0) {
    const localizedMap = await fetchJapaneseLocalizedTitles(
      trimmedKey,
      tracks.map((t) => t.id)
    );

    for (const track of tracks) {
      const localized = localizedMap.get(track.id);
      if (!localized) continue;

      if (localized.title) {
        // 元のタイトルが日本語を含まず、ローカライズ側が日本語を含む場合、または明示的jaタイトルがある場合は優先
        if (containsJapanese(localized.title) || !containsJapanese(track.title)) {
          track.title = localized.title;
        }
      }

      if (
        localized.channelTitle &&
        !containsJapanese(track.artist) &&
        containsJapanese(localized.channelTitle)
      ) {
        track.channelTitle = localized.channelTitle;
        track.artist = cleanArtistName(localized.channelTitle);
      }
    }
  }

  return { tracks, skippedUnavailable };
}
