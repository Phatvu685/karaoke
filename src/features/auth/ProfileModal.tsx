'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, LogIn, UserPlus, LogOut, User as UserIcon, Lock, Mail,
  Eye, EyeOff, Sparkles, Crown, ShieldCheck, ArrowRight,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useAuthStore } from '@/store';
import { useUIStore } from '@/store';

export function ProfileModal() {
  const { user, setUser } = useAuthStore();
  const { activeSidebarTab, setActiveSidebarTab } = useUIStore();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (activeSidebarTab !== 'profile') return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();

    try {
      if (isLogin) {
        const { data, error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) throw err;
        if (data.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();
          setUser(profile ?? {
            id: data.user.id,
            username: data.user.email ?? '',
            displayName: data.user.email?.split('@')[0] ?? '',
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName || email.split('@')[0],
              username: email.split('@')[0],
            },
          },
        });
        if (err) throw err;
        if (data.user) {
          setUser({
            id: data.user.id,
            username: email.split('@')[0],
            displayName: displayName || email.split('@')[0],
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
      }
      setActiveSidebarTab('room');
    } catch (err: unknown) {
      setError((err as Error).message || 'Lỗi xác thực thông tin tài khoản');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setActiveSidebarTab('room');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop trong suốt không làm mờ màn hình hát */}
      <div
        className="absolute inset-0 bg-transparent cursor-pointer"
        onClick={() => setActiveSidebarTab('room')}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 15 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-[#0d091a]/98 rounded-2xl sm:rounded-3xl p-5 sm:p-7 z-10 border border-purple-500/40 shadow-[0_25px_70px_rgba(0,0,0,0.95),0_0_50px_rgba(113,56,255,0.35)] backdrop-blur-2xl overflow-y-auto max-h-[90vh]"
      >
        {/* Vầng hào quang trang trí sang trọng */}
        <div className="absolute -top-24 -left-24 w-52 h-52 bg-purple-600/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-52 h-52 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Nút đóng [X] */}
        <button
          onClick={() => setActiveSidebarTab('room')}
          className="absolute top-5 right-5 p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer z-20"
          title="Đóng (ESC)"
        >
          <X size={18} />
        </button>

        {user ? (
          /* ─── GIAO DIỆN HỒ SƠ THÀNH VIÊN VIP (ĐÃ ĐĂNG NHẬP) ─── */
          <div className="text-center space-y-5 relative z-10">
            <div className="relative inline-block mx-auto">
              <div
                className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center text-white text-3xl font-black shadow-[0_0_30px_rgba(113,56,255,0.6)] p-1 border-2 border-purple-400/50"
                style={{ background: 'linear-gradient(135deg, #7138FF, #00C8FF)' }}
              >
                {(user.displayName || user.username)?.[0]?.toUpperCase() ?? 'U'}
              </div>
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-500 border-2 border-[#0d091a] flex items-center justify-center text-black shadow-md">
                <Crown size={14} className="fill-black" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-center gap-2">
                <h3 className="text-xl font-black text-white">{user.displayName || user.username}</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase tracking-wider">
                  VIP MEMBER
                </span>
              </div>
              <p className="text-xs text-purple-300/80 font-mono mt-1">{user.username}</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-black/40 border border-purple-500/20 grid grid-cols-2 gap-3 text-center">
              <div className="p-2 rounded-xl bg-purple-950/40">
                <span className="text-[10px] text-purple-300 uppercase font-bold tracking-wider block">Trạng thái</span>
                <span className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Đang hoạt động
                </span>
              </div>
              <div className="p-2 rounded-xl bg-purple-950/40">
                <span className="text-[10px] text-purple-300 uppercase font-bold tracking-wider block">Đặc quyền</span>
                <span className="text-xs font-bold text-cyan-300 flex items-center justify-center gap-1 mt-0.5">
                  <ShieldCheck size={13} />
                  Phòng Hát VIP
                </span>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-red-600/20 border border-red-500/30 text-red-300 hover:text-white hover:bg-red-600/40 font-bold text-sm transition-all shadow-md cursor-pointer"
            >
              <LogOut size={16} />
              <span>Đăng Xuất Tài Khoản</span>
            </button>
          </div>
        ) : (
          /* ─── FORM ĐĂNG NHẬP / ĐĂNG KÝ VIP SANG TRỌNG ─── */
          <div className="relative z-10">
            {/* Header Form */}
            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-500 to-amber-400 p-[1.5px] shadow-[0_0_20px_rgba(168,85,247,0.4)] flex-shrink-0">
                <div className="w-full h-full rounded-[14px] bg-[#120d24] flex items-center justify-center text-amber-300">
                  <Crown size={22} className="fill-amber-400/20" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                  <span>{isLogin ? 'Đăng Nhập VIP' : 'Tạo Tài Khoản Mới'}</span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-purple-500/30 to-pink-500/30 border border-purple-400/40 text-purple-200 uppercase tracking-widest">
                    KARAOKE HUB
                  </span>
                </h3>
                <p className="text-xs text-purple-300/70 mt-0.5">
                  Đăng nhập để lưu bài hát yêu thích & phòng VIP riêng
                </p>
              </div>
            </div>

            {/* Thông báo lỗi nếu có */}
            {error && (
              <div className="mb-4 p-3 rounded-2xl bg-red-950/60 border border-red-500/40 text-xs text-red-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-3.5">
              {/* Tên hiển thị (chỉ khi đăng ký) */}
              {!isLogin && (
                <div>
                  <label className="text-[11px] font-bold text-purple-300/90 uppercase tracking-wider block mb-1.5">
                    Tên hiển thị phòng hát
                  </label>
                  <div className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-[#120e26] border border-purple-500/30 focus-within:border-cyan-400 focus-within:shadow-[0_0_20px_rgba(0,200,255,0.35)] transition-all group">
                    <div className="w-8 h-8 rounded-xl bg-purple-900/40 border border-purple-500/30 flex items-center justify-center text-purple-300 group-focus-within:text-cyan-400 group-focus-within:border-cyan-400/50 transition-colors flex-shrink-0">
                      <UserIcon size={15} />
                    </div>
                    <input
                      type="text"
                      placeholder="Ca sĩ phòng VIP"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="bg-transparent flex-1 text-sm text-white placeholder-purple-300/40 outline-none font-medium"
                    />
                  </div>
                </div>
              )}

              {/* Email Input */}
              <div>
                <label className="text-[11px] font-bold text-purple-300/90 uppercase tracking-wider block mb-1.5">
                  Địa chỉ Email
                </label>
                <div className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-[#120e26] border border-purple-500/30 focus-within:border-cyan-400 focus-within:shadow-[0_0_20px_rgba(0,200,255,0.35)] transition-all group">
                  <div className="w-8 h-8 rounded-xl bg-purple-900/40 border border-purple-500/30 flex items-center justify-center text-purple-300 group-focus-within:text-cyan-400 group-focus-within:border-cyan-400/50 transition-colors flex-shrink-0">
                    <Mail size={15} />
                  </div>
                  <input
                    type="email"
                    required
                    placeholder="vip@karaokehub.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-transparent flex-1 text-sm text-white placeholder-purple-300/40 outline-none font-medium"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <label className="text-[11px] font-bold text-purple-300/90 uppercase tracking-wider block mb-1.5">
                  Mật khẩu bảo mật
                </label>
                <div className="flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-[#120e26] border border-purple-500/30 focus-within:border-cyan-400 focus-within:shadow-[0_0_20px_rgba(0,200,255,0.35)] transition-all group">
                  <div className="w-8 h-8 rounded-xl bg-purple-900/40 border border-purple-500/30 flex items-center justify-center text-purple-300 group-focus-within:text-cyan-400 group-focus-within:border-cyan-400/50 transition-colors flex-shrink-0">
                    <Lock size={15} />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-transparent flex-1 text-sm text-white placeholder-purple-300/40 outline-none font-medium"
                  />
                  {/* Nút Ẩn/Hiện mật khẩu */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-purple-400 hover:text-white transition-colors p-1"
                    title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Nút Đăng nhập / Đăng ký Gradient VIP */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-5 py-3.5 rounded-2xl font-black text-sm tracking-wide text-white flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(113,56,255,0.5)] hover:shadow-[0_0_35px_rgba(0,200,255,0.6)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                style={{
                  background: 'linear-gradient(135deg, #7138FF 0%, #00C8FF 100%)',
                }}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Đang xử lý...
                  </span>
                ) : isLogin ? (
                  <>
                    <LogIn size={17} />
                    <span>Đăng Nhập Ngay</span>
                    <ArrowRight size={15} className="ml-1 opacity-70" />
                  </>
                ) : (
                  <>
                    <UserPlus size={17} />
                    <span>Tạo Tài Khoản VIP</span>
                    <Sparkles size={15} className="ml-1 text-amber-300" />
                  </>
                )}
              </button>
            </form>

            {/* Chuyển đổi Đăng nhập / Đăng ký */}
            <div className="mt-5 pt-4 border-t border-purple-500/20 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError(null);
                }}
                className="text-xs text-purple-300/80 hover:text-white transition-colors cursor-pointer"
              >
                {isLogin ? (
                  <>
                    Chưa có tài khoản?{' '}
                    <span className="text-cyan-400 font-bold hover:text-cyan-300 underline underline-offset-4 decoration-cyan-400/50">
                      Đăng ký ngay ✨
                    </span>
                  </>
                ) : (
                  <>
                    Đã có tài khoản VIP?{' '}
                    <span className="text-cyan-400 font-bold hover:text-cyan-300 underline underline-offset-4 decoration-cyan-400/50">
                      Đăng nhập tại đây
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
