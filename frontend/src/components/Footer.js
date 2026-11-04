'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { Phone } from 'lucide-react';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';
import { settingsPayloadToMap } from '@/lib/storeSettingsMap';

const ZALO_BLUE = '#0068ff';
const PHONE_RED = '#ef4444';
const MESSENGER_BLUE = '#0084ff';
const FALLBACK_FACEBOOK_URL = 'https://m.me/tongstore';

/** Khi chưa có `zalo_url` đầy đủ nhưng có SĐT — dựng link zalo.me. */
function zaloMeUrlFromPhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length < 9) return '';
  if (d.startsWith('0') && d.length >= 10) d = `84${d.slice(1)}`;
  else if (!d.startsWith('84') && d.length === 9) d = `84${d}`;
  return `https://zalo.me/${d}`;
}

function normalizeZaloSetting(z) {
  const s = (z || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/zalo\.me\//i.test(s)) return `https://${s.replace(/^\/+/, '')}`;
  // Admin có thể nhập chỉ số điện thoại / OA ID — dựng link giống app Zalo.
  return zaloMeUrlFromPhone(s) || '';
}

/** Giá trị admin nhập được đưa thẳng vào href, nên chỉ nhận http(s), domain Facebook hoặc username — chặn `javascript:`. */
function normalizeFacebookSetting(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^(www\.|m\.|web\.)?(facebook\.com|fb\.com|fb\.me|m\.me|messenger\.com)(\/|$)/i.test(s)) {
    return `https://${s}`;
  }
  if (/^[\w.-]+$/.test(s)) return `https://m.me/${s}`;
  return '';
}

function FacebookFloatingButton({ url }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex items-center justify-center w-14 h-14 text-white rounded-full shadow-lg hover:scale-110 transition-transform duration-300"
      style={{ backgroundColor: MESSENGER_BLUE }}
      title="Chat qua Facebook Messenger"
      aria-label="Chat qua Facebook Messenger"
    >
      <div className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-20 group-hover:hidden" />
      <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current" aria-hidden="true">
        <path d="M12 0C5.373 0 0 4.974 0 11.111c0 3.498 1.744 6.614 4.469 8.654V24l4.088-2.242c1.092.301 2.246.464 3.443.464 6.627 0 12-4.975 12-11.111S18.627 0 12 0zm1.191 14.963l-3.055-3.26-5.963 3.26L10.732 8l3.131 3.259L19.752 8l-6.561 6.963z" />
      </svg>
      <span className="absolute right-16 bg-white text-gray-800 text-xs font-bold py-2 px-3 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
        Chat Facebook ngay!
      </span>
    </a>
  );
}

function ZaloFloatingButton({ url }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex items-center justify-center w-14 h-14 text-white rounded-full shadow-lg hover:scale-110 transition-transform duration-300 overflow-hidden"
      style={{ backgroundColor: ZALO_BLUE }}
      title="Chat qua Zalo"
    >
      <div className="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-20 group-hover:hidden" />
      <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
        <path d="M19.011 11.233c-.02-.128-.158-.224-.316-.224h-1.127c-.158 0-.295.096-.316.224l-.841 5.318c-.021.129.117.225.275.225h1.127c.158 0 .295-.096.316-.225l.882-5.318zm-4.735 4.542h-1.666v-4.542c0-.16-.139-.292-.309-.292h-1.048c-.171 0-.31.132-.31.292v6.125c0 .161.139.293.31.293h3.023c.17 0 .309-.132.309-.293v-1.291c0-.161-.139-.292-.309-.292zm-7.662-4.542h-1.047c-.171 0-.31.132-.31.292v1.291c0 .161.139.293.31.293h1.356l-1.637 2.666c-.053.086-.053.2 0 .285.053.086.14.137.234.137h1.722c.171 0 .31-.132.31-.292v-1.292c0-.16-.139-.292-.31-.292h-1.356l1.637-2.666c.053-.086.053-.2 0-.285a.286.286 0 0 0-.234-.137zm11.777-2.583C15.064 4.148 10.61 3.5 8 3.5c-4.418 0-8 3.134-8 7 0 2.213 2.053 4.17 5.166 5.421l-.733 2.502c-.083.284.195.531.458.406l3.197-1.516C8.834 17.433 9.4 17.5 10 17.5c4.418 0 8-3.134 8-7 0-.712-.123-1.396-.349-2.042z" />
      </svg>
      <span className="absolute right-16 bg-white text-gray-800 text-xs font-bold py-2 px-3 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
        Chat Zalo ngay!
      </span>
    </a>
  );
}

function PhoneFloatingButton({ phone, hotline }) {
  const display = (hotline || phone || '').trim();
  if (!display) return null;
  const telHref = `tel:${display.replace(/\s/g, '')}`;
  return (
    <a
      href={telHref}
      className="group relative flex items-center justify-center w-14 h-14 text-white rounded-full shadow-lg hover:scale-110 transition-transform duration-300"
      style={{ backgroundColor: PHONE_RED }}
      title={hotline ? `Hotline: ${hotline}` : 'Gọi ngay'}
    >
      <div className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-20 group-hover:hidden" />
      <Phone size={26} className="animate-wiggle" />
      <span className="absolute right-16 bg-white text-gray-800 text-xs font-bold py-2 px-3 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
        {hotline ? `Hotline: ${hotline}` : `Gọi: ${phone || display}`}
      </span>
    </a>
  );
}

export default function Footer({
  logoUrl = 'https://img.logoipsum.com/296.svg',
  storeName = 'TongStore',
  storeTagline = 'Giay va tui xach cao cap, duoc che tac ti mi.',
  footerText = '',
  hotline: hotlineProp = '',
  email: emailProp = '',
  address: addressProp = '',
}) {
  const { siteSettings } = useStoreContext();
  const {
    hotline: hotlineSettings,
    phone: phoneSettings,
    zaloUrl: zaloUrlSettings,
    messengerUrl: messengerUrlSettings,
    facebookUrl: facebookUrlSettings,
    email: emailSettings,
    address: addressSettings,
  } = siteSettings;

  /** Fallback: trình duyệt gọi /api trực tiếp khi SSR không gắn được contact (backend tắt lúc build, v.v.). */
  const [contactFetch, setContactFetch] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/settings/group/contact')
      .then((r) => (r.ok ? r.json() : null))
      .then((payload) => {
        if (cancelled || !payload) return;
        const map = settingsPayloadToMap(payload);
        if (Object.keys(map).length) setContactFetch(map);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const hotline = (contactFetch?.hotline ?? hotlineSettings) || hotlineProp;
  const phone = contactFetch?.phone ?? phoneSettings;
  const zaloUrl = contactFetch?.zalo_url ?? zaloUrlSettings;
  const messengerUrl = contactFetch?.messenger_url || messengerUrlSettings;
  const facebookUrl = contactFetch?.facebook_url || facebookUrlSettings;
  const email = emailSettings || emailProp;
  const address = addressSettings || addressProp;

  /** Khi DB/API chưa có Liên hệ — có thể đặt trong `.env.local`: NEXT_PUBLIC_CONTACT_PHONE=090... */
  const envPhone = (process.env.NEXT_PUBLIC_CONTACT_PHONE || '').trim();

  const { effectiveMessengerUrl, effectiveFacebookUrl } = useMemo(() => {
    const messenger = normalizeFacebookSetting(messengerUrl);
    const facebook = normalizeFacebookSetting(facebookUrl);
    return {
      // Nút chat ưu tiên link Messenger; link "Facebook" ở footer ưu tiên trang Facebook.
      effectiveMessengerUrl: messenger || facebook || FALLBACK_FACEBOOK_URL,
      effectiveFacebookUrl: facebook || messenger || FALLBACK_FACEBOOK_URL,
    };
  }, [messengerUrl, facebookUrl]);

  const { effectiveZaloUrl, phoneForBtn, hotlineForBtn } = useMemo(() => {
    const z = (zaloUrl || '').trim();
    const h = (hotline || '').trim();
    const p = (phone || '').trim();
    const fromSetting = normalizeZaloSetting(z);
    const line = h || p || envPhone;
    const derived = !fromSetting ? zaloMeUrlFromPhone(line) : '';
    const effectiveZaloUrl = fromSetting || derived;
    const hotlineForBtn = h || (!h && !p && envPhone ? envPhone : '');
    const phoneForBtn = p;
    return { effectiveZaloUrl, phoneForBtn, hotlineForBtn };
  }, [zaloUrl, hotline, phone, envPhone]);

  const copyrightText = footerText || `Bản quyền thuộc về ${storeName}.`;

  // Luôn hiển thị vì nút Messenger có link dự phòng khi chưa cấu hình.
  const floating = (
    <div className="fixed bottom-6 right-6 flex flex-col gap-4 z-[9999] pointer-events-auto">
      <FacebookFloatingButton url={effectiveMessengerUrl} />
      {effectiveZaloUrl && <ZaloFloatingButton url={effectiveZaloUrl} />}
      {(phoneForBtn || hotlineForBtn) && (
        <PhoneFloatingButton phone={phoneForBtn} hotline={hotlineForBtn} />
      )}
    </div>
  );

  return (
    <>
      <footer className="bg-white border-t border-gray-200 pt-16 pb-8">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-12 text-sm">
            <div className="space-y-4">
              <Link href="/"><img src={logoUrl} alt={storeName} className="h-10 mb-2"/></Link>
              <p className="text-gray-500 leading-relaxed max-w-xs">{storeTagline}</p>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-4">Cửa hàng</h4>
              <ul className="space-y-3 text-gray-500">
                <li><Link href="/san-pham" className="hover:text-[#00ab56]">Tất cả sản phẩm</Link></li>
                <li><Link href="/san-pham?category=giay" className="hover:text-[#00ab56]">Giày</Link></li>
                <li><Link href="/san-pham?category=tui" className="hover:text-[#00ab56]">Túi xách</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-4">Hỗ trợ</h4>
              <ul className="space-y-3 text-gray-500">
                <li><a href="#" className="hover:text-[#00ab56]">Liên hệ</a></li>
                <li><a href="#" className="hover:text-[#00ab56]">Chính sách đổi trả</a></li>
                <li><a href="#" className="hover:text-[#00ab56]">Câu hỏi thường gặp</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-4">Thông tin</h4>
              <ul className="space-y-3 text-gray-500">
                <li><a href="/#about" className="hover:text-[#00ab56]">Về chúng tôi</a></li>
                {hotline && <li>Hotline: {hotline}</li>}
                {phone && phone !== hotline && <li>Điện thoại: {phone}</li>}
                {email && <li>Email: {email}</li>}
                {address && <li className="leading-relaxed">{address}</li>}
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-200 pt-8 text-center text-gray-500 text-[13px] flex flex-col sm:flex-row justify-between items-center gap-4">
            <p>&copy; {new Date().getFullYear()} {storeName}. {copyrightText}</p>
            <div className="flex space-x-4">
              <a href="#" className="hover:text-[#00ab56]">Instagram</a>
              <a href="#" className="hover:text-[#00ab56]">Twitter</a>
              <a href={effectiveFacebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#00ab56]">Facebook</a>
            </div>
          </div>
        </div>
      </footer>

      {floating}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-10deg); }
          75% { transform: rotate(10deg); }
        }
        .animate-wiggle {
          animation: wiggle 0.5s ease-in-out infinite;
        }
      `}} />
    </>
  );
}
