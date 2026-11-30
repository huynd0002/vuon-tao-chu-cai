import React, { useState } from 'react';
import { Lock, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { getSyncAdapter } from '../../services/sync';

interface TeacherAuthProps {
  onSuccess: (session: { teacherId: string; teacherName: string }) => void;
  onBack: () => void;
}

export const TeacherAuth: React.FC<TeacherAuthProps> = ({ onSuccess, onBack }) => {
  const adapter = getSyncAdapter();
  const [pin, setPin] = useState('1234');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [useEmailMode, setUseEmailMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await adapter.authenticateTeacher(
        useEmailMode ? { email, password } : { pin }
      );
      if (res.ok && res.teacherId) {
        onSuccess({
          teacherId: res.teacherId,
          teacherName: res.teacherName || 'Cô Giáo',
        });
      } else {
        setError(res.error || 'Xác thực không thành công.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-4 border-amber-300 p-6 md:p-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại chọn vai trò</span>
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 border-2 border-amber-400 flex items-center justify-center text-amber-700">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Xác Thực Giáo Viên</h1>
            <p className="text-xs font-semibold text-slate-500">
              Phiên đăng nhập được ghi nhớ trên laptop cho các tiết sau
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!useEmailMode ? (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Mã PIN Giáo Viên (Mặc định: <code className="bg-amber-100 px-1.5 py-0.5 rounded text-amber-900">1234</code>)
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Nhập mã PIN..."
                className="w-full h-14 px-4 text-center text-2xl font-black tracking-widest rounded-2xl border-2 border-slate-300 focus:border-emerald-500 focus:outline-none bg-slate-50"
                required
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Email Giáo Viên (Supabase Auth)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="cogiao@truongmamnon.edu.vn"
                  className="w-full h-12 px-4 rounded-xl border-2 border-slate-300 focus:border-emerald-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border-2 border-slate-300 focus:border-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-sm font-bold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[56px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-black text-lg shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <CheckCircle2 className="w-6 h-6" />
            <span>{loading ? 'Đang kiểm tra...' : 'Vào Tạo Lớp Chơi'}</span>
          </button>
        </form>

        {adapter.mode === 'supabase' && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setUseEmailMode(!useEmailMode)}
              className="text-xs font-bold text-sky-700 hover:underline"
            >
              {useEmailMode
                ? 'Chuyển sang dùng Mã PIN nhanh'
                : 'Đăng nhập bằng Email Supabase Auth'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
