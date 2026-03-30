/**
 * ProductDetailPage
 * Fetches product detail and related products from the API by product slug.
 */
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productRepository } from '../../data/repositories/ProductRepository';
import ProductDetail from '../components/ProductDetail';
import ProductCard   from '../components/ProductCard';
import { useStoreContext } from '../../contexts/StoreShellProvider';

export default function ProductDetailPage({
  onAddToCart,
  onToggleWishlist,
  isWishlisted,
  onRelatedClick,
  onBuyNow,
}) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { siteSettings } = useStoreContext();
  const [product,  setProduct]  = useState(null);
  const [related,  setRelated]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setSelectedSize(null);

    Promise.all([
      productRepository.getProduct(slug),
      productRepository.getRelatedProducts(slug),
    ])
      .then(([prod, rel]) => {
        setProduct(prod);
        setRelated(rel);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-10 h-10 border-4 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 py-20 text-center">
        <p className="text-red-500 font-medium mb-4">{error || 'Sản phẩm không tồn tại'}</p>
        <Link to="/" className="px-6 py-2 bg-[#00ab56] text-white rounded-lg font-semibold">
          Quay về trang chủ
        </Link>
      </div>
    );
  }

  const {
    hotline, phone, email, address, zaloUrl, messengerUrl, facebookUrl,
  } = siteSettings || {};

  return (
    <ProductDetail
      product={product}
      relatedProducts={related}
      selectedSize={selectedSize}
      onSizeSelect={setSelectedSize}
      onAddToCart={onAddToCart}
      onToggleWishlist={onToggleWishlist}
      isWishlisted={isWishlisted(product.id)}
      getIsWishlisted={isWishlisted}
      onRelatedClick={onRelatedClick}
      onBack={() => window.history.back()}
      onScrollToProducts={() => {
        const el = document.getElementById('products');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else navigate('/products');
      }}
      onBuyNow={onBuyNow}
      hotline={hotline}
      phone={phone}
    />
  );
}
