import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// POST /api/rooms/[id]/join
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const { password } = body;

  // Check room
  const { data: room, error: roomError } = await supabase
    .from('rooms').select('*').eq('id', id).single();
  if (roomError || !room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

  // Check password
  if (room.password && room.password !== password) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 403 });
  }

  // Upsert member
  const { error } = await supabase.from('room_members').upsert({
    room_id: id,
    user_id: user.id,
    role: 'member',
  }, { onConflict: 'room_id,user_id' });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

// DELETE /api/rooms/[id]/join – leave room
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await supabase.from('room_members').delete()
    .eq('room_id', id).eq('user_id', user.id);

  return NextResponse.json({ success: true });
}
