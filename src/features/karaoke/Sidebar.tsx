'use client';
import { motion } from 'framer-motion';
import {
  Mic, Home, Search, Star, Clock, ListMusic, Users,
  LogOut, Crown, ChevronDown, X, User as UserIcon,
} from 'lucide-react';
import { useUIStore, useAuthStore, usePlayerStore } from '@/store';
import type { SidebarTab } from '@/types';

const navItems: { id: SidebarTab; label: string; icon: React.ReactNode }[] = [
  { id: 'room', label: 'Phòng Karaoke', icon: <Home size={18} /> },
  { id: 'search', label: 'Tìm kiếm', icon: <Search size={18} /> },
  { id: 'favorites', label: 'Yêu thích', icon: <Star size={18} /> },
  { id: 'history', label: 'Lịch sử', icon: <Clock size={18} /> },
  { id: 'playlists', label: 'Danh sách phát', icon: <ListMusic size={18} /> },
  { id: 'my-room', label: 'Phòng của tôi', icon: <Users size={18} /> },
];

export function Sidebar() {
  const { activeSidebarTab, setActiveSidebarTab, setSidebarOpen, setSearchOpen } = useUIStore();
  const { user } = useAuthStore();

  const handleNav = (id: SidebarTab) => {
    if (id === 'search') { setSearchOpen(true); return; }
    setActiveSidebarTab(id);
  };

  return (
    <div className="flex flex-col h-full select-none">
      {/* ─── LOGO (Micro Neon chuẩn phong cách KTV VIP) ─── */}
      <div className="flex items-center justify-between p-5 pb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center border border-purple-500/50 shadow-[0_0_20px_rgba(157,78,221,0.6)]"
            style={{
              background: 'linear-gradient(135deg, rgba(157, 78, 221, 0.4), rgba(113, 56, 255, 0.2))',
            }}
          >
            <Mic size={22} className="text-purple-300 drop-shadow-[0_0_8px_#9d4edd]" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-extrabold text-white text-base tracking-wide drop-shadow-md">
              Karaoke
            </span>
            <span className="font-black text-sm tracking-widest text-purple-400 drop-shadow-[0_0_8px_rgba(157,78,221,0.7)]">
              Hub
            </span>
          </div>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-purple-900/40 transition-colors md:hidden"
        >
          <X size={16} />
        </button>
      </div>

      {/* ─── NAVIGATION MENU ─── */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {navItems.map((item) => {
          const isActive = activeSidebarTab === item.id;
          return (
            <motion.button
              key={item.id}
              onClick={() => handleNav(item.id)}
              whileHover={{ x: 3 }}
              whileTap={{ scale: 0.98 }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-purple-600 text-white shadow-[0_0_22px_rgba(113,56,255,0.7)] font-semibold'
                  : 'text-purple-200/70 hover:text-white hover:bg-purple-950/40'
              }`}
            >
              <span className={isActive ? 'text-white' : 'text-purple-400/80 group-hover:text-purple-300'}>
                {item.icon}
              </span>
              <span className="flex-1 text-left">{item.label}</span>
            </motion.button>
          );
        })}

        {/* ─── THẺ PHÒNG ĐANG THAM GIA (Theo Mockup chuẩn) ─── */}
        <div className="pt-5 pb-2">
          <p className="text-[11px] font-bold text-purple-300/70 uppercase tracking-wider px-2 mb-2">
            Phòng đang tham gia
          </p>
          <div className="bg-[#121128]/85 border border-purple-500/30 rounded-2xl p-3 shadow-lg">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-900/60 border border-purple-500/40 flex items-center justify-center text-purple-300 flex-shrink-0">
                <Users size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-white text-xs font-bold truncate">Phòng Vui Vẻ</p>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                </div>
                <p className="text-[10px] text-purple-300/70 truncate">
                  3 thành viên • <span className="text-emerald-400 font-semibold">Đang hát</span>
                </p>
              </div>
            </div>

            <button
              onClick={() => alert('Đã rời phòng')}
              className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[11px] font-semibold text-purple-300 hover:text-pink-300 hover:bg-pink-950/30 transition-all border border-purple-500/20 cursor-pointer"
            >
              <LogOut size={13} />
              <span>Rời phòng</span>
            </button>
          </div>
        </div>
      </nav>

      {/* ─── THÔNG TIN TÀI KHOẢN / VIP ─── */}
      <div className="p-3 border-t border-purple-900/30">
        <div
          onClick={() => setActiveSidebarTab('profile')}
          className="flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-purple-950/50 transition-all cursor-pointer border border-purple-500/20 bg-purple-950/20 group"
          title={user ? 'Xem hồ sơ tài khoản' : 'Bấm để đăng nhập'}
        >
          {user ? (
            <>
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ring-2 ring-purple-500/50 shadow"
                style={{ background: 'linear-gradient(135deg, #7138FF, #9D4EDD)' }}
              >
                {(user.displayName || user.username || 'U')[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-white text-xs font-bold truncate">
                  {user.displayName || user.username}
                </p>
                <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400">
                  <Crown size={12} className="fill-amber-400" />
                  <span>VIP</span>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="w-9 h-9 rounded-full bg-purple-900/40 border border-purple-500/30 flex items-center justify-center text-purple-300 flex-shrink-0 group-hover:bg-purple-600/40 group-hover:text-white transition-colors">
                <UserIcon size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-gray-200 text-xs font-bold truncate">Khách (Chưa đăng nhập)</p>
                <span className="text-[10px] text-cyan-400 font-bold group-hover:underline block">
                  Đăng nhập / Đăng ký
                </span>
              </div>
            </>
          )}
          <ChevronDown size={14} className="text-purple-400" />
        </div>
      </div>
    </div>
  );
}
