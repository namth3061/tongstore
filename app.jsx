import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ShoppingBag, X, Menu, ChevronLeft, ChevronRight, Plus, Minus, Trash2, CheckCircle2, Truck, ShieldCheck, Gem, Clock, ArrowRight, Search, User, Heart, Home, ShoppingCart, MapPin, RotateCcw, Tag, Phone, Zap } from 'lucide-react';

// --- Hàm định dạng tiền tệ ---
const formatVND = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

// --- Dữ liệu Sản phẩm ---
const PRODUCTS = [
  // DANH MỤC: GIÀY
  { id: 1, brand: "Nike", name: "Giày Sneaker Trắng Cổ Điển", category: "giay", price: 4500000, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80" },
  { id: 2, brand: "Timberland", name: "Giày Boot Da Đen", category: "giay", price: 6200000, image: "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=500&q=80" },
  { id: 3, brand: "Gucci", name: "Giày Loafer Da Nâu", category: "giay", price: 5500000, image: "https://images.unsplash.com/photo-1614252369475-531eba835eb1?w=500&q=80" },
  { id: 4, brand: "Jimmy Choo", name: "Giày Cao Gót Mũi Nhọn", category: "giay", price: 3500000, image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500&q=80" },
  { id: 5, brand: "Clarks", name: "Giày Oxford Công Sở", category: "giay", price: 4800000, image: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=500&q=80" },
  { id: 6, brand: "Adidas", name: "Giày Thể Thao Nam Năng Động", category: "giay", price: 3200000, image: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500&q=80" },
  { id: 7, brand: "Vans", name: "Giày Slip-on Nữ Tiện Lợi", category: "giay", price: 2800000, image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=500&q=80" },
  { id: 8, brand: "Crocs", name: "Sandal Nữ Mùa Hè Cao Cấp", category: "giay", price: 1900000, image: "https://images.unsplash.com/photo-1603487742131-4160ec999306?w=500&q=80" },
  { id: 25, brand: "Ecco", name: "Giày Lười Nam Nhập Khẩu", category: "giay", price: 2200000, image: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=500&q=80" },
  { id: 26, brand: "Dr. Martens", name: "Boot Cổ Ngắn Thời Trang", category: "giay", price: 3100000, image: "https://images.unsplash.com/photo-1605733160314-4fc7dac4bb16?w=500&q=80" },
  { id: 27, brand: "Charles & Keith", name: "Giày Cao Gót 7cm", category: "giay", price: 1800000, image: "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?w=500&q=80" },
  { id: 28, brand: "Zara", name: "Sandal Bánh Mỳ Nữ", category: "giay", price: 1500000, image: "https://images.unsplash.com/photo-1591348278863-a8fb3887e2aa?w=500&q=80" },

  // DANH MỤC: TÚI XÁCH & BALO
  { id: 9, brand: "Coach", name: "Túi Xách Da Màu Be", category: "tui", price: 7500000, image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=500&q=80" },
  { id: 10, brand: "Michael Kors", name: "Túi Tote Da Đen", category: "tui", price: 8800000, image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=500&q=80" },
  { id: 11, brand: "Fossil", name: "Túi Đeo Chéo Nâu", category: "tui", price: 6900000, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80" },
  { id: 12, brand: "Samsonite", name: "Balo Da Nam Cổ Điển", category: "tui", price: 5900000, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80" },
  { id: 13, brand: "Pedro", name: "Túi Kẹp Nách Thời Trang", category: "tui", price: 3200000, image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80" },
  { id: 14, brand: "Aldo", name: "Balo Canvas Mini Nữ", category: "tui", price: 2500000, image: "https://images.unsplash.com/photo-1473186578172-c141e6798cf4?w=500&q=80" },
  { id: 15, brand: "Montblanc", name: "Cặp Da Nam Công Sở", category: "tui", price: 8200000, image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=500&q=80" },
  { id: 16, brand: "Herschel", name: "Túi Du Lịch Cỡ Lớn", category: "tui", price: 9500000, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80" },
  { id: 29, brand: "Tumi", name: "Túi Trống Du Lịch Nam", category: "tui", price: 4200000, image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=500&q=80" },
  { id: 30, brand: "Kanken", name: "Balo Laptop Chống Nước", category: "tui", price: 1800000, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500&q=80" },
  { id: 31, brand: "Lyn", name: "Túi Xách Mini Dạo Phố", category: "tui", price: 2900000, image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80" },
  { id: 32, brand: "Guess", name: "Túi Đeo Chéo Dáng Vuông", category: "tui", price: 3400000, image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=500&q=80" },

  // DANH MỤC: PHỤ KIỆN
  { id: 17, brand: "Tommy Hilfiger", name: "Ví Da Bò Nam Cao Cấp", category: "phu-kien", price: 1200000, image: "https://images.unsplash.com/photo-1627123424574-724758594e93?w=500&q=80" },
  { id: 18, brand: "Dior", name: "Ví Cầm Tay Nữ Dự Tiệc", category: "phu-kien", price: 2100000, image: "https://images.unsplash.com/photo-1594223274512-ad4803739b7c?w=500&q=80" },
  { id: 19, brand: "Calvin Klein", name: "Thắt Lưng Da Nam Thời Trang", category: "phu-kien", price: 1500000, image: "https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=500&q=80" },
  { id: 20, brand: "Ray-Ban", name: "Kính Râm Phân Cực", category: "phu-kien", price: 3200000, image: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&q=80" },
  { id: 21, brand: "Tissot", name: "Đồng Hồ Nam Dây Da Đen", category: "phu-kien", price: 8500000, image: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=500&q=80" },
  { id: 22, brand: "Daniel Wellington", name: "Đồng Hồ Nữ Đính Đá", category: "phu-kien", price: 9200000, image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80" },
  { id: 23, brand: "Puma", name: "Mũ Lưỡi Trai Logo Nổi", category: "phu-kien", price: 800000, image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=500&q=80" },
  { id: 24, brand: "Hermes", name: "Khăn Lụa Họa Tiết Cao Cấp", category: "phu-kien", price: 1100000, image: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=500&q=80" },
  { id: 33, brand: "Pandora", name: "Dây Chuyền Bạc Ý", category: "phu-kien", price: 1250000, image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=500&q=80" },
  { id: 34, brand: "Swarovski", name: "Vòng Tay Đính Đá", category: "phu-kien", price: 950000, image: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=500&q=80" },
  { id: 35, brand: "Oakley", name: "Mắt Kính Chống Tia UV", category: "phu-kien", price: 1850000, image: "https://images.unsplash.com/photo-1577803645773-f96470509666?w=500&q=80" },
  { id: 36, brand: "Burberry", name: "Găng Tay Da Cừu", category: "phu-kien", price: 2100000, image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&q=80" }
];

const DISPLAY_CATEGORIES = [
  { id: 'giay', title: 'Giày Dép Thời Trang' },
  { id: 'tui', title: 'Túi Xách & Balo' },
  { id: 'phu-kien', title: 'Phụ Kiện & Ví' }
];

const SLIDES = [
  {
    id: 1,
    image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600&q=80",
    title: "Giày & Túi Xách\nCao Cấp",
    subtitle: "Khám phá bộ sưu tập đồ da thủ công tinh tế và sang trọng của chúng tôi.",
    cta: "Mua Ngay"
  },
  {
    id: 2,
    image: "https://images.unsplash.com/photo-1491553895911-0055uj5b230?w=1600&q=80",
    title: "Giày Dép\nĐộc Quyền",
    subtitle: "Bước đi đầy thanh lịch với bộ sưu tập giày da cao cấp.",
    cta: "Xem Giày"
  },
  {
    id: 3,
    image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=1600&q=80",
    title: "Túi Xách\nThiết Kế",
    subtitle: "Mang theo sự tinh tế cùng những mẫu túi xách tuyệt đẹp.",
    cta: "Xem Túi Xách"
  }
];

// --- Component Chính ---
export default function App() {
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [toast, setToast] = useState({ show: false, message: '' });
  const [isScrolled, setIsScrolled] = useState(false);
  const [userLocation, setUserLocation] = useState('Đang định vị...');
  
  // --- State cho Product Detail Page ---
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailImage, setDetailImage] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);

  const toastTimeoutRef = useRef(null);

  // --- Tự động lấy vị trí theo IP ---
  useEffect(() => {
    const fetchLocation = async () => {
      try {
        const response = await fetch('https://get.geojs.io/v1/ip/geo.json');
        const data = await response.json();
        if (data.city && data.region) {
          setUserLocation(`${data.city}, ${data.region}`);
        } else if (data.country) {
          setUserLocation(data.country);
        } else {
          setUserLocation('Chọn địa chỉ giao hàng');
        }
      } catch (error) {
        console.error('Lỗi khi lấy vị trí:', error);
        setUserLocation('Chọn địa chỉ giao hàng');
      }
    };
    fetchLocation();
  }, []);

  // --- Hiệu ứng cuộn trang ---
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // --- Logic Slider ---
  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    let interval;
    if (isAutoPlaying && !selectedProduct) {
      interval = setInterval(nextSlide, 5000);
    }
    return () => clearInterval(interval);
  }, [isAutoPlaying, nextSlide, selectedProduct]);

  // --- Mở trang chi tiết ---
  const openProductDetail = (product) => {
    setSelectedProduct(product);
    setDetailImage(product.image);
    setSelectedSize(null);
    window.scrollTo(0, 0);
  };

  const closeProductDetail = () => {
    setSelectedProduct(null);
    window.scrollTo(0, 0);
  };

  // --- Logic Giỏ Hàng ---
  const addToCart = (product, size = null) => {
    // Nếu là giày mà đang ở trang chi tiết chưa chọn size
    if (product.category === 'giay' && !size && selectedProduct?.id === product.id) {
      showToast('Vui lòng chọn kích thước trước khi thêm!');
      return;
    }

    setCart((prevCart) => {
      const existingItem = prevCart.find(item => item.id === product.id && item.size === size);
      if (existingItem) {
        return prevCart.map(item => 
          (item.id === product.id && item.size === size) ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { ...product, quantity: 1, size: size }];
    });
    
    let msg = `Đã thêm ${product.name} vào giỏ!`;
    if (size) msg = `Đã thêm ${product.name} (Size ${size}) vào giỏ!`;
    showToast(msg);
  };

  const updateQuantity = (productId, size, delta) => {
    setCart((prevCart) => 
      prevCart.map(item => {
        if (item.id === productId && item.size === size) {
          const newQuantity = item.quantity + delta;
          return newQuantity > 0 ? { ...item, quantity: newQuantity } : item;
        }
        return item;
      }).filter(item => item.quantity > 0)
    );
  };

  const removeFromCart = (productId, size) => {
    setCart(prevCart => prevCart.filter(item => !(item.id === productId && item.size === size)));
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setIsCartOpen(false);
    showToast('Đặt hàng thành công! (Bản Demo)');
    setCart([]);
  };

  // --- Logic Yêu Thích (Wishlist) ---
  const toggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.find(item => item.id === product.id);
      if (exists) {
        showToast(`Đã xóa khỏi yêu thích`);
        return prev.filter(item => item.id !== product.id);
      } else {
        showToast(`Đã thêm vào yêu thích!`);
        return [...prev, product];
      }
    });
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // --- UI Helpers ---
  const showToast = (message) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ show: true, message });
    toastTimeoutRef.current = setTimeout(() => {
      setToast({ show: false, message: '' });
    }, 3000);
  };

  const scrollToSection = (id) => {
    setIsMobileMenuOpen(false);
    setSelectedProduct(null); // Về trang chủ nếu đang ở detail
    setTimeout(() => {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  // Các size mẫu cho Giày
  const availableSizes = ['40', '41', '42', '43'];

  return (
    <div className="font-sans text-zinc-900 bg-[#f5f5fa] min-h-screen overflow-x-hidden">
      {/* --- Header Kiểu Tiki (Trắng Sáng) --- */}
      <header className={`fixed top-0 w-full z-50 transition-all duration-300 ${isScrolled ? 'bg-white/95 backdrop-blur-md shadow-md' : 'bg-white shadow-sm'}`}>
        
        {/* Top Banner */}
        <div className="bg-[#f0f8f1] border-b border-[#e5f2e8] text-[#00ab56] text-center py-1.5 text-[13px] font-medium hidden sm:block">
          Freeship đơn từ 45k, giảm nhiều hơn cùng <span className="font-bold italic uppercase">FREESHIP XTRA</span>
        </div>

        {/* Main Header */}
        <div className="py-3 sm:py-4">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-start md:items-center justify-between gap-4 md:gap-8">
              
              {/* Logo */}
              <div className="flex items-center justify-center shrink-0">
                <button onClick={closeProductDetail} className="hover:opacity-80 transition-opacity focus:outline-none">
                  <img src="https://img.logoipsum.com/296.svg" alt="Logo" className="h-8 sm:h-10" />
                </button>
              </div>

              {/* Thanh Tìm Kiếm & Từ khóa (Desktop) */}
              <div className="flex-1 hidden md:flex flex-col gap-1.5">
                <div className="flex items-center w-full bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:border-[#00ab56] transition-colors">
                  <div className="pl-3 pr-2 text-gray-500"><Search size={20} /></div>
                  <input type="text" placeholder="Giày nữ cao cấp bao xịn..." className="flex-1 py-2.5 bg-transparent outline-none text-sm text-gray-900 placeholder-gray-500" />
                  <div className="h-6 w-px bg-gray-300 mx-1"></div>
                  <button className="px-5 py-2.5 text-[#00ab56] font-medium hover:bg-[#00ab56]/10 transition-colors">Tìm kiếm</button>
                </div>
                <div className="flex gap-3.5 text-[13px] text-gray-500">
                  <button onClick={() => scrollToSection('products')} className="hover:text-[#00ab56] transition-colors">giày thể thao</button>
                  <button onClick={() => scrollToSection('products')} className="hover:text-[#00ab56] transition-colors">túi xách da</button>
                  <button onClick={() => scrollToSection('products')} className="hover:text-[#00ab56] transition-colors">ví nữ</button>
                  <button onClick={() => scrollToSection('products')} className="hover:text-[#00ab56] transition-colors">balo thời trang</button>
                </div>
              </div>

              {/* Actions (Tài khoản, Giỏ hàng) */}
              <div className="shrink-0 flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-5 text-gray-600 text-sm font-medium">
                  <button onClick={closeProductDetail} className="hidden lg:flex items-center gap-1 hover:text-[#00ab56] transition-colors">
                    <Home size={22} strokeWidth={1.5} /> Trang chủ
                  </button>
                  <button className="hidden lg:flex items-center gap-1 hover:text-[#00ab56] transition-colors">
                    <User size={22} strokeWidth={1.5} /> Tài khoản
                  </button>
                  <div className="hidden lg:block w-px h-6 bg-gray-300"></div>
                  
                  {/* Icon Wishlist */}
                  <button 
                    className="relative text-[#00ab56] hover:opacity-80 transition-opacity flex items-center gap-1"
                    onClick={() => setIsWishlistOpen(true)}
                  >
                    <Heart size={26} strokeWidth={1.5} />
                    {wishlist.length > 0 && (
                      <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-white">
                        {wishlist.length}
                      </span>
                    )}
                  </button>

                  {/* Icon Giỏ hàng */}
                  <button 
                    className="relative text-[#00ab56] hover:opacity-80 transition-opacity flex items-center gap-1"
                    onClick={() => setIsCartOpen(true)}
                  >
                    <ShoppingCart size={26} strokeWidth={1.5} />
                    {cartCount > 0 && (
                      <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-white">
                        {cartCount}
                      </span>
                    )}
                  </button>
                </div>
                
                <div className="hidden lg:flex items-center gap-1 text-[13px] text-gray-500">
                  <MapPin size={14} /> Giao đến: <span className="text-gray-900 underline cursor-pointer truncate max-w-[200px]" title={userLocation}>{userLocation}</span>
                </div>
              </div>
            </div>

            {/* Thanh tìm kiếm trên Mobile */}
            <div className="md:hidden mt-4 flex items-center w-full bg-white border border-[#00ab56] rounded-lg overflow-hidden transition-colors">
              <div className="pl-3 pr-2 text-gray-500"><Search size={18} /></div>
              <input type="text" placeholder="Tìm kiếm sản phẩm..." className="flex-1 py-2 bg-transparent outline-none text-sm text-gray-900 placeholder-gray-500" />
              <button className="px-4 py-2 bg-[#00ab56] text-white font-medium text-sm hover:bg-[#008a45] transition-colors">Tìm</button>
            </div>
          </div>
        </div>

        {/* Thanh Cam Kết (Commitments) */}
        <div className="bg-[#f5f5fa] border-t border-gray-100 py-2 hidden lg:block">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 text-[13px]">
            <span className="font-bold text-[#00ab56] uppercase tracking-wide">Cam kết</span>
            <div className="flex items-center gap-4 text-gray-700">
              <span className="flex items-center gap-1"><ShieldCheck size={16} className="text-[#00ab56]" /> 100% hàng thật</span>
              <div className="w-px h-3 bg-gray-300"></div>
              <span className="flex items-center gap-1"><Truck size={16} className="text-[#00ab56]" /> Freeship mọi đơn</span>
              <div className="w-px h-3 bg-gray-300"></div>
              <span className="flex items-center gap-1"><RotateCcw size={16} className="text-[#00ab56]" /> Hoàn 200% nếu hàng giả</span>
              <div className="w-px h-3 bg-gray-300"></div>
              <span className="flex items-center gap-1"><RotateCcw size={16} className="text-[#00ab56]" /> 30 ngày đổi trả</span>
              <div className="w-px h-3 bg-gray-300"></div>
              <span className="flex items-center gap-1"><Clock size={16} className="text-[#00ab56]" /> Giao nhanh 2h</span>
              <div className="w-px h-3 bg-gray-300"></div>
              <span className="flex items-center gap-1"><Tag size={16} className="text-[#00ab56]" /> Giá siêu rẻ</span>
            </div>
          </div>
        </div>
      </header>

      {/* --- Nội dung chính --- */}
      <main className="pt-[140px] md:pt-[150px] lg:pt-[176px] pb-16">
        
        {/* NẾU ĐANG CHỌN SẢN PHẨM -> HIỂN THỊ TRANG CHI TIẾT */}
        {selectedProduct ? (
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-6">
            
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
              <button onClick={closeProductDetail} className="hover:text-[#00ab56]">Trang chủ</button>
              <span>/</span>
              <span className="capitalize">{DISPLAY_CATEGORIES.find(c => c.id === selectedProduct.category)?.title || selectedProduct.category}</span>
              <span>/</span>
              <span className="text-gray-900 font-medium truncate">{selectedProduct.name}</span>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
              <div className="flex flex-col md:flex-row gap-10">
                
                {/* TRÁI: Khu vực Hình ảnh */}
                <div className="w-full md:w-5/12 flex flex-col gap-4">
                  {/* Ảnh chính */}
                  <div className="relative w-full aspect-[4/3] rounded-2xl border border-gray-200 overflow-hidden bg-white flex items-center justify-center p-4">
                    <img 
                      src={detailImage} 
                      alt={selectedProduct.name} 
                      className="w-full h-full object-contain"
                    />
                    <button 
                      onClick={() => toggleWishlist(selectedProduct)}
                      className="absolute bottom-4 right-4 bg-white/80 p-2 rounded-full hover:bg-white transition-colors"
                    >
                      <Heart size={24} className={wishlist.some(w => w.id === selectedProduct.id) ? "fill-red-500 text-red-500" : "text-gray-400"} />
                    </button>
                  </div>
                  
                  {/* Thumbnails (Tạo 4 ảnh ảo để giống thiết kế) */}
                  <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                    {[selectedProduct.image, selectedProduct.image, selectedProduct.image, selectedProduct.image].map((img, idx) => (
                      <div 
                        key={idx} 
                        onClick={() => setDetailImage(img)}
                        className={`w-20 h-20 shrink-0 border-2 rounded-xl p-1 cursor-pointer transition-colors flex items-center justify-center bg-white ${detailImage === img && idx === 0 ? 'border-blue-500' : 'border-gray-200 hover:border-gray-300'}`}
                      >
                        <img src={img} alt="thumb" className="w-full h-full object-contain" />
                      </div>
                    ))}
                  </div>

                  {/* Nút thả tim bên dưới */}
                  <button 
                    onClick={() => toggleWishlist(selectedProduct)}
                    className="flex items-center gap-2 text-gray-700 hover:text-red-500 font-medium mt-2 w-fit transition-colors"
                  >
                    <Heart size={20} className={wishlist.some(w => w.id === selectedProduct.id) ? "fill-red-500 text-red-500" : ""} /> Thêm
                  </button>
                </div>

                {/* PHẢI: Thông tin và Hành động */}
                <div className="w-full md:w-7/12 flex flex-col">
                  <div className="text-blue-600 text-sm font-medium mb-2">{selectedProduct.brand}</div>
                  <h1 className="text-2xl md:text-3xl font-medium text-gray-900 mb-4 leading-snug">
                    {selectedProduct.name}
                  </h1>
                  <div className="text-3xl font-bold text-gray-900 mb-6 flex items-start">
                    {formatVND(selectedProduct.price).replace('₫', '')}
                    <span className="text-lg ml-1 underline underline-offset-4 decoration-2">đ</span>
                  </div>

                  {/* Kích thước (Chỉ hiện nếu là Giày) */}
                  {selectedProduct.category === 'giay' && (
                    <div className="mb-6">
                      <div className="text-sm text-gray-700 mb-3 font-medium">Kích thước</div>
                      <div className="flex flex-wrap gap-3">
                        {availableSizes.map(size => (
                          <button 
                            key={size}
                            onClick={() => setSelectedSize(size)}
                            className={`w-12 h-10 rounded-lg border flex items-center justify-center text-sm font-medium transition-all ${
                              selectedSize === size 
                                ? 'border-[#00ab56] text-[#00ab56] bg-green-50' 
                                : 'border-gray-300 text-gray-700 hover:border-[#00ab56] hover:text-[#00ab56]'
                            }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Hộp Contact Hotline */}
                  <div className="border-2 border-dashed border-gray-300 rounded-2xl p-5 mb-8 flex gap-5 items-start bg-[#f9fafb]">
                    <div className="mt-1">
                      <Phone size={40} className="text-indigo-700 fill-indigo-700" />
                    </div>
                    <div className="flex flex-col gap-1.5 text-[15px] text-gray-800">
                      <div className="font-bold text-gray-900 mb-1">Gọi ngay Hotline để có giá tốt nhất</div>
                      <div>HN: <span className="font-bold text-indigo-700">0984918486</span> Địa chỉ: 72 Tây Sơn</div>
                      <div>HCM: <span className="font-bold text-indigo-700">0786665444</span> Địa chỉ: 561 Nguyễn Đình Chiểu Q.3</div>
                      <div>CSKH: <span className="font-bold text-indigo-700">0785499555</span> Hỗ trợ 24/7</div>
                      <div className="text-sm italic text-gray-500 mt-1">Tổng đài hoạt động từ 10h00 - 22h00 mỗi ngày</div>
                    </div>
                  </div>

                  {/* Các nút Hành động */}
                  <div className="space-y-4">
                    {/* Primary Add to Cart Button */}
                    <button 
                      onClick={() => addToCart(selectedProduct, selectedSize)}
                      className="group relative w-full bg-gradient-to-r from-[#d68f60] to-[#c48154] hover:from-[#c48154] hover:to-[#b37448] text-white font-bold py-4 px-6 rounded-xl uppercase tracking-wide transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <div className="relative flex items-center justify-center gap-3">
                        <ShoppingCart size={20} className="group-hover:scale-110 transition-transform duration-300" />
                        <span className="text-base">Thêm Vào Giỏ Hàng</span>
                      </div>
                    </button>
                    
                    {/* Secondary Action Buttons */}
                    <div className="flex justify-center">
                      <button 
                        onClick={() => {
                          // Validate size selection for shoes
                          if (selectedProduct.category === 'giay' && !selectedSize) {
                            showToast('Vui lòng chọn kích thước trước khi mua!');
                            return;
                          }
                          // Add to cart and navigate to checkout
                          addToCart(selectedProduct, selectedSize);
                          handleCheckout();
                        }}
                        className="group relative bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3.5 px-6 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <div className="relative flex items-center justify-center gap-2">
                          <Zap size={18} className="group-hover:scale-110 transition-transform duration-300" />
                          <span className="text-sm">Mua Ngay</span>
                        </div>
                      </button>
                    </div>

                    {/* Additional Info */}
                    <div className="flex items-center justify-center gap-4 text-xs text-gray-500 pt-2 border-t border-gray-100">
                      <div className="flex items-center gap-1">
                        <Truck size={14} />
                        <span>Giao hàng tận nơi</span>
                      </div>
                      <div className="w-px h-3 bg-gray-300"></div>
                      <div className="flex items-center gap-1">
                        <ShieldCheck size={14} />
                        <span>Bảo hành chính hãng</span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* --- Mô Tả Sản Phẩm --- */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8 mt-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Mô Tả Sản Phẩm</h2>
              <div className="text-gray-700 leading-relaxed space-y-4 text-[15px]">
                <p>Sản phẩm <strong>{selectedProduct.name}</strong> đến từ thương hiệu <strong>{selectedProduct.brand}</strong> mang đến sự kết hợp hoàn hảo giữa phong cách hiện đại và chất lượng vượt trội. Được chăm chút tỉ mỉ từ khâu chọn vật liệu đến từng đường kim mũi chỉ, đây chắc chắn là món đồ không thể thiếu trong bộ sưu tập của bạn.</p>
                <p>Thiết kế tinh tế với các đường nét sắc sảo, phù hợp cho nhiều dịp khác nhau từ đi làm, dạo phố đến các buổi tiệc quan trọng. Không chỉ mang lại vẻ ngoài cuốn hút, sản phẩm còn tối ưu hóa sự thoải mái tối đa cho người sử dụng trong suốt cả ngày dài.</p>
                <ul className="list-disc pl-5 mt-4 space-y-2">
                  <li><strong>Chất liệu:</strong> Lựa chọn từ những nguồn nguyên liệu cao cấp, đảm bảo độ bền bỉ.</li>
                  <li><strong>Kiểu dáng:</strong> Sang trọng, dễ dàng phối hợp với nhiều loại trang phục khác nhau.</li>
                  <li><strong>Bảo hành:</strong> Cam kết hàng chính hãng, hỗ trợ đổi trả trong vòng 30 ngày theo chính sách.</li>
                  <li><strong>Xuất xứ:</strong> Nhập khẩu nguyên chiếc.</li>
                </ul>
              </div>
            </div>

            {/* --- Sản Phẩm Liên Quan --- */}
            <div className="mt-10 mb-8">
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-6">Sản Phẩm Tương Tự</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {PRODUCTS
                  .filter(p => p.category === selectedProduct.category && p.id !== selectedProduct.id)
                  .slice(0, 6)
                  .map(product => (
                    <div 
                      key={product.id} 
                      className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg border border-gray-100 transition-all duration-300 hover:-translate-y-1 flex flex-col cursor-pointer"
                      onClick={() => openProductDetail(product)}
                    >
                      <div className="relative aspect-square bg-gray-50 overflow-hidden">
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleWishlist(product); }}
                          className="absolute top-2 right-2 z-20 p-1.5 bg-white/50 hover:bg-white backdrop-blur-md shadow-sm rounded-full text-zinc-400 hover:text-red-500 transition-all"
                          aria-label="Yêu thích"
                        >
                          <Heart size={16} className={wishlist.some(w => w.id === product.id) ? "fill-red-500 text-red-500" : ""} />
                        </button>
                        <img 
                          src={product.image} 
                          alt={product.name} 
                          className="w-full h-full object-cover mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-2 translate-y-full group-hover:translate-y-0 transition-transform duration-300 hidden md:block">
                          <button 
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              if(product.category === 'giay') openProductDetail(product);
                              else addToCart(product); 
                            }}
                            className="w-full bg-white/95 backdrop-blur text-zinc-900 py-2 rounded-lg text-xs font-semibold shadow-lg flex items-center justify-center gap-1.5 hover:bg-[#00ab56] hover:text-white transition-colors"
                          >
                            <ShoppingBag size={14} /> Thêm
                          </button>
                        </div>
                      </div>
                      
                      <div className="p-3 flex flex-col flex-grow">
                        <p className="text-[#00ab56] text-[10px] font-bold uppercase tracking-wider mb-1">
                          {product.brand}
                        </p>
                        <h3 className="text-sm font-medium text-zinc-900 mb-2 line-clamp-2 leading-snug">
                          {product.name}
                        </h3>
                        <div className="mt-auto flex items-center justify-between">
                          <p className="text-base font-bold text-[#00ab56]">
                            {formatVND(product.price)}
                          </p>
                          <button 
                            onClick={(e) => { 
                              e.stopPropagation();
                              if(product.category === 'giay') openProductDetail(product);
                              else addToCart(product); 
                            }}
                            className="md:hidden w-7 h-7 rounded-full bg-[#00ab56]/10 flex items-center justify-center text-[#00ab56] hover:bg-[#00ab56] hover:text-white transition-colors shrink-0"
                            aria-label="Thêm vào giỏ"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        ) : (
          /* --- NẾU KHÔNG CHỌN SẢN PHẨM -> HIỂN THỊ TRANG CHỦ --- */
          <>
            {/* Hero Slider */}
            <section 
              className="relative h-[400px] md:h-[550px] w-full overflow-hidden group bg-zinc-100 mb-8"
              onMouseEnter={() => setIsAutoPlaying(false)}
              onMouseLeave={() => setIsAutoPlaying(true)}
            >
              <div 
                className="flex h-full transition-transform duration-700 ease-out"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {SLIDES.map((slide, index) => (
                  <div key={slide.id} className="min-w-full h-full relative">
                    <img 
                      src={slide.image} 
                      alt={`Slide ${index + 1}`} 
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent mix-blend-multiply" />
                    
                    <div className="absolute inset-0 flex items-center">
                      <div className={`w-full max-w-7xl mx-auto px-6 md:px-12 text-white transition-all duration-1000 delay-300 transform ${currentSlide === index ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
                        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 whitespace-pre-line leading-tight">
                          {slide.title}
                        </h2>
                        <p className="text-lg text-zinc-200 max-w-lg mb-8 font-light">
                          {slide.subtitle}
                        </p>
                        <button 
                          onClick={() => scrollToSection('products')}
                          className="bg-[#00ab56] hover:bg-[#008a45] text-white px-8 py-3.5 rounded-full font-semibold tracking-wide transition-all hover:-translate-y-1 shadow-lg hover:shadow-[#00ab56]/30"
                        >
                          {slide.cta}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Điều khiển Slider */}
              <button 
                onClick={prevSlide}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-white/40 hover:scale-110 transition-all focus:outline-none"
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                onClick={nextSlide}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-white/40 hover:scale-110 transition-all focus:outline-none"
              >
                <ChevronRight size={20} />
              </button>

              {/* Slider Dots */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex space-x-3">
                {SLIDES.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentSlide(index)}
                    className={`transition-all duration-300 rounded-full ${
                      currentSlide === index 
                        ? 'w-8 h-2.5 bg-[#00ab56]' 
                        : 'w-2.5 h-2.5 bg-white/50 hover:bg-white/80'
                    }`}
                    aria-label={`Chuyển đến slide ${index + 1}`}
                  />
                ))}
              </div>
            </section>

            {/* HIỂN THỊ SẢN PHẨM THEO TỪNG KHỐI DANH MỤC */}
            <div id="products" className="max-w-[1600px] mx-auto px-2 sm:px-4 lg:px-6 space-y-8 pb-16">
              {DISPLAY_CATEGORIES.map(category => (
                <section key={category.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-5 pb-3 border-b border-gray-100">
                    <h2 className="text-xl md:text-2xl font-bold text-gray-900">{category.title}</h2>
                    <a href="#" className="text-[#00ab56] hover:underline text-sm font-semibold flex items-center gap-1">
                      Xem tất cả <ChevronRight size={16} />
                    </a>
                  </div>

                  {/* Grid Sản phẩm (Responsive) */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                    {PRODUCTS.filter(p => p.category === category.id).slice(0, 12).map(product => (
                      <div 
                        key={product.id} 
                        className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg border border-gray-100 transition-all duration-300 hover:-translate-y-1 flex flex-col cursor-pointer"
                        onClick={() => openProductDetail(product)}
                      >
                        <div className="relative aspect-square bg-gray-50 overflow-hidden">
                          {/* Nút thả tim */}
                          <button 
                            onClick={(e) => { e.stopPropagation(); toggleWishlist(product); }}
                            className="absolute top-2 right-2 z-20 p-1.5 bg-white/50 hover:bg-white backdrop-blur-md shadow-sm rounded-full text-zinc-400 hover:text-red-500 transition-all"
                            aria-label="Yêu thích"
                          >
                            <Heart size={16} className={wishlist.some(w => w.id === product.id) ? "fill-red-500 text-red-500" : ""} />
                          </button>
                          <img 
                            src={product.image} 
                            alt={product.name} 
                            className="w-full h-full object-cover mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
                          />
                          {/* Nút thêm nhanh (desktop) */}
                          <div className="absolute inset-x-0 bottom-0 p-2 translate-y-full group-hover:translate-y-0 transition-transform duration-300 hidden md:block">
                            <button 
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                if(product.category === 'giay') openProductDetail(product); // Yêu cầu vào trang detail chọn size
                                else addToCart(product); 
                              }}
                              className="w-full bg-white/95 backdrop-blur text-zinc-900 py-2 rounded-lg text-xs font-semibold shadow-lg flex items-center justify-center gap-1.5 hover:bg-[#00ab56] hover:text-white transition-colors"
                            >
                              <ShoppingBag size={14} /> Thêm
                            </button>
                          </div>
                        </div>
                        
                        <div className="p-3 flex flex-col flex-grow">
                          <p className="text-[#00ab56] text-[10px] font-bold uppercase tracking-wider mb-1">
                            {product.brand}
                          </p>
                          <h3 className="text-sm font-medium text-zinc-900 mb-2 line-clamp-2 leading-snug">
                            {product.name}
                          </h3>
                          <div className="mt-auto flex items-center justify-between">
                            <p className="text-base font-bold text-[#00ab56]">
                              {formatVND(product.price)}
                            </p>
                            {/* Nút thêm (mobile) */}
                            <button 
                              onClick={(e) => { 
                                e.stopPropagation();
                                if(product.category === 'giay') openProductDetail(product);
                                else addToCart(product); 
                              }}
                              className="md:hidden w-7 h-7 rounded-full bg-[#00ab56]/10 flex items-center justify-center text-[#00ab56] hover:bg-[#00ab56] hover:text-white transition-colors shrink-0"
                              aria-label="Thêm vào giỏ"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* Phần Tiện Ích (Features) */}
            <section className="bg-white py-16 border-y border-zinc-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                  {[
                    { icon: Truck, title: "Giao Hàng Miễn Phí", desc: "Cho mọi đơn hàng trên 5.000.000đ" },
                    { icon: ShieldCheck, title: "Thanh Toán An Toàn", desc: "Bảo mật thông tin tuyệt đối 100%" },
                    { icon: Gem, title: "Chất Liệu Cao Cấp", desc: "Sử dụng da thật nguyên bản 100%" },
                    { icon: Clock, title: "Hỗ Trợ 24/7", desc: "Luôn sẵn sàng phục vụ bạn mọi lúc" }
                  ].map((feature, idx) => (
                    <div key={idx} className="flex flex-col items-center text-center p-6 bg-[#f5f5fa] rounded-2xl shadow-sm border border-zinc-100 hover:-translate-y-1 transition-transform duration-300">
                      <div className="w-14 h-14 bg-white text-[#00ab56] rounded-full flex items-center justify-center mb-4 shadow-sm">
                        <feature.icon size={26} strokeWidth={1.5} />
                      </div>
                      <h4 className="text-lg font-bold text-gray-900 mb-2">{feature.title}</h4>
                      <p className="text-gray-500 text-sm leading-relaxed">{feature.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Phần Giới Thiệu (About) */}
            <section id="about" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden bg-[#f5f5fa]">
              <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
                <div className="w-full lg:w-1/2 relative">
                  <div className="aspect-[4/3] sm:aspect-square lg:aspect-[4/5] rounded-3xl overflow-hidden relative z-10 shadow-2xl">
                    <img
                      src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=800&q=80"
                      alt="Sự thủ công tinh tế"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                    />
                  </div>
                  <div className="absolute -bottom-8 -right-8 w-64 h-64 bg-[#00ab56] rounded-full mix-blend-multiply filter blur-3xl opacity-30 hidden md:block"></div>
                  <div className="absolute -top-8 -left-8 w-48 h-48 bg-zinc-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 hidden md:block"></div>
                </div>
                
                <div className="w-full lg:w-1/2 space-y-6">
                  <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">Di Sản Của TongStore</h2>
                  <div className="h-1 w-16 bg-[#00ab56] rounded-full"></div>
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

            {/* Đăng Ký Nhận Tin (Newsletter) */}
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
                    showToast('Chào mừng bạn đến với TongStore!'); 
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
        )}
      </main>

      {/* --- Footer --- */}
      <footer className="bg-white border-t border-gray-200 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-12 text-sm">
            
            <div className="space-y-4">
              <button onClick={closeProductDetail} className="inline-block hover:opacity-80 transition-opacity mb-2">
                <img src="https://img.logoipsum.com/296.svg" alt="Logo" className="h-8" />
              </button>
              <p className="text-gray-500 leading-relaxed max-w-xs">
                Giày và túi xách cao cấp, được chế tác tỉ mỉ với thiết kế vượt thời gian.
              </p>
            </div>

            <div>
              <h4 className="text-base font-bold text-gray-900 mb-4">Cửa hàng</h4>
              <ul className="space-y-3 text-gray-500">
                <li><button onClick={() => scrollToSection('products')} className="hover:text-[#00ab56] transition-colors">Tất cả sản phẩm</button></li>
                <li><button onClick={() => scrollToSection('products')} className="hover:text-[#00ab56] transition-colors">Giày</button></li>
                <li><button onClick={() => scrollToSection('products')} className="hover:text-[#00ab56] transition-colors">Túi xách</button></li>
              </ul>
            </div>

            <div>
              <h4 className="text-base font-bold text-gray-900 mb-4" id="contact">Hỗ trợ</h4>
              <ul className="space-y-3 text-gray-500">
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Liên hệ</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Thông tin giao hàng</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Chính sách đổi trả</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Câu hỏi thường gặp</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-base font-bold text-gray-900 mb-4">Công ty</h4>
              <ul className="space-y-3 text-gray-500">
                <li><button onClick={() => scrollToSection('about')} className="hover:text-[#00ab56] transition-colors">Về chúng tôi</button></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Tuyển dụng</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Chính sách bảo mật</a></li>
                <li><a href="#" className="hover:text-[#00ab56] transition-colors">Điều khoản dịch vụ</a></li>
              </ul>
            </div>

          </div>
          
          <div className="border-t border-gray-200 pt-8 text-center text-gray-500 text-[13px] flex flex-col sm:flex-row justify-between items-center gap-4">
            <p>&copy; {new Date().getFullYear()} TongStore. Bản quyền thuộc về TongStore.</p>
            <div className="flex space-x-4">
              <a href="#" className="hover:text-[#00ab56] transition-colors">Instagram</a>
              <a href="#" className="hover:text-[#00ab56] transition-colors">Twitter</a>
              <a href="#" className="hover:text-[#00ab56] transition-colors">Facebook</a>
            </div>
          </div>
        </div>
      </footer>

      {/* --- Cửa sổ Yêu Thích (Wishlist Drawer) --- */}
      <div 
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity duration-300 ${isWishlistOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
        onClick={() => setIsWishlistOpen(false)}
      />

      <div 
        className={`fixed inset-y-0 right-0 z-50 w-full md:w-[450px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${isWishlistOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold flex items-center gap-2">
            Yêu Thích <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-sm">{wishlist.length}</span>
          </h2>
          <button 
            onClick={() => setIsWishlistOpen(false)}
            className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-[#f5f5fa]">
          {wishlist.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
              <Heart size={64} strokeWidth={1} className="text-gray-300" />
              <p className="text-lg font-medium">Chưa có sản phẩm yêu thích</p>
              <button 
                onClick={() => {
                  setIsWishlistOpen(false);
                  closeProductDetail();
                  scrollToSection('products');
                }}
                className="mt-4 px-6 py-2 bg-[#00ab56] text-white rounded-full hover:bg-[#008a45] transition-colors"
              >
                Khám phá ngay
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {wishlist.map((item) => (
                <div key={item.id} className="flex gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm cursor-pointer" onClick={() => {openProductDetail(item); setIsWishlistOpen(false)}}>
                  <div className="w-20 h-20 bg-gray-50 rounded-lg overflow-hidden shrink-0 relative">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover mix-blend-multiply" />
                  </div>
                  <div className="flex flex-col flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-semibold text-gray-900 leading-tight pr-4 text-sm">{item.name}</h4>
                      <button 
                        onClick={(e) => { e.stopPropagation(); toggleWishlist(item); }}
                        className="text-red-400 hover:text-red-600 p-1"
                        aria-label="Xóa khỏi yêu thích"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="text-[#00ab56] text-sm font-bold mb-3">{formatVND(item.price)}</p>
                    
                    <div className="mt-auto">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if(item.category === 'giay') {
                             openProductDetail(item);
                             setIsWishlistOpen(false);
                          } else {
                             addToCart(item);
                             toggleWishlist(item); 
                          }
                        }}
                        className="w-full py-2 bg-[#f5f5fa] text-[#00ab56] rounded-lg text-sm font-semibold hover:bg-[#00ab56] hover:text-white transition-colors flex items-center justify-center gap-2"
                      >
                        <ShoppingBag size={16} /> {item.category === 'giay' ? 'Thêm Giỏ Hàng' : 'Thêm vào giỏ'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* --- Cửa sổ Giỏ Hàng (Sidebar Drawer) --- */}
      <div 
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity duration-300 ${isCartOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
        onClick={() => setIsCartOpen(false)}
      />

      <div 
        className={`fixed inset-y-0 right-0 z-50 w-full md:w-[450px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${isCartOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold flex items-center gap-2">
            Giỏ Hàng <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-sm">{cartCount}</span>
          </h2>
          <button 
            onClick={() => setIsCartOpen(false)}
            className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-[#f5f5fa]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
              <ShoppingBag size={64} strokeWidth={1} className="text-gray-300" />
              <p className="text-lg font-medium">Giỏ hàng của bạn đang trống</p>
              <button 
                onClick={() => {
                  setIsCartOpen(false);
                  closeProductDetail();
                  scrollToSection('products');
                }}
                className="mt-4 px-6 py-2 bg-[#00ab56] text-white rounded-full hover:bg-[#008a45] transition-colors"
              >
                Bắt đầu mua sắm
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={`${item.id}-${item.size}`} className="flex gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                  <div className="w-20 h-20 bg-gray-50 rounded-lg overflow-hidden shrink-0">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover mix-blend-multiply" />
                  </div>
                  <div className="flex flex-col flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <div>
                         <h4 className="font-semibold text-gray-900 leading-tight pr-4 text-sm">{item.name}</h4>
                         {item.size && <span className="text-xs text-gray-500 mt-0.5 block">Size: {item.size}</span>}
                      </div>
                      <button 
                        onClick={() => removeFromCart(item.id, item.size)}
                        className="text-red-400 hover:text-red-600 p-1"
                        aria-label="Xóa sản phẩm"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="text-[#00ab56] text-sm font-bold mb-3">{formatVND(item.price)}</p>
                    
                    <div className="mt-auto flex items-center gap-3">
                      <div className="flex items-center border border-gray-200 rounded-lg bg-gray-50">
                        <button 
                          onClick={() => updateQuantity(item.id, item.size, -1)}
                          className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-white rounded-l-lg"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.id, item.size, 1)}
                          className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-white rounded-r-lg"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-gray-100 p-6 bg-white shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
            <div className="flex justify-between items-center mb-6">
              <span className="text-gray-600 font-medium">Tạm tính</span>
              <span className="text-2xl font-bold text-gray-900">{formatVND(cartTotal)}</span>
            </div>
            <p className="text-sm text-gray-500 mb-6 text-center">Phí vận chuyển và thuế sẽ được tính khi thanh toán.</p>
            <button 
              onClick={handleCheckout}
              className="w-full bg-[#00ab56] hover:bg-[#008a45] text-white py-4 rounded-xl font-bold text-lg shadow-md transition-all hover:-translate-y-0.5"
            >
              Thanh toán
            </button>
          </div>
        )}
      </div>

      {/* --- Thông báo Toast --- */}
      <div 
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 bg-gray-900 text-white px-6 py-4 rounded-full shadow-2xl transition-all duration-300 transform ${toast.show ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0 pointer-events-none'}`}
      >
        <CheckCircle2 size={20} className="text-emerald-400" />
        <span className="font-medium">{toast.message}</span>
      </div>

    </div>
  );
}