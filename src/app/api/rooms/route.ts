import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateRoomCode } from '@/lib/utils';

// POST /api/rooms – create room
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { name, password, isPublic = true } = body;
  if (!name?.trim()) return NextResponse.json({ error: 'Room name required' }, { status: 400 });

  const code = generateRoomCode();
  const { data: room, error } = await supabase.from('rooms').insert({
    name: name.trim(),
    code,
    password: password || null,
    owner_id: user.id,
    is_public: isPublic,
  }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Add owner as member
  await supabase.from('room_members').insert({
    room_id: room.id,
    user_id: user.id,
    role: 'owner',
  });

  // Init playback state
  await supabase.from('room_playback').insert({
    room_id: room.id,
    video_id: null,
    is_playing: false,
    current_time: 0,
    volume: 70,
  });

  return NextResponse.json(room, { status: 201 });
}

// GET /api/rooms – list public rooms
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    const { data, error } = await supabase.from('rooms').select('*').eq('code', code.toUpperCase()).single();
    if (error || !data) return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    return NextResponse.json(data);
  }

  const { data, error } = await supabase
    .from('rooms')
    .select('*, room_members(count)')
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
