'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAdminAuth } from '@/presentation/contexts/AdminAuthContext';
import { Eye, EyeOff, Loader2, ArrowRight, ShieldCheck, ShieldAlert, ShieldOff } from 'lucide-react';
import {
  loadRecaptchaScript,
  executeRecaptcha,
  isRecaptchaConfigured,
} from '@/lib/recaptcha';

export default function AdminLoginPage() {
  const router = useRouter();
  const { signIn, isAuthenticated, loading } = useAdminAuth();

  const [form,         setForm]         = useState({ email: '', password: '' });
  const [errors,       setErrors]       = useState({});
  const [submitting,    setSubmitting]    = useState(false);
  const [showPassword, setShowPassword]  = useState(false);
  const [mounted,      setMounted]       = useState(false);
  const [recaptchaStatus, setRecaptchaStatus] = useState(
    /** @type {'loading' | 'ready' | 'error' | 'nocfg'} */ (
      isRecaptchaConfigured() ? 'loading' : 'nocfg'
    ),
  );

  useEffect(() => {
    setMounted(true);
    if (!isRecaptchaConfigured()) return;
    loadRecaptchaScript()
      .then(() => {
        if (typeof window !== 'undefined' && window.grecaptcha?.ready) {
          window.grecaptcha.ready(() => setRecaptchaStatus('ready'));
        } else {
          setRecaptchaStatus('ready');
        }
      })
      .catch(() => setRecaptchaStatus('error'));
  }, []);

  useEffect(() => {
    if (mounted && !loading && isAuthenticated) router.push('/admin');
  }, [mounted, loading, isAuthenticated, router]);

  const validate = () => {
    const e = {};
    if (!form.email.trim()) {
      e.email = 'Vui lòng nhập email.';
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      e.email = 'Email không hợp lệ.';
    }
    if (!form.password) e.password = 'Vui lòng nhập mật khẩu.';
    return e;
  };

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors(prev => ({ ...prev, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      const recaptchaToken = await executeRecaptcha('admin_login');
      await signIn(form.email.trim(), form.password, recaptchaToken);
      router.push('/admin');
    } catch (err) {
      setErrors({ global: err.message || 'Đăng nhập thất bại. Vui lòng thử lại.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex">

      {/* ── Left Panel ── */}
      <div className="hidden lg:flex flex-col justify-center w-1/2 bg-gradient-to-br from-[#00ab56] to-[#008a45] px-16 relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-20 right-10 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-10 w-48 h-48 bg-black/10 rounded-full blur-2xl" />

        <div className="relative z-10">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-10">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-2xl font-black text-[#00ab56]">T</span>
            </div>
            <div>
              <h3 className="text-2xl font-black text-white tracking-tight">TongStore</h3>
              <p className="text-green-100 text-xs font-medium">Admin Dashboard</p>
            </div>
          </div>

          <h1 className="text-5xl font-black text-white leading-none mb-4">
            Chào mừng<br />
            <span className="text-green-200">Quản trị viên</span>
          </h1>
          <p className="text-green-100 text-base leading-relaxed max-w-sm mb-10">
            Đăng nhập để quản lý sản phẩm, đơn hàng và khách hàng một cách dễ dàng.
          </p>

          {/* Feature list */}
          <div className="space-y-4">
            {[
              { label: 'Quản lý toàn diện', desc: 'Sản phẩm, danh mục, đơn hàng' },
              { label: 'Bảo mật cao cấp', desc: 'Xác thực JWT & mã hóa' },
              { label: 'Thống kê chi tiết', desc: 'Theo dõi doanh thu real-time' },
            ].map(({ label, desc }) => (
              <div key={label} className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">{label}</p>
                  <p className="text-green-200 text-xs">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="flex-1 flex items-center justify-center px-6 sm:px-12 bg-white">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden mb-10 flex items-center gap-3">
            <div className="w-10 h-10 bg-[#00ab56] rounded-xl flex items-center justify-center">
              <span className="text-lg font-black text-white">T</span>
            </div>
            <span className="text-2xl font-black text-gray-900">TongStore</span>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Đăng nhập</h2>
            <p className="text-gray-400 text-sm">Nhập thông tin đăng nhập quản trị viên.</p>
          </div>

          {/* Error */}
          {errors.global && (
            <div className="mb-5 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {errors.global}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Email <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@tongstore.com"
                  value={form.email}
                  onChange={handleChange}
                  className={`w-full px-4 py-3.5 rounded-2xl border bg-gray-50 text-sm outline-none transition-all ${
                    errors.email
                      ? 'border-red-400 bg-red-50 focus:border-red-400 focus:bg-white'
                      : 'border-gray-200 focus:border-[#00ab56] focus:bg-white focus:ring-2 focus:ring-[#00ab56]/10'
                  }`}
                />
              </div>
              {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Mật khẩu <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange}
                  className={`w-full px-4 py-3.5 pr-12 rounded-2xl border bg-gray-50 text-sm outline-none transition-all ${
                    errors.password
                      ? 'border-red-400 bg-red-50 focus:border-red-400 focus:bg-white'
                      : 'border-gray-200 focus:border-[#00ab56] focus:bg-white focus:ring-2 focus:ring-[#00ab56]/10'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs text-red-500">{errors.password}</p>}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#00ab56] hover:bg-[#009046] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#00ab56]/20 hover:shadow-xl hover:shadow-[#00ab56]/30 active:scale-[0.98]"
            >
              {submitting ? (
                <><Loader2 size={16} className="animate-spin" /> Đang đăng nhập…</>
              ) : (
                <><span>Đăng nhập Admin</span> <ArrowRight size={16} /></>
              )}
            </button>

            {/* Visible status — v3 has no checkbox; curl/API calls do not run JS so no “captcha UI” there */}
            {recaptchaStatus === 'loading' && (
              <div
                className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-gray-100 bg-gray-50 px-3 py-2.5 text-xs text-gray-600"
                role="status"
                aria-live="polite"
              >
                <Loader2 size={16} className="animate-spin text-[#00ab56] shrink-0" />
                <span>Đang tải reCAPTCHA v3…</span>
              </div>
            )}
            {recaptchaStatus === 'ready' && (
              <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/80 px-3 py-2.5 text-xs text-emerald-800">
                <ShieldCheck size={16} className="shrink-0 text-emerald-600" aria-hidden />
                <span>
                  <span className="font-semibold">reCAPTCHA v3</span>
                  {' — '}
                  đã sẵn sàng; khi bấm đăng nhập hệ thống lấy token tự động (không có ô tích).
                </span>
              </div>
            )}
            {recaptchaStatus === 'error' && (
              <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs text-red-800">
                <ShieldAlert size={16} className="shrink-0" aria-hidden />
                <span>Không tải được reCAPTCHA (mạng, tường lửa hoặc trình chặn quảng cáo).</span>
              </div>
            )}
            {recaptchaStatus === 'nocfg' && (
              <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
                <ShieldOff size={16} className="shrink-0 text-amber-700" aria-hidden />
                <span>
                  reCAPTCHA chưa bật trên bản build này — thiếu{' '}
                  <code className="rounded bg-amber-100/80 px-1 text-[10px]">NEXT_PUBLIC_RECAPTCHA_SITE_KEY</code>{' '}
                  lúc build; thêm khóa và build lại. Trong Google Admin hãy khai báo domain{' '}
                  <code className="rounded bg-amber-100/80 px-1 text-[10px]">tongsport.com</code>.
                </span>
              </div>
            )}

            {isRecaptchaConfigured() && (
              <p className="text-[11px] sm:text-xs text-gray-400 text-center mt-4 leading-relaxed px-1">
                reCAPTCHA v3 xác minh <span className="font-medium text-gray-500">tự động</span> khi bạn đăng nhập
                (không có ô tích). Trang này được bảo vệ bởi reCAPTCHA; áp dụng{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00ab56] hover:underline"
                >
                  Chính sách quyền riêng tư
                </a>{' '}
                và{' '}
                <a
                  href="https://policies.google.com/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00ab56] hover:underline"
                >
                  Điều khoản dịch vụ
                </a>{' '}
                của Google. Biểu tượng reCAPTCHA có thể hiển thị góc phải màn hình.
              </p>
            )}
          </form>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
            <Link href="/" className="text-sm text-gray-400 hover:text-[#00ab56] transition-colors inline-flex items-center gap-1">
              ← Quay về cửa hàng
            </Link>
          </div>
        </div>
      </div>

    </div>
  );
}
