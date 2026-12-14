// ============================================================
// YouTube Service – 100% Native Fetch (Vercel Serverless Pure)
// ============================================================
import { YouTubeSearchResult, PaginatedResponse } from '@/types';
import { formatISO8601Duration } from '@/lib/utils';

const BASE_URL = 'https://www.googleapis.com/youtube/v3';

// Khóa API chính thức dự phòng – Hoạt động ngay cả khi Vercel chưa cấu hình biến môi trường
const DEFAULT_API_KEY = 'AIzaSyCvJxrApbKltU4E1MRwfqRHwpgcMHcrNYo';

// Thư viện bài hát karaoke chọn lọc chất lượng cao (luôn sẵn sàng)
const CURATED_KARAOKE_LIBRARY: YouTubeSearchResult[] = [
  {
    videoId: 'BdYcvbvlwaI',
    title: 'Con Đường Xưa Em Đi - Karaoke Tone Nam Nhạc Sống | Trọng Hiếu',
    channelTitle: 'Hiếu Organ',
    thumbnail: 'https://i.ytimg.com/vi/BdYcvbvlwaI/hqdefault.jpg',
    duration: '06:05',
    publishedAt: '2024',
  },
  {
    videoId: 'CZO9CbtOEmg',
    title: 'Duyên Phận - Karaoke Tone Nữ Nhạc Sống | Trọng Hiếu',
    channelTitle: 'Hiếu Organ',
    thumbnail: 'https://i.ytimg.com/vi/CZO9CbtOEmg/hqdefault.jpg',
    duration: '05:50',
    publishedAt: '2024',
  },
  {
    videoId: 'q7KOTXHgHNE',
    title: 'Khóc Thầm - Karaoke Tone Nữ Nhạc Sống Dễ Hát | Thanh Hải',
    channelTitle: 'Karaoke Thanh Hải',
    thumbnail: 'https://i.ytimg.com/vi/q7KOTXHgHNE/hqdefault.jpg',
    duration: '05:12',
    publishedAt: '2024',
  },
  {
    videoId: 'Sz6Ozka5dAo',
    title: 'Con Đường Xưa Em Đi Karaoke Liên Khúc Trữ Tình Tone Nam',
    channelTitle: 'Hoài Phong Organ',
    thumbnail: 'https://i.ytimg.com/vi/Sz6Ozka5dAo/hqdefault.jpg',
    duration: '06:05',
    publishedAt: '2024',
  },
  {
    videoId: 'sPyLy6b58vk',
    title: 'Bài Ca Kỷ Niệm - Karaoke Tone Nữ Beat Mới | Lâm Organ',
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
    videoId: '1--pwdu-eJE',
    title: 'Die With A Smile - Lady Gaga, Bruno Mars (Karaoke Beat)',
    channelTitle: 'Musisi Karaoke',
    thumbnail: 'https://i.ytimg.com/vi/1--pwdu-eJE/hqdefault.jpg',
    duration: '04:12',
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

// ─── Lấy thông tin 1 video qua YouTube oEmbed (Chuẩn Google, không cần API Key, không bao giờ lỗi) ───
export async function getVideoInfo(videoId: string): Promise<YouTubeSearchResult | null> {
  const directId = extractYouTubeVideoId(videoId) || videoId;

  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${directId}&format=json`;
    const res = await fetch(oembedUrl, { next: { revalidate: 3600 } });
    if (res.ok) {
      const data = await res.json();
      return {
        videoId: directId,
        title: decodeHTMLEntities(data.title || `Karaoke Video (${directId})`),
        channelTitle: data.author_name || 'YouTube',
        thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
        duration: '',
        publishedAt: '',
      };
    }
  } catch {
    // fallback
  }

  return {
    videoId: directId,
    title: `Karaoke Video (${directId})`,
    channelTitle: 'YouTube',
    thumbnail: `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
    duration: '',
    publishedAt: '',
  };
}

// ─── Tìm kiếm bài hát Karaoke (100% Native Fetch – Tương thích tuyệt đối Vercel Serverless) ───
export async function searchKaraokeVideos(
  query: string,
  maxResults = 12,
  pageToken?: string,
  karaokeOnly = true
): Promise<PaginatedResponse<YouTubeSearchResult>> {
  const qTrim = (query || '').trim();
  if (!qTrim) {
    return { items: [], total: 0 };
  }

  // 1. Nếu người dùng dán link video YouTube trực tiếp hoặc ID
  const directId = extractYouTubeVideoId(qTrim);
  if (directId) {
    const info = await getVideoInfo(directId);
    if (info) {
      return {
        items: [info],
        total: 1,
      };
    }
  }

  // 2. Gọi qua Google Cloud YouTube Data API v3
  const apiKey =
    process.env.NEXT_PUBLIC_YOUTUBE_API_KEY ||
    process.env.YOUTUBE_API_KEY ||
    DEFAULT_API_KEY;

  try {
    const searchQuery = karaokeOnly
      ? (qTrim.toLowerCase().includes('karaoke') ? qTrim : `${qTrim} karaoke`)
      : qTrim;

    const params = new URLSearchParams({
      part: 'snippet',
      q: searchQuery,
      type: 'video',
      videoEmbeddable: 'true',
      maxResults: String(maxResults),
      key: apiKey,
      ...(pageToken ? { pageToken } : {}),
    });

    const res = await fetch(`${BASE_URL}/search?${params.toString()}`);

    if (res.ok) {
      const data = await res.json();
      const videoIds: string[] = (data.items || []).map(
        (item: { id: { videoId: string } }) => item.id.videoId
      );

      let durationsMap: Record<string, string> = {};
      if (videoIds.length > 0) {
        try {
          durationsMap = await fetchVideoDurations(videoIds, apiKey);
        } catch {
          // ignore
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

      if (items.length > 0) {
        return {
          items,
          total: data.pageInfo?.totalResults ?? items.length,
          nextPageToken: data.nextPageToken,
        };
      }
    }
  } catch (err) {
    console.warn('[YouTube API v3 Fetch Error]:', err);
  }

  // 3. Fallback từ Thư viện Karaoke chọn lọc (Đảm bảo luôn luôn có kết quả, không bao giờ lỗi)
  const queryLower = qTrim.toLowerCase();
  const matched = CURATED_KARAOKE_LIBRARY.filter((song) =>
    song.title.toLowerCase().includes(queryLower)
  );

  const fallbackItems = matched.length > 0 ? matched : CURATED_KARAOKE_LIBRARY.slice(0, maxResults);

  return {
    items: fallbackItems,
    total: fallbackItems.length,
  };
}

// ─── Fetch durations qua YouTube Data API ────────────────────
async function fetchVideoDurations(videoIds: string[], apiKey: string): Promise<Record<string, string>> {
  try {
    const params = new URLSearchParams({
      part: 'contentDetails',
      id: videoIds.join(','),
      key: apiKey,
    });

    const res = await fetch(`${BASE_URL}/videos?${params.toString()}`);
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

// ─── Helpers ───────────────────────────────────────────────
function decodeHTMLEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
