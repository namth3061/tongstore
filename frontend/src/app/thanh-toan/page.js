'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapPin, Navigation, ChevronRight, Loader2, ArrowLeft,
  CheckCircle2, AlertCircle,
} from 'lucide-react';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';
import { useAuth } from '@/presentation/contexts/AuthContext';
import { apiClient } from '@/lib/api';
import { formatVND } from '@/shared/utils/formatters';

const VAT_RATE = 0.10; // 10% VAT

/** Vietnamese provinces/cities for dropdown (subset — extend as needed) */
const PROVINCES = [
  'Thành phố Hồ Chí Minh',
  'Thành phố Hà Nội',
  'Thành phố Đà Nẵng',
  'Thành phố Cần Thơ',
  'Thành phố Hải Phòng',
  'Thành phố Biên Hòa',
  'Thành phố Nha Trang',
  'Thành phố Huế',
  'Bình Dương',
  'Đồng Nai',
  'Khánh Hòa',
  'Bà Rịa - Vũng Tàu',
  'An Giang',
  'Bắc Ninh',
  'Bến Tre',
  'Bình Định',
  'Bình Phước',
  'Bình Thuận',
  'Cà Mau',
  'Cần Thơ',
  'Hà Giang',
  'Hà Nam',
  'Hà Nội',
  'Hà Tĩnh',
  'Hải Dương',
  'Hải Phòng',
  'Hậu Giang',
  'Hòa Bình',
  'Hưng Yên',
  'Kiên Giang',
  'Kon Tum',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Long An',
  'Nam Định',
  'Nghệ An',
  'Ninh Bình',
  'Ninh Thuận',
  'Phú Thọ',
  'Phú Yên',
  'Quảng Bình',
  'Quảng Nam',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sóc Trăng',
  'Sơn La',
  'Tây Ninh',
  'Thái Bình',
  'Thái Nguyên',
  'Thanh Hóa',
  'Thừa Thiên Huế',
  'Tiền Giang',
  'Trà Vinh',
  'Tuyên Quang',
  'Vĩnh Long',
  'Vĩnh Phúc',
  'Yên Bái',
];

const STEP = { ADDRESS: 0, CONFIRM: 1, DONE: 2 };

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, cartTotal, cartCount } = useStoreContext();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [step, setStep] = useState(STEP.ADDRESS);
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [submitError, setSubmitError] = useState('');

  // ── Auth guard: redirect to login if not authenticated ─────────────────────
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      sessionStorage.setItem('returnUrl', '/thanh-toan');
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  // ── Address form state ────────────────────────────────────────────────────
  const [addressMode, setAddressMode] = useState('new'); // 'saved' | 'new'

  const [addressForm, setAddressForm] = useState({
    fullName: '',
    phone:    '',
    province: '',
    district: '',
    ward:     '',
    street:   '',
    note:     '',
  });

  // Auto-detect loading
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState('');

  // ── Pre-fill from logged-in customer session ──────────────────────────────
  useEffect(() => {
    // Ưu tiên lấy từ useAuth (user đã có sau khi login)
    if (user?.full_name || user?.phone || user?.address) {
      setAddressForm((prev) => ({
        ...prev,
        fullName: user.full_name || prev.fullName,
        phone:    user.phone     || prev.phone,
        street:   user.address   || prev.street,
      }));
      if (user.address) setAddressMode('saved');
    }

    // Sau đó gọi API để lấy thêm thông tin chi tiết (tỉnh/quận/phường)
    apiClient.getCustomerMe()
      .then((customer) => {
        if (!customer) return;
        setAddressForm((prev) => ({
          ...prev,
          fullName: customer.full_name || customer.fullName || prev.fullName,
          phone:    customer.phone     || prev.phone,
          province: customer.province || customer.city || prev.province,
          district: customer.district || customer.county || prev.district,
          ward:     customer.ward     || prev.ward,
          street:   customer.address  || customer.street || prev.street,
        }));
        if (customer.address || customer.province || customer.street) {
          setAddressMode('saved');
        }
      })
      .catch(() => { /* not logged in or token expired — ignore */ });
  }, [user]);

  // ── Auto-detect location on mount ─────────────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) return;
    setDetecting(true);
    setDetectError('');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1&accept-language=vi`
          );
          const data = await res.json();
          const addr = data.address || {};
          setAddressForm((prev) => ({
            ...prev,
            province: addr.state || addr.city || '',
            district: addr.county || addr.district || '',
            ward:     addr.neighbourhood || addr.suburb || addr.ward || '',
            street:   addr.road || addr.pedestrian || addr.footway || '',
          }));
        } catch {
          setDetectError('Không lấy được địa chỉ từ vị trí. Hãy nhập thủ công.');
        } finally {
          setDetecting(false);
        }
      },
      (err) => {
        setDetecting(false);
        if (err.code !== err.PERMISSION_DENIED) {
          setDetectError('Không lấy được vị trí. Vui lòng thử lại.');
        }
      },
      { timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  // ── Redirect if cart empty ────────────────────────────────────────────────
  useEffect(() => {
    if (cartCount === 0 && step !== STEP.DONE) {
      router.replace('/san-pham');
    }
  }, [cartCount, step, router]);

  // ── Auto-detect location (manual button) ─────────────────────────────────
  const handleAutoDetect = useCallback(() => {
    if (!navigator.geolocation) {
      setDetectError('Trình duyệt không hỗ trợ xác định vị trí.');
      return;
    }
    setDetecting(true);
    setDetectError('');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        // Use Nominatim (OpenStreetMap) reverse geocoding for free, no API key needed
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1&accept-language=vi`
          );
          const data = await res.json();
          const addr = data.address || {};

          setAddressForm((prev) => ({
            ...prev,
            province: addr.state || addr.city || '',
            district: addr.county || addr.district || '',
            ward:     addr.neighbourhood || addr.suburb || addr.ward || '',
            street:   addr.road || addr.pedestrian || addr.footway || '',
          }));
        } catch {
          setDetectError('Không lấy được địa chỉ từ vị trí. Hãy nhập thủ công.');
        } finally {
          setDetecting(false);
        }
      },
      (err) => {
        setDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setDetectError('Bạn đã từ chối quyền truy cập vị trí. Vui lòng bật trong cài đặt trình duyệt.');
        } else {
          setDetectError('Không lấy được vị trí. Vui lòng thử lại.');
        }
      },
      { timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  // ── Form change helper ────────────────────────────────────────────────────
  const handleFieldChange = (field, value) => {
    setAddressForm((prev) => ({ ...prev, [field]: value }));
  };

  // ── Build full address string ─────────────────────────────────────────────
  const buildFullAddress = (form) => {
    const parts = [
      form.street,
      form.ward,
      form.district,
      form.province,
    ].filter(Boolean);
    return parts.join(', ');
  };

  // ── Validate address ──────────────────────────────────────────────────────
  const validateAddress = () => {
    if (!addressForm.fullName.trim()) return 'Vui lòng nhập họ tên người nhận.';
    if (!addressForm.phone.trim())    return 'Vui lòng nhập số điện thoại.';
    if (!addressForm.province.trim()) return 'Vui lòng chọn tỉnh / thành phố.';
    if (!addressForm.district.trim()) return 'Vui lòng nhập quận / huyện.';
    if (!addressForm.street.trim())   return 'Vui lòng nhập địa chỉ (số nhà, đường).';
    return null;
  };

  // ── Submit order ─────────────────────────────────────────────────────────
  const handlePlaceOrder = async () => {
    const err = validateAddress();
    if (err) { setSubmitError(err); return; }

    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await apiClient.createOrder({
        items: cart.map((i) => ({
          product_id: i.product.id,
          quantity:   i.quantity,
          unit_id:    i.unitId,
          size:       i.size || undefined,
        })),
        customer_name:    addressForm.fullName.trim(),
        customer_phone:   addressForm.phone.trim(),
        customer_address: buildFullAddress(addressForm),
        note:             addressForm.note.trim() || undefined,
        total:            grandTotal,
        subtotal:         cartTotal,
        vat_amount:       vatAmount,
      });
      setOrderResult(result);
      setStep(STEP.DONE);
    } catch (e) {
      const errorMessage = e.message || 'Đặt hàng thất bại. Vui lòng thử lại.';
      if (errorMessage.includes('401') || errorMessage.toLowerCase().includes('unauthorized') || errorMessage.toLowerCase().includes('missing authorization')) {
        sessionStorage.setItem('returnUrl', '/thanh-toan');
        router.push('/login');
      } else {
        setSubmitError(errorMessage);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Step: DONE
  // ─────────────────────────────────────────────────────────────────────────
  if (step === STEP.DONE) {
    return (
      <div className="min-h-screen bg-[#f5f5fa]">
          <div className="max-w-lg mx-auto px-4 text-center">
            <div className="bg-white rounded-3xl shadow-sm p-10">
              <div className="flex justify-center mb-5">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                  <CheckCircle2 size={44} />
                </div>
              </div>
              <h1 className="text-2xl font-black text-gray-900 mb-3">Đặt hàng thành công!</h1>
              <p className="text-gray-500 mb-2">
                Cảm ơn bạn đã đặt hàng tại <strong>TongStore</strong>.
              </p>
              {orderResult?.order_id && (
                <p className="text-sm text-gray-400 mb-6">
                  Mã đơn hàng: <span className="font-bold text-[#00ab56]">#{String(orderResult.order_id).slice(0, 8).toUpperCase()}</span>
                </p>
              )}
              <p className="text-sm text-gray-500 mb-8">
                Chúng tôi sẽ liên hệ xác nhận đơn qua điện thoại trong thời gian sớm nhất.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => router.push('/orders')}
                  className="flex-1 py-3 px-6 bg-[#00ab56] text-white font-bold rounded-xl hover:bg-[#008a45] transition-colors"
                >
                  Xem đơn hàng
                </button>
                <button
                  onClick={() => router.push('/san-pham')}
                  className="flex-1 py-3 px-6 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  Tiếp tục mua sắm
                </button>
              </div>
            </div>
          </div>
        </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Step: ADDRESS / CONFIRM
  // ─────────────────────────────────────────────────────────────────────────
  const vatAmount = Math.round(cartTotal * VAT_RATE);
  const grandTotal = cartTotal + vatAmount;

  return (
    <div className="min-h-screen bg-[#f5f5fa] pb-16">
      <div className="max-w-3xl mx-auto px-4 pt-8">

          {/* Page header */}
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => step === STEP.CONFIRM ? setStep(STEP.ADDRESS) : router.back()}
              className="p-2 rounded-full bg-white hover:bg-gray-100 text-gray-600 transition-colors"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-black text-gray-900">Thanh toán</h1>
              <p className="text-sm text-gray-500">{cartCount} sản phẩm trong giỏ hàng</p>
            </div>
          </div>

          {/* Step indicator */}
          <div className="flex items-center justify-center gap-0 mb-8">
            {[
              { label: 'Địa chỉ',   key: STEP.ADDRESS },
              { label: 'Xác nhận', key: STEP.CONFIRM },
            ].map((s, idx, arr) => (
              <div key={s.key} className="flex items-center">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  step >= s.key
                    ? 'bg-[#00ab56] text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                    step > s.key ? 'bg-white/30' : 'bg-white/20'
                  }`}>
                    {step > s.key ? '✓' : idx + 1}
                  </span>
                  {s.label}
                </div>
                {idx < arr.length - 1 && (
                  <div className={`w-12 h-px mx-1 ${step > s.key ? 'bg-[#00ab56]' : 'bg-gray-300'}`} />
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

            {/* ── LEFT: Form ──────────────────────────────────────────────── */}
            <div className="lg:col-span-3 space-y-5">

              {/* ── Section: Delivery Address ─────────────────────────────── */}
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 mb-5">
                  <MapPin size={18} className="text-[#00ab56]" />
                  Giao đến: Chọn địa chỉ giao hàng
                </h2>

                {/* User info (auto-filled if logged in) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                      Họ và tên người nhận <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={addressForm.fullName}
                      onChange={(e) => handleFieldChange('fullName', e.target.value)}
                      placeholder="VD: Nguyễn Văn A"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#00ab56] focus:ring-1 focus:ring-[#00ab56]/30 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                      Số điện thoại <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="tel"
                      value={addressForm.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      placeholder="09xx xxx xxx"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#00ab56] focus:ring-1 focus:ring-[#00ab56]/30 transition-all"
                    />
                  </div>
                </div>

                {/* Auto-detect location */}
                <div className="mb-5">
                  <button
                    type="button"
                    onClick={handleAutoDetect}
                    disabled={detecting}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl text-sm font-semibold hover:bg-blue-100 transition-colors disabled:opacity-60"
                  >
                    {detecting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Navigation size={16} />
                    )}
                    {detecting ? 'Đang xác định vị trí...' : 'Tự động xác định vị trí'}
                  </button>
                  {detectError && (
                    <p className="mt-2 text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle size={12} /> {detectError}
                    </p>
                  )}
                </div>

                {/* Province / City */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Tỉnh / Thành phố <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={addressForm.province}
                    onChange={(e) => handleFieldChange('province', e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#00ab56] focus:ring-1 focus:ring-[#00ab56]/30 transition-all appearance-none cursor-pointer"
                  >
                    <option value="">— Chọn tỉnh / thành phố —</option>
                    {PROVINCES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                {/* District */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Quận / Huyện <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={addressForm.district}
                    onChange={(e) => handleFieldChange('district', e.target.value)}
                    placeholder="VD: Quận 1, Huyện Bình Chánh"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#00ab56] focus:ring-1 focus:ring-[#00ab56]/30 transition-all"
                  />
                </div>

                {/* Ward */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Phường / Xã
                  </label>
                  <input
                    type="text"
                    value={addressForm.ward}
                    onChange={(e) => handleFieldChange('ward', e.target.value)}
                    placeholder="VD: Phường Bến Nghé, Xã Hòa Bình"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#00ab56] focus:ring-1 focus:ring-[#00ab56]/30 transition-all"
                  />
                </div>

                {/* Street address */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Địa chỉ (số nhà, đường) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={addressForm.street}
                    onChange={(e) => handleFieldChange('street', e.target.value)}
                    placeholder="VD: 123 Đường Lê Lợi, Phường Bến Nghé"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#00ab56] focus:ring-1 focus:ring-[#00ab56]/30 transition-all"
                  />
                </div>

                {/* Note */}
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                    Ghi chú đơn hàng
                  </label>
                  <textarea
                    value={addressForm.note}
                    onChange={(e) => handleFieldChange('note', e.target.value)}
                    placeholder="VD: Giao giờ hành chính, gọi trước khi giao..."
                    rows={2}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#00ab56] focus:ring-1 focus:ring-[#00ab56]/30 transition-all resize-none"
                  />
                </div>
              </div>

              {/* ── Step: Confirm → summary preview ─────────────────────────── */}
              {step === STEP.CONFIRM && (
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <h2 className="text-base font-bold text-gray-900 mb-4">Xác nhận đơn hàng</h2>
                  <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                    <div className="flex items-start gap-2">
                      <MapPin size={14} className="text-gray-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-gray-900">{addressForm.fullName} · {addressForm.phone}</p>
                        <p className="text-gray-500">{buildFullAddress(addressForm)}</p>
                        {addressForm.note && (
                          <p className="text-gray-400 italic mt-1">"{addressForm.note}"</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Error */}
              {submitError && (
                <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
                  <AlertCircle size={16} />
                  {submitError}
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-3">
                {step === STEP.ADDRESS ? (
                  <button
                    onClick={() => {
                      const err = validateAddress();
                      if (err) { setSubmitError(err); return; }
                      setSubmitError('');
                      setStep(STEP.CONFIRM);
                    }}
                    className="flex-1 py-4 px-6 bg-[#00ab56] text-white font-bold rounded-xl shadow hover:bg-[#008a45] transition-all flex items-center justify-center gap-2"
                  >
                    Tiếp tục
                    <ChevronRight size={18} />
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => setStep(STEP.ADDRESS)}
                      className="py-4 px-6 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-all"
                    >
                      Quay lại
                    </button>
                    <button
                      onClick={handlePlaceOrder}
                      disabled={submitting}
                      className="flex-1 py-4 px-6 bg-[#00ab56] text-white font-bold rounded-xl shadow hover:bg-[#008a45] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                    >
                      {submitting ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 size={18} />
                          Xác nhận đặt hàng
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* ── RIGHT: Order summary ──────────────────────────────────────── */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-28">
                <h2 className="text-base font-bold text-gray-900 mb-4">Đơn hàng ({cartCount})</h2>

                <div className="space-y-3 max-h-[360px] overflow-y-auto mb-4">
                  {cart.map((item) => (
                    <div key={`${item.product.id}-${item.unitId}`} className="flex gap-3">
                      <div className="w-14 h-14 bg-gray-50 rounded-lg overflow-hidden shrink-0">
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 leading-tight line-clamp-2">
                          {item.product.name}
                        </p>
                        {item.size && (
                          <p className="text-xs text-gray-500 mt-0.5">Size: {item.size}</p>
                        )}
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-gray-400">x{item.quantity}</span>
                          <span className="text-sm font-bold text-[#00ab56]">
                            {formatVND((item.product.sell_price ?? item.product.price) * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-100 pt-4 space-y-2">
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Tạm tính</span>
                    <span>{formatVND(cartTotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Phí vận chuyển</span>
                    <span className="text-[#00ab56] font-medium">Miễn phí</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>VAT (10%)</span>
                    <span>{formatVND(vatAmount)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100">
                    <span>Tổng cộng</span>
                    <span className="text-[#00ab56]">{formatVND(grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}
