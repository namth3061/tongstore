import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';

export default function HeroSlider({ slides, onCtaClick }) {
  const [current, setCurrent] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const next = useCallback(() => {
    setCurrent((p) => (p + 1) % slides.length);
  }, [slides.length]);

  const prev = useCallback(() => {
    setCurrent((p) => (p - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (!isAutoPlaying || slides.length === 0) return;
    const id = setInterval(next, 5000);
    return () => clearInterval(id);
  }, [isAutoPlaying, next, slides.length]);

  if (!slides.length) return null;

  return (
    <section
      className="relative h-[400px] md:h-[550px] w-full overflow-hidden group bg-zinc-100 mb-8"
      onMouseEnter={() => setIsAutoPlaying(false)}
      onMouseLeave={() => setIsAutoPlaying(true)}
    >
      {/* Slides */}
      <div
        className="flex h-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {slides.map((slide, index) => (
          <div key={slide.id} className="min-w-full h-full relative">
            <img
              src={slide.image}
              alt={`Slide ${index + 1}`}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent mix-blend-multiply" />

            <div className="absolute inset-0 flex items-center">
              <div
                className={`w-full max-w-7xl mx-auto px-6 md:px-12 text-white transition-all duration-1000 delay-300 transform ${
                  current === index ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
                }`}
              >
                <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 whitespace-pre-line leading-tight">
                  {slide.title}
                </h2>
                <p className="text-lg text-zinc-200 max-w-lg mb-8 font-light">
                  {slide.subtitle}
                </p>
                <button
                  onClick={onCtaClick}
                  className="bg-[#00ab56] hover:bg-[#008a45] text-white px-8 py-3.5 rounded-full font-semibold tracking-wide transition-all hover:-translate-y-1 shadow-lg hover:shadow-[#00ab56]/30"
                >
                  {slide.cta}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Prev / Next Buttons */}
      <button
        onClick={prev}
        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-white/40 hover:scale-110 transition-all"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        onClick={next}
        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-white/40 hover:scale-110 transition-all"
      >
        <ChevronRight size={20} />
      </button>

      {/* Dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex space-x-3">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            className={`transition-all duration-300 rounded-full ${
              current === index
                ? 'w-8 h-2.5 bg-[#00ab56]'
                : 'w-2.5 h-2.5 bg-white/50 hover:bg-white/80'
            }`}
            aria-label={`Chuyển đến slide ${index + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
