import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, Github, Chrome, Eye, EyeOff, ShoppingBag, ArrowLeft, CheckCircle2, Phone, ShieldCheck } from 'lucide-react';

const App = () => {
  const [mode, setMode] = useState('login'); // 'login', 'register', 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const primaryColor = 'rgb(0 171 86)';
  const phoneColor = '#ef4444'; // Red
  const zaloColor = '#0068ff';  // Zalo Blue
  
  // Thông tin liên hệ
  const phoneNumber = "0123456789";
  const zaloNumber = "0123456789"; 
  const logoUrl = "https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=100&auto=format&fit=crop";

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'register' && formData.password !== formData.confirmPassword) return;

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      if (mode === 'forgot') {
        setIsSubmitted(true);
      } else {
        console.log(`TongStore ${mode} submitted:`, formData);
      }
    }, 1500);
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setIsSubmitted(false);
    setFormData({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  };

  const getSidebarContent = () => {
    switch (mode) {
      case 'forgot':
        return {
          title: "Khôi phục mật khẩu.",
          desc: "Chúng tôi sẽ gửi liên kết đặt lại mật khẩu an toàn đến địa chỉ Email của bạn."
        };
      case 'register':
        return {
          title: "Gia nhập Cộng đồng.",
          desc: "Tạo tài khoản bằng số điện thoại để nhận thông báo về các bộ sưu tập giới hạn sớm nhất."
        };
      default:
        return {
          title: "Step into Style.",
          desc: "Đăng nhập nhanh chóng bằng số điện thoại để tiếp tục trải nghiệm mua sắm cao cấp tại TongStore."
        };
    }
  };

  const sidebar = getSidebarContent();

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4 font-sans text-gray-900 relative" style={{ fontFamily: 'inherit' }}>
      <div className="max-w-6xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row min-h-[650px]">
        
        {/* Left Side: Retail Visual Panel */}
        <div 
          className="hidden md:flex md:w-5/12 p-12 text-white flex-col justify-between relative overflow-hidden transition-all duration-500"
          style={{ backgroundColor: primaryColor }}
        >
          <div className="relative z-10">
            <div className="flex items-center space-x-3 mb-10 cursor-pointer" onClick={() => switchMode('login')}>
              <div className="w-12 h-12 bg-white rounded-2xl overflow-hidden flex items-center justify-center shadow-lg border-2 border-white">
                <img 
                  src={logoUrl} 
                  alt="TongStore Logo" 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'block';
                  }}
                />
                <ShoppingBag size={24} style={{ color: primaryColor, display: 'none' }} />
              </div>
              <span className="text-2xl font-black tracking-tighter uppercase italic">TongStore</span>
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
              <p className="text-sm font-medium italic">"Phương thức đăng nhập bằng điện thoại rất tiện lợi và bảo mật cao."</p>
              <p className="text-xs mt-2 opacity-70">— Trọng T., Khách hàng thân thiết</p>
            </div>
            <div className="flex items-center justify-between text-xs font-bold tracking-widest uppercase opacity-80">
              <span>Phone Auth</span>
              <span>•</span>
              <span>Email Recovery</span>
              <span>•</span>
              <span>Secure Shop</span>
            </div>
          </div>

          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48 blur-3xl"></div>
          <div className="absolute bottom-1/4 -left-10 w-40 h-40 bg-black/10 rounded-full blur-2xl"></div>
        </div>

        {/* Right Side: Form Panel */}
        <div className="w-full md:w-7/12 p-8 md:p-16 flex flex-col justify-center relative">
          
          {isSubmitted && mode === 'forgot' ? (
            <div className="text-center space-y-6 animate-in fade-in zoom-in duration-300">
              <div className="flex justify-center">
                <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                  <CheckCircle2 size={40} />
                </div>
              </div>
              <h1 className="text-3xl font-black text-gray-900">Kiểm tra Email</h1>
              <p className="text-gray-500 max-w-sm mx-auto">
                Chúng tôi đã gửi hướng dẫn khôi phục mật khẩu đến địa chỉ <strong>{formData.email}</strong>. Vui lòng kiểm tra hộp thư.
              </p>
              <button 
                onClick={() => switchMode('login')}
                className="inline-flex items-center space-x-2 font-bold transition-all hover:opacity-70"
                style={{ color: primaryColor }}
              >
                <ArrowLeft size={18} />
                <span>Quay lại Đăng nhập</span>
              </button>
            </div>
          ) : (
            <>
              {/* Logo cho Mobile */}
              <div className="flex md:hidden items-center justify-center space-x-2 mb-8">
                <div className="w-10 h-10 bg-white rounded-xl overflow-hidden shadow-md">
                   <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
                </div>
                <span className="text-xl font-black tracking-tighter uppercase italic" style={{ color: primaryColor }}>TongStore</span>
              </div>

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

              <form onSubmit={handleSubmit} className="space-y-5">
                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block ml-1">Họ và Tên</label>
                    <div className="relative group">
                      <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 group-focus-within:text-emerald-500 transition-colors">
                        <User size={18} />
                      </span>
                      <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleInputChange}
                        className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-opacity-50 transition-all outline-none border-gray-100"
                        style={{ '--tw-ring-color': primaryColor, fontFamily: 'inherit' }}
                        placeholder="Nhập tên của bạn"
                      />
                    </div>
                  </div>
                )}

                {mode === 'forgot' ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block ml-1">Địa chỉ Email</label>
                    <div className="relative group">
                      <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 group-focus-within:text-emerald-500 transition-colors">
                        <Mail size={18} />
                      </span>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-opacity-50 transition-all outline-none border-gray-100"
                        style={{ '--tw-ring-color': primaryColor, fontFamily: 'inherit' }}
                        placeholder="example@email.com"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block ml-1">Số điện thoại</label>
                    <div className="relative group">
                      <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 group-focus-within:text-emerald-500 transition-colors">
                        <Phone size={18} />
                      </span>
                      <input
                        type="tel"
                        name="phone"
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-opacity-50 transition-all outline-none border-gray-100"
                        style={{ '--tw-ring-color': primaryColor, fontFamily: 'inherit' }}
                        placeholder="09xx xxx xxx"
                      />
                    </div>
                  </div>
                )}

                {mode !== 'forgot' && (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center ml-1">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Mật khẩu</label>
                        {mode === 'login' && (
                          <button 
                            type="button" 
                            onClick={() => switchMode('forgot')}
                            className="text-xs font-bold hover:opacity-70 transition-opacity" 
                            style={{ color: primaryColor, fontFamily: 'inherit' }}
                          >
                            Quên?
                          </button>
                        )}
                      </div>
                      <div className="relative group">
                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 group-focus-within:text-emerald-500 transition-colors">
                          <Lock size={18} />
                        </span>
                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          required
                          value={formData.password}
                          onChange={handleInputChange}
                          className="w-full pl-12 pr-12 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-2 focus:ring-opacity-50 transition-all outline-none border-gray-100"
                          style={{ '--tw-ring-color': primaryColor, fontFamily: 'inherit' }}
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    {mode === 'register' && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block ml-1">Xác nhận mật khẩu</label>
                        <div className="relative group">
                          <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 group-focus-within:text-emerald-500 transition-colors">
                            <ShieldCheck size={18} />
                          </span>
                          <input
                            type={showPassword ? "text" : "password"}
                            name="confirmPassword"
                            required
                            value={formData.confirmPassword}
                            onChange={handleInputChange}
                            className={`w-full pl-12 pr-4 py-3.5 bg-gray-50 border rounded-2xl focus:bg-white focus:ring-2 focus:ring-opacity-50 transition-all outline-none ${formData.confirmPassword && formData.password !== formData.confirmPassword ? 'border-red-400' : 'border-gray-100 border-transparent'}`}
                            style={{ '--tw-ring-color': primaryColor, fontFamily: 'inherit' }}
                            placeholder="Nhập lại mật khẩu"
                          />
                        </div>
                        {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                          <p className="text-[10px] text-red-500 font-bold ml-1 text-right italic">Mật khẩu không khớp</p>
                        )}
                      </div>
                    )}
                  </>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-4 px-4 text-white font-bold rounded-2xl shadow-xl hover:shadow-2xl hover:-translate-y-0.5 transform transition-all active:scale-[0.98] flex items-center justify-center space-x-3 disabled:opacity-70 mt-4"
                  style={{ backgroundColor: primaryColor, fontFamily: 'inherit' }}
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span className="text-lg">
                        {mode === 'login' ? 'Đăng nhập' : mode === 'register' ? 'Đăng ký thành viên' : 'Gửi liên kết khôi phục'}
                      </span>
                      <ArrowRight size={20} />
                    </>
                  )}
                </button>
              </form>

              {mode !== 'forgot' && (
                <div className="mt-8">
                  <div className="relative flex items-center justify-center">
                    <div className="absolute w-full border-t border-gray-100"></div>
                    <span className="relative px-4 bg-white text-gray-400 text-xs font-bold uppercase tracking-widest">Hoặc đăng nhập với</span>
                  </div>

                  <div className="mt-6">
                    <button className="w-full flex items-center justify-center py-3 px-4 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 hover:border-gray-200 transition-all shadow-sm space-x-2" style={{ fontFamily: 'inherit' }}>
                      <Chrome size={20} className="text-red-500" />
                      <span className="text-sm font-bold text-gray-700">Google</span>
                    </button>
                  </div>
                </div>
              )}

              <p className="mt-10 text-center text-sm font-medium text-gray-500">
                {mode === 'login' ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{' '}
                <button 
                  onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                  className="font-black border-b-2 transition-all"
                  style={{ color: primaryColor, borderColor: primaryColor, fontFamily: 'inherit' }}
                >
                  {mode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập ngay'}
                </button>
              </p>
            </>
          )}
        </div>
      </div>

      {/* Floating Contact Buttons - Bottom Right */}
      <div className="fixed bottom-6 right-6 flex flex-col space-y-4 z-50">
        {/* Zalo Button */}
        <a 
          href={`https://zalo.me/${zaloNumber}`} 
          target="_blank" 
          rel="noopener noreferrer"
          className="group relative flex items-center justify-center w-14 h-14 text-white rounded-full shadow-lg hover:scale-110 transition-transform duration-300 overflow-hidden"
          style={{ backgroundColor: zaloColor }}
          title="Chat qua Zalo"
        >
          <div className="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-20 group-hover:hidden"></div>
          {/* Zalo Icon Image */}
          <img src="/icon/icons8-zalo-48.png" alt="Zalo" className="w-8 h-8 object-contain" />
          <span className="absolute right-16 bg-white text-gray-800 text-xs font-bold py-2 px-3 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
            Chat Zalo ngay!
          </span>
        </a>

        {/* Phone Button */}
        <a 
          href={`tel:${phoneNumber}`} 
          className="group relative flex items-center justify-center w-14 h-14 text-white rounded-full shadow-lg hover:scale-110 transition-transform duration-300"
          style={{ backgroundColor: phoneColor }}
          title="Gọi ngay"
        >
          <div className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-20 group-hover:hidden"></div>
          <Phone size={26} className="animate-wiggle" />
          <span className="absolute right-16 bg-white text-gray-800 text-xs font-bold py-2 px-3 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap pointer-events-none">
            Hotline: {phoneNumber}
          </span>
        </a>
      </div>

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
    </div>
  );
};

export default App;