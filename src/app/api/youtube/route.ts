import { NextRequest, NextResponse } from 'next/server';
import { searchKaraokeVideos, getVideoInfo } from '@/services/youtube.service';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');
  const videoId = searchParams.get('videoId');
  const pageToken = searchParams.get('pageToken') ?? undefined;
  const maxResults = parseInt(searchParams.get('maxResults') ?? '12');
  const karaokeOnly = searchParams.get('karaokeOnly') !== 'false';

  try {
    if (videoId) {
      const info = await getVideoInfo(videoId);
      if (!info) return NextResponse.json({ error: 'Video not found' }, { status: 404 });
      return NextResponse.json(info);
    }

    if (!q || !q.trim()) {
      return NextResponse.json({ items: [], total: 0 });
    }

    const results = await searchKaraokeVideos(q, maxResults, pageToken, karaokeOnly);
    return NextResponse.json(results);
  } catch (err: unknown) {
    const e = err as Error;
    console.error('[YouTube API Route Error]:', e.message);
    // Trả về kết quả rỗng kèm status 200 để giao diện không bị gián đoạn hay báo lỗi đỏ
    return NextResponse.json({ items: [], total: 0, error: e.message });
  }
}
