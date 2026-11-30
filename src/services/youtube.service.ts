// ============================================================
// YouTube Service – Data API v3 + Direct Search + Fail-safe
// ============================================================
import { YouTubeSearchResult, PaginatedResponse } from '@/types';
import { formatISO8601Duration } from '@/lib/utils';
import ytSearch from 'yt-search';

const BASE_URL = 'https://www.googleapis.com/youtube/v3';

// Khóa API mặc định hoạt động ngay cả khi chưa thiết lập biến môi trường trên Vercel
const DEFAULT_API_KEY = 'AIzaSyCvJxrApbKltU4E1MRwfqRHwpgcMHcrNYo';

// Danh sách bài hát karaoke nổi bật dự phòng (luôn sẵn sàng khi mạng/serverless gặp sự cố)
const FALLBACK_KARAOKE_LIBRARY: YouTubeSearchResult[] = [
  {
    videoId: 'BdYcvbvlwaI',
    title: 'Duyên Phận - Karaoke Tone Nữ Nhạc Sống Trực Tuyến',
    channelTitle: 'Hiếu Organ',
    thumbnail: 'https://i.ytimg.com/vi/BdYcvbvlwaI/hqdefault.jpg',
    duration: '05:50',
    publishedAt: '2024',
  },
  {
    videoId: 'q7KOTXHgHNE',
    title: 'Khóc Thầm - Karaoke Tone Nữ Nhạc Sống Dễ Hát Beat Mới',
    channelTitle: 'Karaoke Thanh Hải',
    thumbnail: 'https://i.ytimg.com/vi/q7KOTXHgHNE/hqdefault.jpg',
    duration: '05:12',
    publishedAt: '2024',
  },
  {
    videoId: 'Sz6Ozka5dAo',
    title: 'Con Đường Xưa Em Đi - Karaoke Liên Khúc Trữ Tình Tone Nam',
    channelTitle: 'Hoài Phong Organ',
    thumbnail: 'https://i.ytimg.com/vi/Sz6Ozka5dAo/hqdefault.jpg',
    duration: '06:05',
    publishedAt: '2024',
  },
  {
    videoId: 'sPyLy6b58vk',
    title: 'Bài Ca Kỷ Niệm - Karaoke Tone Nữ Beat Mới',
    channelTitle: 'Karaoke Lâm Organ',
    thumbnail: 'https://i.ytimg.com/vi/sPyLy6b58vk/hqdefault.jpg',
    duration: '04:45',
    publishedAt: '2024',
  },
  {
    videoId: 'ickJcCP_Ze4',
    title: 'Trách Ai Vô Tình - Karaoke Tone Nam Nhạc Sống Cha Cha',
    channelTitle: 'Cẩm Tiên Organ',
    thumbnail: 'https://i.ytimg.com/vi/ickJcCP_Ze4/hqdefault.jpg',
    duration: '05:30',
    publishedAt: '2024',
  },
  {
    videoId: 'NLeW62QldPc',
    title: 'Chiều Sân Ga - Karaoke Tone Nữ Nhạc Sống Trữ Tình Bolero',
    channelTitle: 'Karaoke Tuyển Chọn',
    thumbnail: 'https://i.ytimg.com/vi/NLeW62QldPc/hqdefault.jpg',
    duration: '05:15',
    publishedAt: '2024',
  },
  {
    videoId: 'xeSXprAVzpU',
    title: 'Đắp Mộ Cuộc Tình - Karaoke Tone Nam Dễ Hát Nhất',
    channelTitle: 'Karaoke Việt',
    thumbnail: 'https://i.ytimg.com/vi/xeSXprAVzpU/hqdefault.jpg',
    duration: '05:40',
    publishedAt: '2024',
  },
  {
    videoId: '1LvXgNOOxMU',
    title: 'Ai Chung Tình Được Mãi - Karaoke Beat Chuẩn Tone Nam',
    channelTitle: 'Karaoke Official',
    thumbnail: 'https://i.ytimg.com/vi/1LvXgNOOxMU/hqdefault.jpg',
    duration: '04:55',
    publishedAt: '2024',
  },
];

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

// ─── Search via yt-search (Có bọc try/catch chống sập trên Vercel) ─────────────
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

  try {
    const r = await ytSearch(searchQuery);
    const videos = (r.videos || []).slice(0, maxResults);

    if (videos.length > 0) {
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
  } catch (err) {
    console.warn('[yt-search] Free search failed on serverless, using library fallback:', err);
  }

  // Fallback an toàn nếu ytSearch bị Vercel/YouTube chặn
  const filtered = FALLBACK_KARAOKE_LIBRARY.filter((song) =>
    song.title.toLowerCase().includes(query.toLowerCase())
  );
  const items = filtered.length > 0 ? filtered : FALLBACK_KARAOKE_LIBRARY.slice(0, maxResults);

  return {
    items,
    total: items.length,
  };
}

// ─── Search with Fallback (Luôn ưu tiên YouTube Data API v3 chính thống) ──
export async function searchKaraokeVideos(
  query: string,
  maxResults = 12,
  pageToken?: string
): Promise<PaginatedResponse<YouTubeSearchResult>> {
  // Lấy key từ biến môi trường hoặc dùng key dự phòng tích hợp sẵn
  const apiKey =
    process.env.NEXT_PUBLIC_YOUTUBE_API_KEY ||
    process.env.YOUTUBE_API_KEY ||
    DEFAULT_API_KEY;

  // Xử lý nếu người dùng dán trực tiếp link YouTube hoặc ID bài hát
  const directId = extractYouTubeVideoId(query);
  if (directId) {
    const info = await getVideoInfo(directId);
    if (info) {
      return {
        items: [info],
        total: 1,
      };
    }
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

    const res = await fetch(`${BASE_URL}/search?${params}`, {
      next: { revalidate: 60 }, // Cache 60s để tiết kiệm quota
    });

    if (!res.ok) {
      console.warn('[YouTube API v3] HTTP', res.status, '- Falling back to free search');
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
          `https://i.ytimg.com/vi/${item.id.videoId}/hqdefault.jpg`,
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
  } catch (err) {
    console.warn('[YouTube API v3] Exception, falling back:', err);
    return searchKaraokeFree(query, maxResults);
  }
}

// ─── Fetch durations via API ────────────────────────────────
async function fetchVideoDurations(videoIds: string[], apiKey: string): Promise<Record<string, string>> {
  try {
    const params = new URLSearchParams({
      part: 'contentDetails',
      id: videoIds.join(','),
      key: apiKey,
    });

    const res = await fetch(`${BASE_URL}/videos?${params}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return {};

    const data = await res.json();
    const map: Record<string, string> = {};
    for (const item of data.items || []) {
      map[item.id] = formatISO8601Duration(item.contentDetails?.duration ?? '');
    }
    return map;
  } catch {
    return {};
  }
}

// ─── Get single video info ─────────────────────────────────
export async function getVideoInfo(videoId: string): Promise<YouTubeSearchResult | null> {
  const apiKey =
    process.env.NEXT_PUBLIC_YOUTUBE_API_KEY ||
    process.env.YOUTUBE_API_KEY ||
    DEFAULT_API_KEY;

  try {
    const params = new URLSearchParams({
      part: 'snippet,contentDetails',
      id: videoId,
      key: apiKey,
    });

    const res = await fetch(`${BASE_URL}/videos?${params}`);
    if (res.ok) {
      const data = await res.json();
      const item = data.items?.[0];
      if (item) {
        return {
          videoId,
          title: decodeHTMLEntities(item.snippet.title),
          channelTitle: item.snippet.channelTitle,
          thumbnail:
            item.snippet.thumbnails?.high?.url ||
            item.snippet.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          duration: formatISO8601Duration(item.contentDetails?.duration ?? ''),
          publishedAt: item.snippet.publishedAt,
          description: item.snippet.description,
        };
      }
    }
  } catch {
    // API failed, try yt-search
  }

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
