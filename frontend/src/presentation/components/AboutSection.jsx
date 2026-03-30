export default function AboutSection({ onNewsletterSubmit }) {
  return (
    <>
      {/* About */}
      <section id="about" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden bg-[#f5f5fa]">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
          <div className="w-full lg:w-1/2 relative">
            <div className="aspect-[4/3] sm:aspect-square lg:aspect-[4/5] rounded-3xl overflow-hidden relative z-10 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2070&auto=format&fit=crop"
                alt="Sự thủ công tinh tế"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </div>
            <div className="absolute -bottom-8 -right-8 w-64 h-64 bg-[#00ab56] rounded-full mix-blend-multiply filter blur-3xl opacity-30 hidden md:block" />
            <div className="absolute -top-8 -left-8 w-48 h-48 bg-zinc-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 hidden md:block" />
          </div>

          <div className="w-full lg:w-1/2 space-y-6">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
              Di Sản Của TongStore
            </h2>
            <div className="h-1 w-16 bg-[#00ab56] rounded-full" />
            <p className="text-lg text-gray-600 leading-relaxed font-medium">
              Được thành lập với niềm đam mê về chất lượng hoàn mỹ không thỏa hiệp, TongStore mang đến cho bạn những sản phẩm đồ da thủ công tốt nhất, được thiết kế để vượt qua mọi thử thách của thời gian.
            </p>
            <p className="text-gray-500 leading-relaxed">
              Chúng tôi làm việc trực tiếp với những nghệ nhân hàng đầu để đảm bảo rằng từ mũi kim đầu tiên cho đến bước đánh bóng cuối cùng, giày và túi xách của TongStore sẽ luôn vượt qua sự mong đợi của bạn.
              Sự xa xỉ không chỉ nằm ở một nhãn mác; nó nằm ở cảm giác được khoác lên mình một món đồ thực sự tinh xảo, được chế tác bằng cả trái tim và sự tận tâm.
            </p>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-white py-16 relative border-t border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-4 text-gray-900">Đăng Ký Nhận Tin</h2>
          <p className="text-gray-600 mb-8 max-w-xl mx-auto text-sm md:text-base">
            Đăng ký để nhận sớm nhất thông tin về bộ sưu tập mới, các ưu đãi độc quyền và những câu chuyện thú vị từ TongStore.
          </p>
          <form
            className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
            onSubmit={(e) => {
              e.preventDefault();
              onNewsletterSubmit();
              e.target.reset();
            }}
          >
            <input
              type="email"
              placeholder="Nhập địa chỉ email của bạn"
              required
              className="flex-1 px-4 py-3 rounded-lg bg-[#f5f5fa] border border-gray-200 text-gray-900 placeholder-gray-500 focus:outline-none focus:border-[#00ab56] transition-all shadow-sm"
            />
            <button
              type="submit"
              className="px-8 py-3 bg-[#00ab56] hover:bg-[#008a45] text-white rounded-lg font-bold transition-all shadow-sm hover:shadow whitespace-nowrap"
            >
              Đăng ký
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
