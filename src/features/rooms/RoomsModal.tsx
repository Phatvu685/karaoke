'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Users, DoorOpen, Lock } from 'lucide-react';
import { useUIStore, useAuthStore } from '@/store';
import { Room } from '@/types';

export function RoomsModal() {
  const { activeSidebarTab, setActiveSidebarTab } = useUIStore();
  const { user } = useAuthStore();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [password, setPassword] = useState('');
  const [roomCode, setRoomCode] = useState('');

  const isOpen = activeSidebarTab === 'my-room' || activeSidebarTab === 'joined-rooms';

  useEffect(() => {
    if (!isOpen) return;
    const fetchRooms = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/rooms');
        if (res.ok) {
          const data = await res.json();
          setRooms(data);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: roomName, password, isPublic: true }),
      });
      if (res.ok) {
        setShowCreate(false);
        setRoomName('');
        setPassword('');
        setActiveSidebarTab('room');
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop trong suốt không làm mờ màn hình hát */}
      <div className="absolute inset-0 bg-transparent cursor-pointer" onClick={() => setActiveSidebarTab('room')} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-lg bg-[#0e071e]/95 rounded-2xl sm:rounded-3xl p-4 sm:p-6 z-10 max-h-[85vh] flex flex-col border border-purple-500/40 shadow-[0_0_50px_rgba(113,56,255,0.45)] backdrop-blur-2xl"
      >
        <div className="flex items-center justify-between pb-4 border-b border-purple-900/30">
          <div className="flex items-center gap-2">
            <Users className="text-purple-400" size={20} />
            <h3 className="text-lg font-bold text-white">
              {activeSidebarTab === 'my-room' ? 'Phòng Của Tôi' : 'Phòng Đang Hoạt Động'}
            </h3>
          </div>
          <button onClick={() => setActiveSidebarTab('room')} className="text-gray-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {showCreate ? (
            <form onSubmit={handleCreateRoom} className="space-y-3">
              <h4 className="text-sm font-semibold text-white">Tạo Phòng Karaoke Mới</h4>
              <div>
                <label className="text-xs text-gray-400 block mb-1">Tên phòng</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Phòng VIP 999"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-purple-500/20 text-white text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">Mật khẩu (tùy chọn)</label>
                <input
                  type="password"
                  placeholder="Để trống nếu công khai"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-purple-500/20 text-white text-sm outline-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="flex-1 py-2 rounded-xl glass text-xs text-gray-300 hover:bg-white/10"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl text-xs font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg, #7138FF, #9D4EDD)' }}
                >
                  Tạo phòng
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400">Danh sách các phòng online hiện có:</p>
                <button
                  onClick={() => setShowCreate(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg, #7138FF, #00C8FF)' }}
                >
                  <Plus size={14} />
                  Tạo phòng
                </button>
              </div>

              {loading ? (
                <div className="text-center py-8 text-xs text-purple-300">Đang tải danh sách phòng...</div>
              ) : rooms.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-xs">
                  Chưa có phòng nào được tạo. Hãy là người đầu tiên mở phòng!
                </div>
              ) : (
                <div className="space-y-2">
                  {rooms.map((room) => (
                    <div
                      key={room.id}
                      className="p-3 rounded-xl glass hover:border-purple-500/40 transition-all flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-white">{room.name}</p>
                          {room.password && <Lock size={12} className="text-yellow-400" />}
                        </div>
                        <p className="text-xs text-purple-300 font-mono">Mã: {room.code}</p>
                      </div>
                      <button
                        onClick={() => setActiveSidebarTab('room')}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass text-xs text-purple-300 hover:bg-purple-900/40"
                      >
                        <DoorOpen size={14} />
                        Vào phòng
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
