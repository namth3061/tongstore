/**
 * HomePage
 * Displays hero slider, product sections, about, and newsletter.
 */
import { useNavigate } from 'react-router-dom';
import HeroSlider      from '../components/HeroSlider';
import ProductSection  from '../components/ProductSection';
import AboutSection    from '../components/AboutSection';

export default function HomePage({
  slides,
  categories,
  products,
  isWishlisted,
  onCardClick,
  onAddToCart,
  onToggleWishlist,
  onNewsletterSubmit,
}) {
  const navigate = useNavigate();
  const getProductsByCategory = (categoryId) =>
    products.filter((p) => p.category === categoryId);

  return (
    <>
      <HeroSlider
        slides={slides}
        onCtaClick={() => navigate('/products')}
      />

      <ProductSection
        categories={categories}
        getProductsByCategory={getProductsByCategory}
        isWishlisted={isWishlisted}
        onCardClick={onCardClick}
        onAddToCart={onAddToCart}
        onToggleWishlist={onToggleWishlist}
      />

      <AboutSection onNewsletterSubmit={onNewsletterSubmit} />
    </>
  );
}
