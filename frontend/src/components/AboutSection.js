import Link from 'next/link';
import { Truck, ShieldCheck, Gem, Clock } from 'lucide-react';

const FEATURES = [
  { Icon: Truck,        title: 'Giao Hàng Miễn Phí', desc: 'Cho mọi đơn hàng trên 5.000.000đ' },
  { Icon: ShieldCheck,  title: 'Thanh Toán An Toàn', desc: 'Bảo mật thông tin tuyệt đối 100%' },
  { Icon: Gem,          title: 'Chất Liệu Cao Cấp',  desc: 'Sử dụng da thật nguyên bản 100%' },
  { Icon: Clock,        title: 'Hỗ Trợ 24/7',        desc: 'Luôn sẵn sàng phục vụ bạn mọi lúc' },
];

export default function AboutSection({
  shortDescription,
  description,
  imageUrl,
  onNewsletterSubmit,
}) {
  const aboutTitle = 'Câu Chuyện Thương Hiệu TongStore';
  const displayShortDescription =
    shortDescription ||
    'Được thành lập với niềm đam mê về chất lượng hoàn mỹ không thỏa hiệp, TongStore mang đến những sản phẩm đồ da thủ công tốt nhất.';
  const displayDescription =
    description ||
    'Chúng tôi làm việc trực tiếp với nghệ nhân hàng đầu để đảm bảo rằng từ mũi kim đầu tiên đến bước đánh bóng cuối cùng, giày và túi xách của TongStore luôn vượt qua sự mong đợi của bạn.';
  const displayImageUrl =
    imageUrl ||
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2070&auto=format&fit=crop';

  return (
    <>
      {/* Features */}
      <section className="bg-white py-16 border-y border-zinc-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {FEATURES.map(({ Icon, title, desc }) => (
              <div key={title} className="flex flex-col items-center text-center p-6 bg-[#f5f5fa] rounded-2xl shadow-sm border border-zinc-100 hover:-translate-y-1 transition-transform">
                <div className="w-14 h-14 bg-white text-[#00ab56] rounded-full flex items-center justify-center mb-4 shadow-sm">
                  <Icon size={26} strokeWidth={1.5}/>
                </div>
                <h4 className="text-lg font-bold mb-2">{title}</h4>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden bg-[#f5f5fa]">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
          <div className="w-full lg:w-1/2">
            <div className="aspect-[4/3] lg:aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl">
              <img src={displayImageUrl} alt="About TongStore" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"/>
            </div>
          </div>
          <div className="w-full lg:w-1/2 space-y-6">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight">{aboutTitle}</h2>
            <div className="h-1 w-16 bg-[#00ab56] rounded-full"/>
            <p className="text-lg text-gray-600 leading-relaxed font-medium">{displayShortDescription}</p>
            <p className="text-gray-500 leading-relaxed">{displayDescription}</p>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-white py-16 border-t border-gray-100">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">Đăng Ký Nhận Tin</h2>
          <p className="text-gray-600 mb-8 max-w-xl mx-auto">Đăng ký để nhận thông tin bộ sưu tập mới, ưu đãi độc quyền từ TongStore.</p>
          <form className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto" onSubmit={(e)=>{e.preventDefault();onNewsletterSubmit();e.target.reset();}}>
            <input type="email" placeholder="Nhập email của bạn" required
              className="flex-1 px-4 py-3 rounded-lg bg-[#f5f5fa] border border-gray-200 text-gray-900 placeholder-gray-500 focus:outline-none focus:border-[#00ab56]"/>
            <button type="submit" className="px-8 py-3 bg-[#00ab56] hover:bg-[#008a45] text-white rounded-lg font-bold transition-all shadow-sm whitespace-nowrap">
              Đăng ký
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
