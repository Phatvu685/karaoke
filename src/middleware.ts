import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  try {
    return await updateSession(request);
  } catch (e) {
    console.warn('[Middleware] Session update skipped:', e);
    return NextResponse.next({ request });
  }
}

export const config = {
  // Loại trừ static files VÀ api/ routes để tránh chặn các API công khai như /api/youtube
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
