'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Heart, Phone, Mail, MapPin, Minus, Plus, ShoppingCart, Zap, X, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { formatVND } from '@/lib/formatters';

import ProductCard    from '@/components/ProductCard';
import StoreShell     from '@/components/StoreShell';

import { apiClient, resolveProductId, normalizeStoreProduct } from '@/lib/api';
import { isShoesCategory, needsVariantPick } from '@/lib/constants';
import { getProductPath } from '@/lib/productPath';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';

function normalizeRelatedList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.products)) return payload.products;
  if (Array.isArray(payload?.data))     return payload.data;
  if (Array.isArray(payload?.items))    return payload.items;
  if (Array.isArray(payload?.results))  return payload.results;
  return [];
}

/** CKEditor and other WYSIWYG fields store HTML; plain text uses line breaks only. */
function descriptionLooksLikeHtml(raw) {
  const s = String(raw ?? '').trim();
  if (s.length < 2) return false;
  return /<[a-z][\s\S]*>/i.test(s);
}

/** CKEditor and other WYSIWYG fields store HTML; plain text has no tags. */
function looksLikeRichHtml(value) {
  const s = String(value ?? '').trim();
  if (!s) return false;
  return /<[a-z][\s\S]*>/i.test(s);
}

function isVideoUrl(url) {
  return /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(String(url || ''));
}

/** Xem ảnh toàn màn hình: nút/phím ←→, vuốt trên mobile, bấm nền hoặc Esc để đóng. */
function ImageLightbox({ urls, index, alt, onChange, onClose }) {
  const [touchX, setTouchX] = useState(null);
  const count = urls.length;
  const url = urls[index];
  const go = (delta) => onChange((index + delta + count) % count);

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center select-none"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX == null || count < 2) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        setTouchX(null);
      }}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
        aria-label="Đóng"
      >
        <X size={28}/>
      </button>

      {count > 1 && (
        <span className="absolute top-5 left-1/2 -translate-x-1/2 text-white/80 text-sm">
          {index + 1} / {count}
        </span>
      )}

      {count > 1 && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); go(-1); }}
          className="absolute left-2 md:left-6 p-2 md:p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label="Ảnh trước"
        >
          <ChevronLeft size={32}/>
        </button>
      )}

      <div className="max-w-[92vw] max-h-[88vh]" onClick={(e) => e.stopPropagation()}>
        {isVideoUrl(url) ? (
          <video key={url} src={url} controls autoPlay className="max-w-[92vw] max-h-[88vh]" />
        ) : (
          <img key={url} src={url} alt={alt} className="max-w-[92vw] max-h-[88vh] object-contain" />
        )}
      </div>

      {count > 1 && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); go(1); }}
          className="absolute right-2 md:right-6 p-2 md:p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label="Ảnh sau"
        >
          <ChevronRight size={32}/>
        </button>
      )}
    </div>
  );
}

export default function ProductDetailPage() {
  const router    = useRouter();
  const routeParams = useParams();
  const slugOrId  = routeParams?.id;

  const {
    siteSettings, cartEnabled,
    cartCount, wishlistCount,
    addToCart, updateQuantity, removeFromCart, handleCheckout,
    openCart, openWishlist, closeWishlist,
    toggleWishlist, isWishlisted,
    showToast,
  } = useStoreContext();

  const [product,        setProduct]        = useState(null);
  const [related,        setRelated]        = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);
  const [selectedUnitId, setSelectedUnitId]  = useState(null);
  const [orderQty, setOrderQty] = useState(1);
  const [activeMediaUrl, setActiveMediaUrl] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(-1); // -1 = đóng

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setRelated([]);
    setLoading(true);
    setError(null);
    setSelectedUnitId(null);
    setOrderQty(1);
    setActiveMediaUrl('');

    apiClient.getProduct(slugOrId)
      .then((prod) => {
        if (cancelled) return;
        const normalizedProduct = normalizeStoreProduct(prod);
        setProduct(normalizedProduct);
        const productId = resolveProductId(normalizedProduct);
        const mediaUrls = Array.isArray(normalizedProduct?.media)
          ? normalizedProduct.media.map((m) => m?.url).filter(Boolean)
          : [];
        setActiveMediaUrl(mediaUrls[0] || normalizedProduct?.image || '');
        return apiClient.getRelatedProducts(productId || slugOrId, 20, productId || undefined);
      })
      .then((rel) => {
        if (cancelled || !rel) return;
        const relatedList = normalizeRelatedList(rel).map(normalizeStoreProduct);
        setRelated(relatedList);
      })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [slugOrId]);

  useEffect(() => {
    setOrderQty(1);
  }, [selectedUnitId]);

  const galleryUrls = product
    ? [
        product.image,
        ...(Array.isArray(product.media) ? product.media.map((m) => m?.url) : []),
      ].filter(Boolean).filter((url, idx, arr) => arr.indexOf(url) === idx)
    : [];

  const mainImageUrl     = activeMediaUrl || galleryUrls[0] || '';
  const descriptionText  = (product?.description || '').trim();
  const descriptionIsHtml = descriptionLooksLikeHtml(descriptionText);
  const descriptionLines = descriptionText.split('\n').map((l) => l.trim()).filter(Boolean);

  const listPrice = product?.list_price ?? product?.price ?? 0;
  const sellPrice = product?.sell_price ?? product?.price ?? 0;
  const discountPct = Math.min(100, Math.max(0, product?.discount_percent ?? 0));
  const showDiscount = discountPct > 0 && listPrice > 0 && sellPrice < listPrice;

  const categorySlug = String(product?.category_slug ?? product?.category ?? '').trim().toLowerCase();
  const displayName = (product?.name ?? '').replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\s*-\s*/i, ''
  );
  const categoryLabel =
    categorySlug === 'giay' ? 'Giày Dép Thời Trang'
    : categorySlug === 'tui' ? 'Túi Xách & Balo'
    : 'Phụ Kiện & Ví';

  const {
    hotline, phone, email, address, zaloUrl, messengerUrl, facebookUrl,
  } = siteSettings || {};
  const unitStock = Array.isArray(product?.unit_stock_list) ? product.unit_stock_list : [];
  const isShoes = isShoesCategory(product);
  const pickVariant = needsVariantPick(product);
  const selectedRow = pickVariant
    ? unitStock.find((u) => u.unitId === selectedUnitId)
    : (unitStock.length === 1 ? unitStock[0] : null);
  const maxOrderQty = pickVariant
    ? (selectedRow?.quantity ?? 0)
    : unitStock.length === 1
      ? (unitStock[0]?.quantity ?? 0)
      : Math.max(0, Number(product?.stock_quantity ?? 0));

  useEffect(() => {
    if (maxOrderQty < 1) return;
    setOrderQty((q) => Math.min(Math.max(1, q), maxOrderQty));
  }, [maxOrderQty]);

  // Lightbox: Esc đóng, ←/→ chuyển ảnh, khoá cuộn trang khi mở.
  const lightboxOpen = lightboxIndex >= 0 && galleryUrls.length > 0;
  const galleryCount = galleryUrls.length;
  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(-1);
      else if (e.key === 'ArrowRight') setLightboxIndex((i) => (i + 1) % galleryCount);
      else if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i - 1 + galleryCount) % galleryCount);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen, galleryCount]);

  const openLightbox = () => {
    const idx = galleryUrls.indexOf(mainImageUrl);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const hasContactInfo = Boolean(
    String(hotline || '').trim()
      || String(phone || '').trim()
      || String(email || '').trim()
      || String(address || '').trim()
      || String(zaloUrl || '').trim()
      || String(messengerUrl || '').trim()
      || String(facebookUrl || '').trim(),
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white">
        <p className="text-red-500 mb-4">{error || 'Sản phẩm không tồn tại'}</p>
        <a href="/" className="px-6 py-2 bg-[#00ab56] text-white rounded-lg">Quay về trang chủ</a>
      </div>
    );
  }

  return (
    <StoreShell
      headerProps={{
        cartCount,
        wishlistCount,
        onCartClick: openCart,
        onWishlistClick: openWishlist,
      }}
    >
      <main className="pt-[140px] md:pt-[150px] lg:pt-[176px] pb-16 max-w-[1600px] mx-auto px-4 sm:px-6">
        {lightboxOpen && (
          <ImageLightbox
            urls={galleryUrls}
            index={lightboxIndex}
            alt={displayName}
            onChange={setLightboxIndex}
            onClose={() => setLightboxIndex(-1)}
          />
        )}
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <a href="/" className="hover:text-[#00ab56]">Trang chủ</a><span>/</span>
          <span className="capitalize">{categoryLabel}</span><span>/</span>
          <span className="text-gray-900 font-medium truncate">{displayName}</span>
        </nav>

        {/* Main Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
          <div className="flex flex-col md:flex-row gap-10">
                {/* Images */}
                <div className="w-full md:w-5/12 flex flex-col gap-4">
                  <div className="relative aspect-[4/3] rounded-2xl border border-gray-200 overflow-hidden bg-white flex items-center justify-center p-4">
                    {mainImageUrl ? (
                      <button
                        type="button"
                        onClick={openLightbox}
                        className="group w-full h-full cursor-zoom-in"
                        aria-label="Phóng to ảnh"
                      >
                        {isVideoUrl(mainImageUrl) ? (
                          <video src={mainImageUrl} className="w-full h-full object-contain pointer-events-none" muted playsInline />
                        ) : (
                          <img src={mainImageUrl} alt={displayName} className="w-full h-full object-contain"/>
                        )}
                        <span className="absolute top-4 right-4 bg-white/80 p-2 rounded-full text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity">
                          <ZoomIn size={20}/>
                        </span>
                      </button>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                        Chưa có ảnh sản phẩm
                      </div>
                    )}
                    <button onClick={() => toggleWishlist(product)} className="absolute bottom-4 right-4 bg-white/80 p-2 rounded-full hover:bg-white">
                      <Heart size={24} className={isWishlisted(product.id) ? 'fill-red-500 text-red-500' : 'text-gray-400'}/>
                    </button>
                  </div>

                  {/* Thumbnails */}
                  <div className="flex gap-3">
                    {galleryUrls.slice(0, 8).map((url, i) => (
                      <button
                        key={`${url}-${i}`}
                        type="button"
                        onClick={() => setActiveMediaUrl(url)}
                        className={`w-20 h-20 border-2 rounded-xl p-1 cursor-pointer ${
                          mainImageUrl === url ? 'border-[#00ab56]' : 'border-gray-200 hover:border-[#00ab56]'
                        }`}
                      >
                        {isVideoUrl(url) ? (
                          <video src={url} className="w-full h-full object-contain pointer-events-none" muted playsInline preload="metadata" />
                        ) : (
                          <img src={url} alt={`${displayName}-${i + 1}`} className="w-full h-full object-contain"/>
                        )}
                      </button>
                    ))}
                  </div>

                  <button onClick={() => toggleWishlist(product)} className="flex items-center gap-2 text-gray-700 hover:text-red-500 font-medium w-fit">
                    <Heart size={20} className={isWishlisted(product.id) ? 'fill-red-500 text-red-500' : ''}/>
                    {isWishlisted(product.id) ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
                  </button>
                </div>

                {/* Info */}
                <div className="w-full md:w-7/12 flex flex-col">
                  <div className="text-blue-600 text-sm font-medium mb-2">{product.brand}</div>
                  <h1 className="text-2xl md:text-3xl font-medium mb-4 leading-snug">{displayName}</h1>
                  <div className="mb-6 flex flex-col gap-2">
                    {showDiscount ? (
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="text-lg text-gray-400 line-through">
                          {formatVND(listPrice).replace('₫', '')}
                          <span className="text-base ml-0.5">đ</span>
                        </span>
                        <span className="inline-flex items-center rounded-md bg-red-50 px-2 py-0.5 text-sm font-bold text-red-600">
                          -{discountPct}%
                        </span>
                      </div>
                    ) : null}
                    <div className="text-3xl font-bold flex items-start text-[#00ab56]">
                      {formatVND(sellPrice).replace('₫', '')}
                      <span className="text-lg ml-1 underline underline-offset-4 decoration-2">đ</span>
                    </div>
                  </div>

                  {/* Tuỳ chọn đơn vị / size: nhiều SKU hoặc danh mục giày */}
                  {pickVariant && (
                    <div className="mb-6">
                      <div className="text-sm text-gray-700 mb-3 font-medium">
                        {isShoes ? 'Kích thước' : 'Phân loại'}
                      </div>
                      {unitStock.length > 0 ? (
                        <div className="flex flex-wrap gap-3">
                          {unitStock.map((row) => {
                            const disabled = row.quantity <= 0;
                            const active = selectedUnitId === row.unitId;
                            return (
                              <button
                                key={row.unitId}
                                type="button"
                                disabled={disabled}
                                onClick={() => !disabled && setSelectedUnitId(row.unitId)}
                                className={`min-w-[4.5rem] rounded-lg border px-2 py-2 flex flex-col items-center justify-center text-sm font-medium transition-all ${
                                  disabled
                                    ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                                    : active
                                      ? 'border-[#00ab56] text-[#00ab56] bg-green-50'
                                      : 'border-gray-300 text-gray-800 hover:border-[#00ab56]'
                                }`}
                              >
                                <span>{row.label}</span>
                                <span className={`text-[11px] mt-0.5 font-normal ${disabled ? 'text-gray-400' : 'text-gray-500'}`}>
                                  {disabled ? 'Hết hàng' : `Còn ${row.quantity}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          Chưa có dữ liệu tồn theo size. Vui lòng liên hệ cửa hàng hoặc cập nhật đơn vị tính trong quản trị.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Số lượng */}
                  {((pickVariant && unitStock.length > 0) || (!pickVariant && maxOrderQty > 0)) && (
                    <div className="mb-6">
                      <div className="text-sm text-gray-700 mb-3 font-medium">Số lượng</div>
                      {pickVariant && !selectedUnitId ? (
                        <p className="text-sm text-gray-500">Chọn phân loại để đặt số lượng (tối đa theo từng SKU).</p>
                      ) : maxOrderQty < 1 ? (
                        <p className="text-sm text-gray-500">Hết hàng.</p>
                      ) : (
                        <div className="inline-flex items-stretch border border-gray-200 rounded-xl bg-white shadow-sm overflow-hidden">
                          <button
                            type="button"
                            aria-label="Giảm"
                            className="px-3 py-2.5 hover:bg-gray-50 text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed"
                            disabled={orderQty <= 1}
                            onClick={() => setOrderQty((q) => Math.max(1, q - 1))}
                          >
                            <Minus size={18} strokeWidth={2} />
                          </button>
                          <span className="min-w-[3rem] flex items-center justify-center font-semibold tabular-nums text-gray-900 border-x border-gray-200 bg-gray-50/80">
                            {orderQty}
                          </span>
                          <button
                            type="button"
                            aria-label="Tăng"
                            className="px-3 py-2.5 hover:bg-gray-50 text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed"
                            disabled={orderQty >= maxOrderQty}
                            onClick={() => setOrderQty((q) => Math.min(maxOrderQty, q + 1))}
                          >
                            <Plus size={18} strokeWidth={2} />
                          </button>
                        </div>
                      )}
                      {maxOrderQty >= 1 ? (
                        <p className="text-xs text-gray-500 mt-2">Tối đa {maxOrderQty} sản phẩm theo tồn kho hiện tại.</p>
                      ) : null}
                    </div>
                  )}

                  {/* Liên hệ — từ Cài đặt / nhóm contact */}
                  <div className="border-2 border-dashed border-gray-300 rounded-2xl p-5 mb-8 flex gap-5 items-start bg-[#f9fafb]">
                    <div className="mt-1 shrink-0"><Phone size={40} className="text-indigo-700 fill-indigo-700"/></div>
                    <div className="flex flex-col gap-2 text-[15px] min-w-0">
                      <div className="font-bold text-gray-900">Liên hệ đặt hàng</div>
                      {hasContactInfo ? (
                        <>
                          {hotline ? (
                            <div>
                              Hotline:{' '}
                              <a href={`tel:${String(hotline).replace(/\s/g, '')}`} className="font-bold text-indigo-700 hover:underline">
                                {hotline}
                              </a>
                            </div>
                          ) : null}
                          {phone ? (
                            <div>
                              Điện thoại:{' '}
                              <a href={`tel:${String(phone).replace(/\s/g, '')}`} className="font-bold text-indigo-700 hover:underline">
                                {phone}
                              </a>
                            </div>
                          ) : null}
                          {email ? (
                            <div className="flex items-start gap-2">
                              <Mail size={18} className="text-gray-500 mt-0.5 shrink-0" />
                              <a href={`mailto:${email.trim()}`} className="text-indigo-700 font-medium hover:underline break-all">
                                {email}
                              </a>
                            </div>
                          ) : null}
                          {address ? (
                            <div className="flex items-start gap-2">
                              <MapPin size={18} className="text-gray-500 mt-0.5 shrink-0" />
                              <span className="text-gray-800 whitespace-pre-line">{address}</span>
                            </div>
                          ) : null}
                          {(zaloUrl || messengerUrl || facebookUrl) ? (
                            <div className="flex flex-wrap gap-3 pt-1">
                              {zaloUrl ? (
                                <a href={zaloUrl.trim()} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-indigo-700 hover:underline">
                                  Zalo
                                </a>
                              ) : null}
                              {messengerUrl ? (
                                <a href={messengerUrl.trim()} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-indigo-700 hover:underline">
                                  Messenger
                                </a>
                              ) : null}
                              {facebookUrl ? (
                                <a href={facebookUrl.trim()} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-indigo-700 hover:underline">
                                  Facebook
                                </a>
                              ) : null}
                            </div>
                          ) : null}
                        </>
                      ) : (
                        <p className="text-sm text-gray-500">
                          Chưa có thông tin liên hệ. Vui lòng cấu hình tại <span className="font-medium text-gray-700">Quản trị → Cài đặt → Liên hệ</span>.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action */}
                  <div className="space-y-4">
                    {/* Primary Add to Cart Button */}
                    {cartEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        if (pickVariant) {
                          const row = unitStock.find((u) => u.unitId === selectedUnitId);
                          if (!row || row.quantity <= 0) {
                            showToast('Vui lòng chọn phân loại còn hàng.');
                            return;
                          }
                          if (orderQty < 1 || orderQty > row.quantity) {
                            showToast('Số lượng không hợp lệ.');
                            return;
                          }
                          addToCart(product, row.label, row.unitId, row.quantity, orderQty);
                          return;
                        }
                        if (unitStock.length === 1) {
                          const row = unitStock[0];
                          if (orderQty < 1 || orderQty > row.quantity) {
                            showToast('Số lượng không hợp lệ.');
                            return;
                          }
                          addToCart(product, row.label, row.unitId, row.quantity, orderQty);
                          return;
                        }
                        if (!product.default_unit_id) {
                          showToast('Không xác định được đơn vị sản phẩm.');
                          return;
                        }
                        if (orderQty < 1 || orderQty > maxOrderQty) {
                          showToast('Số lượng không hợp lệ.');
                          return;
                        }
                        addToCart(product, null, product.default_unit_id, product.stock_quantity, orderQty);
                      }}
                      className="group relative w-full bg-gradient-to-r from-[#d68f60] to-[#c48154] hover:from-[#c48154] hover:to-[#b37448] text-white font-bold py-4 px-6 rounded-xl uppercase tracking-wide transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <div className="relative flex items-center justify-center gap-3">
                        <ShoppingCart size={20} className="group-hover:scale-110 transition-transform duration-300" />
                        <span className="text-base">Thêm Vào Giỏ Hàng</span>
                      </div>
                    </button>
                    )}

                    {/* Secondary Action Buttons */}
                    <div className={`grid gap-3 ${cartEnabled ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {cartEnabled && (
                      <button 
                        onClick={() => {
                          // Validate variant selection if needed
                          if (pickVariant && !selectedUnitId) {
                            showToast('Vui lòng chọn phân loại trước khi mua!');
                            return;
                          }
                          // Add to cart and navigate to checkout
                          const selectedVariant = pickVariant ? unitStock.find(u => u.unitId === selectedUnitId) : null;
                          addToCart({
                            ...product,
                            selectedUnit: selectedVariant,
                            quantity: orderQty
                          });
                          router.push('/thanh-toan');
                        }}
                        className="group relative bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold py-3.5 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <div className="relative flex items-center justify-center gap-2">
                          <Zap size={18} className="group-hover:scale-110 transition-transform duration-300" />
                          <span className="text-sm">Mua Ngay</span>
                        </div>
                      </button>
                      )}

                      <button className="group relative bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3.5 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 overflow-hidden">
                        <a href={`tel:${String(hotline || phone || '').replace(/\s/g, '')}`} className="block w-full h-full">
                          <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                          <div className="relative flex items-center justify-center gap-2">
                            <Phone size={18} className="group-hover:scale-110 transition-transform duration-300" />
                            <span className="text-sm">Liên Hệ</span>
                          </div>
                        </a>
                      </button>
                    </div>

                    {product?.tiktok_url && (
                      <a
                        href={product.tiktok_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex w-full items-center justify-center gap-2 rounded-lg bg-black px-4 py-3.5 font-semibold text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-gray-800 hover:shadow-lg"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="18"
                          height="18"
                          fill="currentColor"
                          aria-hidden="true"
                          className="transition-transform duration-300 group-hover:scale-110"
                        >
                          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                        </svg>
                        <span className="text-sm">Xem video trên TikTok</span>
                      </a>
                    )}

                    {/* Additional Info */}
                    <div className="flex items-center justify-center gap-4 text-xs text-gray-500 pt-2 border-t border-gray-100">
                      <div className="flex items-center gap-1">
                        <Phone size={14} />
                        <span>Giao hàng tận nơi</span>
                      </div>
                      <div className="w-px h-3 bg-gray-300"></div>
                      <div className="flex items-center gap-1">
                        <Heart size={14} />
                        <span>Bảo hành chính hãng</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Description — HTML from CKEditor vs plain text */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8 mt-6">
              <h2 className="text-xl font-bold mb-4">Mô Tả Sản Phẩm</h2>
              {descriptionIsHtml ? (
                <div
                  className="product-description-html text-gray-700 leading-relaxed text-[15px]"
                  dangerouslySetInnerHTML={{ __html: descriptionText }}
                />
              ) : descriptionLines.length > 0 ? (
                <div className="text-gray-700 leading-relaxed space-y-3 text-[15px]">
                  {descriptionLines.map((line, idx) => (
                    <p key={`${line}-${idx}`}>{line}</p>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-[15px]">
                  Sản phẩm <strong>{displayName}</strong> hiện chưa có mô tả chi tiết.
                </p>
              )}
            </div>

            {/* Related */}
            {related.length > 0 && (
              <div className="mt-10">
                <h2 className="text-xl md:text-2xl font-bold mb-6">Sản Phẩm Tương Tự</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                  {related.map((p) => (
                    <ProductCard key={p.id} product={p} isWishlisted={isWishlisted(p.id)}
                      onCardClick={() => {
                        const path = getProductPath(p);
                        if (!path) return;
                        router.push(path);
                      }}
                      onAddToCart={addToCart} onToggleWishlist={toggleWishlist}/>
                  ))}
                </div>
              </div>
            )}
      </main>
    </StoreShell>
  );
}
