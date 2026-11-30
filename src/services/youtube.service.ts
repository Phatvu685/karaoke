// ============================================================
// YouTube Service – Data API v3 + Direct Search (No API Key needed)
// ============================================================
import { YouTubeSearchResult, PaginatedResponse } from '@/types';
import { formatISO8601Duration } from '@/lib/utils';
import ytSearch from 'yt-search';

const BASE_URL = 'https://www.googleapis.com/youtube/v3';

export function extractYouTubeVideoId(urlOrId: string): string | null {
  const trimmed = urlOrId.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match ? match[1] : null;
}

// ─── Search via yt-search (NO API KEY REQUIRED) ─────────────
export async function searchKaraokeFree(
  query: string,
  maxResults = 15
): Promise<PaginatedResponse<YouTubeSearchResult>> {
  // Check if query is a direct video link or ID
  const directId = extractYouTubeVideoId(query);
  if (directId) {
    try {
      const videoInfo = await ytSearch({ videoId: directId });
      if (videoInfo) {
        return {
          items: [
            {
              videoId: videoInfo.videoId,
              title: videoInfo.title,
              channelTitle: videoInfo.author?.name || 'YouTube',
              thumbnail: videoInfo.thumbnail || `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
              duration: videoInfo.timestamp || '',
              publishedAt: videoInfo.ago || '',
              description: videoInfo.description,
            },
          ],
          total: 1,
        };
      }
    } catch {
      return {
        items: [
          {
            videoId: directId,
            title: `YouTube Video (${directId})`,
            channelTitle: 'YouTube',
            thumbnail: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
            duration: '',
            publishedAt: '',
          },
        ],
        total: 1,
      };
    }
  }

  const searchQuery = query.toLowerCase().includes('karaoke')
    ? query
    : `${query} karaoke`;

  const r = await ytSearch(searchQuery);
  const videos = (r.videos || []).slice(0, maxResults);

  const items: YouTubeSearchResult[] = videos.map((v) => ({
    videoId: v.videoId,
    title: v.title,
    channelTitle: v.author?.name || 'Karaoke',
    thumbnail: v.thumbnail || v.image || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
    duration: v.timestamp || '',
    publishedAt: v.ago || '',
    description: v.description,
  }));

  return {
    items,
    total: items.length,
  };
}

// ─── Search with Fallback (Try Google Cloud API, else ytSearch) ──
export async function searchKaraokeVideos(
  query: string,
  maxResults = 12,
  pageToken?: string
): Promise<PaginatedResponse<YouTubeSearchResult>> {
  const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;

  // If no valid API key, use free search directly
  if (!apiKey || apiKey === 'placeholder-youtube-key' || apiKey.length < 10) {
    return searchKaraokeFree(query, maxResults);
  }

  try {
    const params = new URLSearchParams({
      part: 'snippet',
      q: `${query} karaoke`,
      type: 'video',
      videoEmbeddable: 'true',
      maxResults: String(maxResults),
      key: apiKey,
      ...(pageToken ? { pageToken } : {}),
    });

    const res = await fetch(`${BASE_URL}/search?${params}`);
    if (!res.ok) {
      console.warn('[YouTube API v3] Failed, falling back to free search');
      return searchKaraokeFree(query, maxResults);
    }

    const data = await res.json();
    const videoIds: string[] = (data.items || []).map(
      (item: { id: { videoId: string } }) => item.id.videoId
    );

    let durationsMap: Record<string, string> = {};
    if (videoIds.length > 0) {
      try {
        durationsMap = await fetchVideoDurations(videoIds, apiKey);
      } catch {
        // non-fatal
      }
    }

    const items: YouTubeSearchResult[] = (data.items || []).map(
      (item: {
        id: { videoId: string };
        snippet: {
          title: string;
          channelTitle: string;
          thumbnails: { high?: { url: string }; medium?: { url: string }; default?: { url: string } };
          publishedAt: string;
          description?: string;
        };
      }) => ({
        videoId: item.id.videoId,
        title: decodeHTMLEntities(item.snippet.title),
        channelTitle: item.snippet.channelTitle,
        thumbnail:
          item.snippet.thumbnails?.high?.url ||
          item.snippet.thumbnails?.medium?.url ||
          item.snippet.thumbnails?.default?.url ||
          '',
        duration: durationsMap[item.id.videoId] ?? '',
        publishedAt: item.snippet.publishedAt,
        description: item.snippet.description,
      })
    );

    return {
      items,
      total: data.pageInfo?.totalResults ?? items.length,
      nextPageToken: data.nextPageToken,
    };
  } catch {
    return searchKaraokeFree(query, maxResults);
  }
}

// ─── Fetch durations via API ────────────────────────────────
async function fetchVideoDurations(videoIds: string[], apiKey: string): Promise<Record<string, string>> {
  const params = new URLSearchParams({
    part: 'contentDetails',
    id: videoIds.join(','),
    key: apiKey,
  });

  const res = await fetch(`${BASE_URL}/videos?${params}`);
  if (!res.ok) return {};

  const data = await res.json();
  const map: Record<string, string> = {};
  for (const item of data.items || []) {
    map[item.id] = formatISO8601Duration(item.contentDetails?.duration ?? '');
  }
  return map;
}

// ─── Get single video info ─────────────────────────────────
export async function getVideoInfo(videoId: string): Promise<YouTubeSearchResult | null> {
  try {
    const video = await ytSearch({ videoId });
    if (video) {
      return {
        videoId: video.videoId,
        title: video.title,
        channelTitle: video.author?.name || 'YouTube',
        thumbnail: video.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        duration: video.timestamp || '',
        publishedAt: video.ago || '',
        description: video.description,
      };
    }
  } catch {
    // fallback
  }

  return {
    videoId,
    title: `Karaoke Video (${videoId})`,
    channelTitle: 'YouTube',
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    duration: '',
    publishedAt: '',
  };
}

// ─── Helpers ───────────────────────────────────────────────
function decodeHTMLEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
