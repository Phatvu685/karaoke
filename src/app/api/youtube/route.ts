import { NextRequest, NextResponse } from 'next/server';
import { searchKaraokeVideos, getVideoInfo } from '@/services/youtube.service';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');
  const videoId = searchParams.get('videoId');
  const pageToken = searchParams.get('pageToken') ?? undefined;
  const maxResults = parseInt(searchParams.get('maxResults') ?? '12');

  try {
    if (videoId) {
      const info = await getVideoInfo(videoId);
      if (!info) return NextResponse.json({ error: 'Video not found' }, { status: 404 });
      return NextResponse.json(info);
    }

    if (!q) return NextResponse.json({ error: 'Missing q parameter' }, { status: 400 });
    const results = await searchKaraokeVideos(q, maxResults, pageToken);
    return NextResponse.json(results);
  } catch (err: unknown) {
    const e = err as Error;
    console.error('[YouTube API]', e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
