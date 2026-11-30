import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// POST /api/rooms/[id]/queue – add song
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roomId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { videoId, title, artist, thumbnail, duration } = body;
  if (!videoId || !title) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

  // Upsert song
  const { data: song } = await supabase.from('songs').upsert({
    video_id: videoId,
    title,
    artist: artist ?? '',
    thumbnail: thumbnail ?? '',
    duration: duration ?? '',
  }, { onConflict: 'video_id' }).select().single();

  // Get max position
  const { data: maxData } = await supabase
    .from('room_queue')
    .select('position')
    .eq('room_id', roomId)
    .order('position', { ascending: false })
    .limit(1)
    .single();

  const position = (maxData?.position ?? 0) + 1;

  const { data: queueItem, error } = await supabase.from('room_queue').insert({
    room_id: roomId,
    song_id: song?.id,
    position,
    added_by: user.id,
  }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(queueItem, { status: 201 });
}

// GET /api/rooms/[id]/queue
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roomId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('room_queue')
    .select('*, songs(*)')
    .eq('room_id', roomId)
    .order('position');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
