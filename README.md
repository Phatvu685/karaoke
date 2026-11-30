# 🎤 KARAOKE HUB – PHÒNG KARAOKE VIRTUAL VIP

**Karaoke Hub** là ứng dụng phòng karaoke online trên nền tảng Web (Next.js 15, TypeScript, Tailwind CSS, Web Audio API, YouTube IFrame API và Supabase). Ứng dụng mô phỏng không gian phòng hát VIP phong cách Neon Nightclub hiện đại, cho phép tìm kiếm bài hát karaoke từ YouTube, sử dụng điện thoại/máy tính làm micro thời gian thực và phát ra loa Bluetooth/AUX.

---

## 🌟 TÍNH NĂNG NỔI BẬT

1. **Giao diện Luxury Karaoke Room (Neon Nightclub)**:
   - Không gian phòng VIP sang trọng với hiệu ứng ánh sáng đèn LED viền chuyển động, dải màu neon tím/xanh/hồng, canvas beam lights.
   - Màn hình TV trung tâm tỉ lệ 16:9 phát video karaoke YouTube.
   - Bảng điều khiển, thanh tiến trình, VU meter thời gian thực.
2. **Hệ thống Micro & Bàn Mixer Âm Thanh Thực Tế**:
   - Web Audio API Node Graph đầy đủ: `MediaStreamSource` -> `Noise Gate` -> `EQ (Bass/Treble)` -> `DynamicsCompressor` -> `Echo (Delay Feedback)` -> `Reverb (Convolver Impulse)` -> `Mic Gain` -> `AudioDestination`.
   - Mixer điều chỉnh âm lượng Micro, Nhạc, Echo, Reverb, Bass, Treble, Mic Gain, Noise Gate theo thời gian thực.
   - Hỗ trợ khử ồn (Noise Suppression), khử vọng (Echo Cancellation), chống hú.
3. **Tích hợp YouTube IFrame Player & YouTube Data API v3**:
   - Tìm kiếm bài hát karaoke theo tên bài, ca sĩ, thể loại (Bolero, Nhạc trẻ, Pop, v.v.).
   - Điều khiển phát/dừng, chuyển bài, lặp lại, xáo trộn bài.
   - Thêm vào hàng chờ (Queue), kéo thả sắp xếp thứ tự phát.
4. **Phòng Karaoke Trực Tuyến & Đồng Bộ**:
   - Tạo phòng karaoke VIP với mã phòng (Room Code) và mật khẩu bảo vệ.
   - Quản lý danh sách thành viên trong phòng.
   - Đồng bộ phát nhạc qua Supabase Realtime.
5. **Tài Khoản & Cá Nhân Hóa (Supabase Auth & Database)**:
   - Đăng ký / Đăng nhập.
   - Lưu trữ danh sách bài hát yêu thích (Favorites).
   - Lưu trữ lịch sử các bài đã hát (History).

---

## 🚀 HƯỚNG DẪN CÀI ĐẶT & CHẠY ỨNG DỤNG

### Bước 1: Cấu hình biến môi trường (.env.local)

> **🎉 ĐẶC BIỆT: KHÔNG BẮT BUỘC CẦN YOUTUBE API KEY!**
> Hệ thống đã được tích hợp cơ chế **tìm kiếm thông minh tự động (Zero-Key)**:
> - Bạn có thể **tìm kiếm bất kỳ bài hát nào** hoàn toàn miễn phí mà **không cần Google Cloud / API Key**.
> - Bạn cũng có thể **dán trực tiếp link YouTube** (ví dụ: `https://youtu.be/...` hoặc `https://www.youtube.com/watch?v=...`) vào ô tìm kiếm để phát ngay lập tức!

Nếu muốn sử dụng Supabase để lưu tài khoản và phòng online, hãy cấu hình file `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
# NEXT_PUBLIC_YOUTUBE_API_KEY có thể để trống hoặc dùng key Google Cloud nếu có
NEXT_PUBLIC_YOUTUBE_API_KEY=
```

> **Cách lấy YouTube Data API v3 Key miễn phí:**
> 1. Truy cập [Google Cloud Console](https://console.cloud.google.com/).
> 2. Tạo một project mới (hoặc chọn project có sẵn).
> 3. Vào menu **APIs & Services** -> **Library**, tìm kiếm `YouTube Data API v3` và bấm **Enable**.
> 4. Vào mục **Credentials** -> **Create Credentials** -> **API Key**. Copy API key và dán vào `NEXT_PUBLIC_YOUTUBE_API_KEY`.

> **Cách thiết lập Supabase:**
> 1. Đăng ký tài khoản miễn phí tại [Supabase.com](https://supabase.com).
> 2. Tạo một Project mới.
> 3. Vào **Settings** -> **API**, copy `Project URL` và `anon public key`.
> 4. Vào mục **SQL Editor**, mở file [supabase/migrations/001_initial.sql](./supabase/migrations/001_initial.sql) trong project này, dán toàn bộ nội dung và bấm **Run**. Toàn bộ 10 bảng, RLS và Realtime sẽ được khởi tạo tự động.

### Bước 2: Chạy ứng dụng ở môi trường phát triển (Development)

Trong thư mục dự án:

```bash
npm run dev
```

Mở trình duyệt truy cập: [http://localhost:3000](http://localhost:3000)

---

## 📱 HƯỚNG DẪN DÙNG ĐIỆN THOẠI LÀM MICRO HÁT RA LOA NGOÀI

Để có trải nghiệm hát karaoke tốt nhất không bị hú và trễ tiếng:

1. **Kết nối điện thoại với loa ngoài**:
   - **Ưu tiên cáp AUX (dây 3.5mm hoặc Type-C/Lightning sang 3.5mm)**: Cho độ trễ gần như 0ms, hát tức thì cực chuẩn.
   - **Loa Bluetooth**: Kết nối điện thoại với loa Bluetooth qua phần Cài đặt Bluetooth của điện thoại trước. *Lưu ý: Bluetooth có thể trễ từ 100ms - 200ms tùy chuẩn codec của loa*.
2. **Truy cập Karaoke Hub trên trình duyệt điện thoại (Chrome trên Android / Safari trên iOS)**.
3. **Tìm và chọn bài hát karaoke** bằng nút **Tìm Bài Hát**.
4. **Bấm nút Bật Micro** trên màn hình. Trình duyệt sẽ hỏi quyền truy cập micro:
   - Hãy chọn **Cho phép (Allow)**.
5. **Mở bảng Mixer (icon 🎛️)** để tinh chỉnh:
   - Tăng **Echo** lên khoảng 30% - 40% để giọng ngân vang.
   - Tăng **Reverb** lên khoảng 20% - 30% để tạo chiều sâu không gian phòng hát.
   - Bật **Echo Cancellation** và **Noise Suppression**.
6. **Vị trí đứng hát**:
   - Đặt điện thoại hướng ra xa màng loa để tránh micro thu lại tiếng từ loa gây hú âm thanh (feedback loop).

---

## 📁 KIẾN TRÚC MÃ NGUỒN

```
src/
├── app/                  # Next.js App Router (layout, page, api routes)
│   ├── api/
│   │   ├── rooms/        # Quản lý phòng & hàng chờ
│   │   └── youtube/      # Tìm kiếm bài hát qua YouTube Data API
│   ├── globals.css       # Hiệu ứng LED, Neon glow, Glassmorphism
│   └── page.tsx          # Trang Karaoke chính
├── components/           # Component giao diện chung (LightBeams, Waveform, Providers)
├── features/             # Module chức năng theo domain
│   ├── audio/            # Xử lý âm thanh
│   ├── auth/             # Modal đăng nhập / đăng ký
│   ├── karaoke/          # Stage TV, Sidebar, Controls, Queue
│   ├── microphone/       # Bàn Mixer, VU Meter
│   ├── rooms/            # Modal tạo / tham gia phòng
│   └── youtube/          # Modal tìm kiếm bài hát YouTube
├── hooks/                # Custom React Hooks
│   ├── useMicrophone.ts  # Điều khiển thu micro & Web Audio
│   ├── useYouTubePlayer.ts # Tích hợp YouTube IFrame API
│   ├── useFavorites.ts   # Lưu bài hát yêu thích
│   └── useRoom.ts        # Đồng bộ phòng qua Supabase Realtime
├── lib/
│   ├── supabase/         # Khởi tạo Supabase client/server
│   └── utils.ts          # Hàm tiện ích format, debounce, clamp
├── services/
│   ├── audio.service.ts  # Web Audio API Graph (Gain, EQ, Compressor, Convolver, Delay)
│   └── youtube.service.ts# Gọi YouTube API v3
├── store/
│   └── index.ts          # Zustand stores quản lý trạng thái
└── types/
    └── index.ts          # Định nghĩa TypeScript Types
```
