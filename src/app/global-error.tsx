'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body className="bg-[#09081a] text-white flex items-center justify-center min-h-screen p-4">
        <div className="text-center max-w-md p-6 rounded-2xl bg-purple-950/40 border border-purple-500/30">
          <h2 className="text-lg font-bold mb-2">Đã xảy ra sự cố kết nối</h2>
          <p className="text-xs text-purple-300 mb-4">Vui lòng tải lại hoặc thử lại trang.</p>
          <button
            onClick={() => reset()}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-xl text-white text-xs font-bold transition-all"
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
