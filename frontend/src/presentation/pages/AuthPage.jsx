'use client';

/**
 * AuthPage — unified login / register / forgot-password component.
 *
 * Usage:
 *   import AuthPage from '@/presentation/pages/AuthPage';
 *   // In your page:
 *   <AuthPage initialMode="login" />   // login | register | forgot
 *
 * API wiring:
 *   Login    → POST /api/customers/login    { phone, password }
 *   Register → POST /api/customers/register { full_name, phone, password }
 *   Forgot   → POST /api/customers/forgot-password { email }
 */
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Mail, Lock, User, ArrowRight, Github, Chrome,
  Eye, EyeOff, ShoppingBag, ArrowLeft, CheckCircle2,
  Phone, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/presentation/contexts/AuthContext';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';
import { getGoogleOAuthUrl } from '@/presentation/contexts/AuthContext';

const PRIMARY = '#00ab56';   // TongStore brand green — matches StoreShellProvider

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiCustomer(path, body, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(path, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || `Lỗi ${res.status}`);
  return data;
}

const API = {
  login:    (phone, password) => apiCustomer('/api/customers/login',            { phone, password }),
  register: (data)           => apiCustomer('/api/customers/register',          data),
  forgot:   (email)           => apiCustomer('/api/customers/forgot-password',   { email }),
};

// ─── Validation ────────────────────────────────────────────────────────────────

function validateLogin(form) {
  const e = {};
  if (!form.phone.trim())  e.phone    = 'Vui lòng nhập số điện thoại.';
  if (!form.password)       e.password = 'Vui lòng nhập mật khẩu.';
  return e;
}

function validateRegister(form) {
  const e = {};
  if (!form.name.trim())        e.name    = 'Vui lòng nhập họ và tên.';
  else if (form.name.trim().length < 2) e.name = 'Tên phải có ít nhất 2 ký tự.';
  if (!form.phone.trim())       e.phone   = 'Vui lòng nhập số điện thoại.';
  else if (form.phone.trim().length < 9) e.phone = 'Số điện thoại không hợp lệ.';
  if (!form.password)           e.password = 'Vui lòng nhập mật khẩu.';
  else if (form.password.length < 6) e.password = 'Mật khẩu phải có ít nhất 6 ký tự.';
  if (form.password !== form.confirmPassword)
    e.confirmPassword = 'Mật khẩu xác nhận không khớp.';
  return e;
}

function validateForgot(form) {
  const e = {};
  if (!form.email.trim())          e.email = 'Vui lòng nhập địa chỉ email.';
  else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email không hợp lệ.';
  return e;
}

// ─── Sidebar content per mode ─────────────────────────────────────────────────

const SIDEBAR = {
  forgot: {
    title: 'Khôi phục mật khẩu.',
    desc:  'Chúng tôi sẽ gửi liên kết đặt lại mật khẩu an toàn đến địa chỉ Email của bạn.',
  },
  register: {
    title: 'Gia nhập Cộng đồng.',
    desc:  'Tạo tài khoản bằng số điện thoại để nhận thông báo về các bộ sưu tập giới hạn sớm nhất.',
  },
  login: {
    title: 'Step into Style.',
    desc:  'Đăng nhập nhanh chóng bằng số điện thoại để tiếp tục trải nghiệm mua sắm cao cấp tại TongStore.',
  },
};

const TESTIMONIAL = {
  quote:  '"Phương thức đăng nhập bằng điện thoại rất tiện lợi và bảo mật cao."',
  author: '— Trọng T., Khách hàng thân thiết',
};

// ─── Component ─────────────────────────────────────────────────────────────────

/**
 * @param {{ initialMode?: 'login'|'register'|'forgot' }} props
 */
export default function AuthPage({ initialMode = 'login' }) {
  const router = useRouter();
  const { signIn, signUp, user, loading: authLoading } = useAuth();
  const { siteSettings } = useStoreContext();
  const { logoUrl, storeName } = siteSettings;

  const [mode,        setMode]        = useState(initialMode);
  const [showPwd,     setShowPwd]     = useState(false);
  const [isLoading,   setIsLoading]   = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [mounted,     setMounted]     = useState(false);

  const [form,   setForm]   = useState({ name: '', phone: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => { setMounted(true); }, []);

  // Redirect if already authenticated
  useEffect(() => {
    if (mounted && !authLoading && user) router.push('/');
  }, [mounted, authLoading, user, router]);

  // ── Form handling ──────────────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: undefined, global: undefined }));
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setIsSubmitted(false);
    setErrors({});
    setForm({ name: '', phone: '', email: '', password: '', confirmPassword: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validators = { login: validateLogin, register: validateRegister, forgot: validateForgot };
    const errs = validators[mode](form);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setIsLoading(true);
    setErrors({});

    try {
      if (mode === 'login') {
        // Wire to AuthContext which uses /api/customers/login via lib/api.js
        await signIn(form.phone.trim(), form.password);
        const returnUrl = sessionStorage.getItem('returnUrl') || '/';
        sessionStorage.removeItem('returnUrl');
        router.push(returnUrl);

      } else if (mode === 'register') {
        await signUp(form.name.trim(), form.phone.trim(), form.password);
        // Auto-redirect to login after registration so user can log in
        setTimeout(() => switchMode('login'), 1800);

      } else if (mode === 'forgot') {
        await API.forgot(form.email.trim());
        setIsSubmitted(true);
      }
    } catch (err) {
      setErrors({ global: err.message || 'Đã xảy ra lỗi. Vui lòng thử lại.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    // Store intended destination so we can redirect back after OAuth
    sessionStorage.setItem('returnUrl', sessionStorage.getItem('returnUrl') || '/');
    window.location.href = getGoogleOAuthUrl();
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  if (!mounted || authLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const sidebar = SIDEBAR[mode] || SIDEBAR.login;

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4 font-sans text-gray-900">
      <div className="max-w-6xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[650px]">

        {/* ── Left Sidebar ── */}
        <div
          className="hidden md:flex md:w-5/12 p-12 text-white flex-col justify-between relative overflow-hidden transition-all duration-500"
          style={{ backgroundColor: PRIMARY }}
        >
          <div className="relative z-10">
            {/* Brand */}
            <div
              className="flex items-center space-x-3 mb-10 cursor-pointer select-none"
              onClick={() => router.push('/')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && router.push('/')}
            >
              <div className="w-12 h-12 bg-white rounded-2xl overflow-hidden flex items-center justify-center shadow-lg border-2 border-white">
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextSibling.style.display = 'flex';
                  }}
                />
                <ShoppingBag
                  size={24}
                  style={{ color: PRIMARY, display: 'none' }}
                  className="items-center justify-center"
                />
              </div>
              <span className="text-2xl font-black tracking-tighter uppercase italic">
                {storeName}
              </span>
            </div>

            <h2 className="text-4xl font-extrabold mb-6 leading-tight transition-all">
              {sidebar.title}
            </h2>
            <p className="text-emerald-50 text-lg opacity-90 leading-relaxed">
              {sidebar.desc}
            </p>
          </div>

          <div className="relative z-10 space-y-6">
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
              <p className="text-sm font-medium italic">{TESTIMONIAL.quote}</p>
              <p className="text-xs mt-2 opacity-70">{TESTIMONIAL.author}</p>
            </div>
            <div className="flex items-center justify-between text-xs font-bold tracking-widest uppercase opacity-80">
              <span>Phone Auth</span>
              <span>•</span>
              <span>Email Recovery</span>
              <span>•</span>
              <span>Secure Shop</span>
            </div>
          </div>

          {/* Decorative blurs */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48 blur-3xl" />
          <div className="absolute bottom-1/4 -left-10 w-40 h-40 bg-black/10 rounded-full blur-2xl" />
        </div>

        {/* ── Right Form Panel ── */}
        <div className="w-full md:w-7/12 p-8 md:p-16 flex flex-col justify-center relative">

          {/* ── Forgot: Success screen ── */}
          {isSubmitted && mode === 'forgot' ? (
            <div className="text-center space-y-6 animate-in fade-in zoom-in duration-300">
              <div className="flex justify-center">
                <div
                  className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600"
                >
                  <CheckCircle2 size={40} />
                </div>
              </div>
              <h1 className="text-3xl font-black text-gray-900">Kiểm tra Email</h1>
              <p className="text-gray-500 max-w-sm mx-auto">
                Chúng tôi đã gửi hướng dẫn khôi phục mật khẩu đến địa chỉ{' '}
                <strong>{form.email}</strong>. Vui lòng kiểm tra hộp thư.
              </p>
              <button
                onClick={() => switchMode('login')}
                className="inline-flex items-center space-x-2 font-bold transition-all hover:opacity-70"
                style={{ color: PRIMARY }}
              >
                <ArrowLeft size={18} />
                <span>Quay lại Đăng nhập</span>
              </button>
            </div>
          ) : (
            <>
              {/* Mobile logo */}
              <div className="flex md:hidden items-center justify-center space-x-2 mb-8">
                <div className="w-10 h-10 bg-white rounded-xl overflow-hidden shadow-md">
                  <img
                    src={logoUrl}
                    alt={storeName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                <span
                  className="text-xl font-black tracking-tighter uppercase italic"
                  style={{ color: PRIMARY }}
                >
                  {storeName}
                </span>
              </div>

              {/* Heading */}
              <div className="mb-10 text-center md:text-left">
                {mode === 'forgot' && (
                  <button
                    onClick={() => switchMode('login')}
                    className="mb-4 flex items-center space-x-2 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <ArrowLeft size={16} />
                    <span>Quay lại</span>
                  </button>
                )}
                <h1 className="text-4xl font-black text-gray-900 mb-3 tracking-tight">
                  {mode === 'login' ? 'Đăng nhập' : mode === 'register' ? 'Đăng ký' : 'Khôi phục'}
                </h1>
                <p className="text-gray-500 font-medium">
                  {mode === 'login'
                    ? 'Sử dụng số điện thoại để đăng nhập'
                    : mode === 'register'
                    ? 'Tạo tài khoản mới bằng số điện thoại'
                    : 'Nhập email để nhận liên kết lấy lại mật khẩu'}
                </p>
              </div>

              {/* Global error */}
              {errors.global && (
                <div className="mb-5 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {errors.global}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>

                {/* Name (register only) */}
                {mode === 'register' && (
                  <Field
                    label="Họ và Tên"
                    icon={<User size={18} />}
                    name="name"
                    type="text"
                    placeholder="Nhập tên của bạn"
                    value={form.name}
                    onChange={handleChange}
                    error={errors.name}
                    primary={PRIMARY}
                  />
                )}

                {/* Phone (login/register) or Email (forgot) */}
                {mode === 'forgot' ? (
                  <Field
                    label="Địa chỉ Email"
                    icon={<Mail size={18} />}
                    name="email"
                    type="email"
                    placeholder="example@email.com"
                    value={form.email}
                    onChange={handleChange}
                    error={errors.email}
                    primary={PRIMARY}
                  />
                ) : (
                  <Field
                    label="Số điện thoại"
                    icon={<Phone size={18} />}
                    name="phone"
                    type="tel"
                    placeholder="09xx xxx xxx"
                    value={form.phone}
                    onChange={handleChange}
                    error={errors.phone}
                    primary={PRIMARY}
                  />
                )}

                {/* Password + Confirm (login/register only) */}
                {mode !== 'forgot' && (
                  <>
                    <Field
                      label="Mật khẩu"
                      name="password"
                      icon={<Lock size={18} />}
                      suffix={
                        <button
                          type="button"
                          onClick={() => setShowPwd(v => !v)}
                          className="text-gray-400 hover:text-gray-600 transition-colors"
                          tabIndex={-1}
                        >
                          {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      }
                      type={showPwd ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={form.password}
                      onChange={handleChange}
                      error={errors.password}
                      primary={PRIMARY}
                      extra={
                        mode === 'login' ? (
                          <button
                            type="button"
                            onClick={() => switchMode('forgot')}
                            className="text-xs font-bold hover:opacity-70 transition-opacity"
                            style={{ color: PRIMARY }}
                          >
                            Quên?
                          </button>
                        ) : null
                      }
                    />

                    {mode === 'register' && (
                      <Field
                        label="Xác nhận mật khẩu"
                        name="confirmPassword"
                        icon={<ShieldCheck size={18} />}
                        type={showPwd ? 'text' : 'password'}
                        placeholder="Nhập lại mật khẩu"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        error={errors.confirmPassword}
                        primary={PRIMARY}
                      />
                    )}
                  </>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-4 px-4 text-white font-bold rounded-2xl shadow-xl hover:shadow-2xl hover:-translate-y-0.5 transform transition-all active:scale-[0.98] flex items-center justify-center space-x-3 disabled:opacity-70 mt-4"
                  style={{ backgroundColor: PRIMARY, fontFamily: 'inherit' }}
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span className="text-lg">
                        {mode === 'login'
                          ? 'Đăng nhập'
                          : mode === 'register'
                          ? 'Đăng ký thành viên'
                          : 'Gửi liên kết khôi phục'}
                      </span>
                      <ArrowRight size={20} />
                    </>
                  )}
                </button>
              </form>

              {/* Google error (from OAuth redirect) */}
              {typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('google_error') && (
                <div className="mb-5 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>
                    Đăng nhập Google thất bại. Vui lòng thử lại hoặc đăng nhập bằng số điện thoại.
                  </span>
                </div>
              )}

              {/* Social login divider (login/register only) */}
              {mode !== 'forgot' && (
                <div className="mt-8">
                  <div className="relative flex items-center justify-center">
                    <div className="absolute w-full border-t border-gray-100" />
                    <span className="relative px-4 bg-white text-gray-400 text-xs font-bold uppercase tracking-widest">
                      Hoặc đăng nhập với
                    </span>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-4">
                    {/* Google — functional */}
                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      className="flex items-center justify-center py-3 px-4 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:border-gray-200 transition-all shadow-sm space-x-2"
                      style={{ fontFamily: 'inherit' }}
                      title="Đăng nhập bằng Google"
                    >
                      <Chrome size={20} className="text-red-500" />
                      <span className="text-sm font-bold text-gray-700">Google</span>
                    </button>

                    {/* GitHub — placeholder */}
                    <button
                      type="button"
                      className="flex items-center justify-center py-3 px-4 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:border-gray-200 transition-all shadow-sm space-x-2"
                      style={{ fontFamily: 'inherit' }}
                      disabled
                      title="GitHub — sắp ra mắt"
                    >
                      <Github size={20} className="text-gray-900" />
                      <span className="text-sm font-bold text-gray-700">GitHub</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Toggle login / register */}
              <p className="mt-10 text-center text-sm font-medium text-gray-500">
                {mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
                <button
                  onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                  className="font-black border-b-2 transition-all"
                  style={{ color: PRIMARY, borderColor: PRIMARY, fontFamily: 'inherit' }}
                >
                  {mode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập ngay'}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/**
 * Reusable input field with icon, label, error state.
 */
function Field({
  label, name, type = 'text', placeholder, value, onChange, error,
  icon, suffix, extra, primary,
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <div className={`flex justify-between items-center ml-1 ${extra ? '' : ''}`}>
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
            {label}
          </label>
          {extra}
        </div>
      )}
      <div className="relative group">
        {icon && (
          <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 group-focus-within:text-emerald-500 transition-colors">
            {icon}
          </span>
        )}
        <input
          id={name}
          name={name}
          type={type}
          required
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          className={`w-full pl-12 pr-4 py-3.5 bg-gray-50 border rounded-2xl transition-all outline-none ${
            error
              ? 'border-red-400 bg-red-50 focus:border-red-400 focus:ring-2 focus:ring-red-200'
              : 'border-gray-100 focus:bg-white focus:ring-2 focus:ring-opacity-50'
          }`}
          style={{ '--tw-ring-color': primary, fontFamily: 'inherit' }}
          autoComplete={
            name === 'phone'    ? 'tel' :
            name === 'email'   ? 'email' :
            name === 'password' || name === 'confirmPassword' ? 'current-password' :
            'text'
          }
        />
        {suffix && (
          <span className="absolute inset-y-0 right-0 pr-4 flex items-center">
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p className="text-[10px] text-red-500 font-bold ml-1 text-right italic">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Social login button — visual only (no real OAuth wired yet).
 */
function SocialButton({ provider, icon }) {
  return (
    <button
      type="button"
      className="flex items-center justify-center py-3 px-4 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:border-gray-200 transition-all shadow-sm space-x-2"
      style={{ fontFamily: 'inherit' }}
      disabled
      title={`${provider} — sắp ra mắt`}
    >
      {icon}
      <span className="text-sm font-bold text-gray-700">{provider}</span>
    </button>
  );
}
