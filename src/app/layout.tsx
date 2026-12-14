import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';

const inter = Inter({ subsets: ['latin', 'vietnamese'] });

export const metadata: Metadata = {
  title: 'Karaoke Hub – Phòng Karaoke Online VIP',
  description: 'Phòng karaoke VIP ngay trên trình duyệt. Hát karaoke cùng bạn bè với micro điện thoại và loa Bluetooth.',
  icons: { icon: '/favicon.ico' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#080817',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={inter.className} style={{ background: '#080817' }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
