import { Link } from 'react-router-dom';
import { Truck, ShieldCheck, Gem, Clock, Phone } from 'lucide-react';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';

function ZaloButton({ url }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex items-center justify-center w-14 h-14 text-white rounded-full shadow-lg hover:scale-110 transition-transform duration-300 overflow-hidden"
      style={{ backgroundColor: '#0068ff' }}
      title="Chat qua Zalo"
    >
      <div className="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-20 group-hover:hidden" />
      <img src="/icon/icons8-zalo-48.png" alt="Zalo" className="w-8 h-8 object-contain" />
      <span className="absolute right-16 bg-white text-gray-800 text-xs font-bold py-2 px-3 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
        Chat Zalo ngay!
      </span>
    </a>
  );
}

function PhoneButton({ phone, hotline }) {
  const callNumber = hotline || phone;
  if (!callNumber) return null;
  return (
    <a
      href={`tel:${callNumber}`}
      className="group relative flex items-center justify-center w-14 h-14 text-white rounded-full shadow-lg hover:scale-110 transition-transform duration-300"
      style={{ backgroundColor: '#ef4444' }}
      title={hotline ? `Hotline: ${hotline}` : `Gọi ngay`}
    >
      <div className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-20 group-hover:hidden" />
      <Phone size={26} className="animate-wiggle" />
      <span className="absolute right-16 bg-white text-gray-800 text-xs font-bold py-2 px-3 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
        {hotline ? `Hotline: ${hotline}` : `Gọi: ${phone}`}
      </span>
    </a>
  );
}

export default function Footer() {
  const { siteSettings } = useStoreContext();
  const { storeName, logoUrl, storeTagline, phone, hotline, email, address, zaloUrl, facebookUrl } = siteSettings;

  return (
    <>
      <footer className="bg-white border-t border-gray-200 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Features Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            {[
              { Icon: Truck,        title: 'Giao Hàng Miễn Phí', desc: 'Cho mọi đơn hàng trên 5.000.000đ' },
              { Icon: ShieldCheck, title: 'Thanh Toán An Toàn', desc: 'Bảo mật thông tin tuyệt đối 100%' },
              { Icon: Gem,         title: 'Chất Liệu Cao Cấp',  desc: 'Sử dụng da thật nguyên bản 100%' },
              { Icon: Clock,       title: 'Hỗ Trợ 24/7',        desc: 'Luôn sẵn sàng phục vụ bạn mọi lúc' },
            ].map((f, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center text-center p-6 bg-[#f5f5fa] rounded-2xl shadow-sm border border-zinc-100 hover:-translate-y-1 transition-transform duration-300"
              >
                <div className="w-14 h-14 bg-white text-[#00ab56] rounded-full flex items-center justify-center mb-4 shadow-sm">
                  <f.Icon size={26} strokeWidth={1.5} />
                </div>
                <h4 className="text-lg font-bold text-gray-900 mb-2">{f.title}</h4>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>

          {/* Links Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-12 text-sm">
            {/* Brand */}
            <div className="space-y-4">
              <Link to="/" className="inline-block hover:opacity-80 transition-opacity mb-2">
                <img src={logoUrl} alt={storeName} className="h-8" />
              </Link>
              <p className="text-gray-500 leading-relaxed max-w-xs">
                {storeTagline || 'Giày và túi xách cao cấp, được chế tác tỉ mỉ với thiết kế vượt thời gian.'}
              </p>
              {(phone || hotline) && (
                <p className="text-gray-500 text-sm">
                  <span className="font-semibold text-gray-700">Điện thoại: </span>
                  <a href={`tel:${hotline || phone}`} className="hover:text-[#00ab56] transition-colors">
                    {hotline || phone}
                  </a>
                </p>
              )}
              {email && (
                <p className="text-gray-500 text-sm">
                  <span className="font-semibold text-gray-700">Email: </span>
                  <a href={`mailto:${email}`} className="hover:text-[#00ab56] transition-colors">
                    {email}
                  </a>
                </p>
              )}
              {address && (
                <p className="text-gray-500 text-sm">
                  <span className="font-semibold text-gray-700">Địa chỉ: </span>
                  <span>{address}</span>
                </p>
              )}
            </div>

            {/* Store */}
            <div>
              <h4 className="text-base font-bold text-gray-900 mb-4">Cửa hàng</h4>
              <ul className="space-y-3 text-gray-500">
                <li><Link to="/products" className="hover:text-[#00ab56] transition-colors">Tất cả sản phẩm</Link></li>
                <li><Link to="/products?category=giay" className="hover:text-[#00ab56] transition-colors">Giày</Link></li>
                <li><Link to="/products?category=tui" className="hover:text-[#00ab56] transition-colors">Túi xách</Link></li>
                <li><Link to="/products?category=phu-kien" className="hover:text-[#00ab56] transition-colors">Phụ kiện</Link></li>
              </ul>
            </div>

            {/* Support */}
            <div>
              <h4 className="text-base font-bold text-gray-900 mb-4">Hỗ trợ</h4>
              <ul className="space-y-3 text-gray-500">
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Liên hệ</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Thông tin giao hàng</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Chính sách đổi trả</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Câu hỏi thường gặp</a></li>
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="text-base font-bold text-gray-900 mb-4">Công ty</h4>
              <ul className="space-y-3 text-gray-500">
                <li><a href="/#about" className="hover:text-[#00ab56] transition-colors">Về chúng tôi</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Tuyển dụng</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Chính sách bảo mật</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Điều khoản dịch vụ</a></li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-gray-200 pt-8 text-center text-gray-500 text-[13px] flex flex-col sm:flex-row justify-between items-center gap-4">
            <p>&copy; {new Date().getFullYear()} {storeName || 'TongStore'}. Bản quyền thuộc về {storeName || 'TongStore'}.</p>
            <div className="flex space-x-4">
              {facebookUrl ? (
                <a href={facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#00ab56] transition-colors">Facebook</a>
              ) : (
                <a href="#" className="hover:text-[#00ab56] transition-colors">Facebook</a>
              )}
              <a href="#" className="hover:text-[#00ab56] transition-colors">Instagram</a>
              <a href="#" className="hover:text-[#00ab56] transition-colors">Twitter</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Contact Buttons — Bottom Right */}
      {(zaloUrl || phone || hotline) && (
        <div className="fixed bottom-6 right-6 flex flex-col space-y-4 z-50">
          {zaloUrl && <ZaloButton url={zaloUrl} />}
          {(phone || hotline) && <PhoneButton phone={phone} hotline={hotline} />}
        </div>
      )}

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
