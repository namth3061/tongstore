/**
 * FilterSidebar
 * Responsive: drawer on mobile (< md), fixed sidebar on desktop.
 */
import { X, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

function AccordionSection({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-gray-100 last:border-0">
      <button
        className="w-full flex items-center justify-between py-3 text-sm font-semibold text-gray-800 hover:text-[#00ab56] transition-colors"
        onClick={() => setOpen((p) => !p)}
      >
        {title}
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && <div className="pb-4">{children}</div>}
    </div>
  );
}

function CheckboxItem({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2.5 py-1 cursor-pointer group">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="w-4 h-4 accent-[#00ab56] rounded cursor-pointer"
      />
      <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{label}</span>
    </label>
  );
}

export default function FilterSidebar({
  filters,
  categories = [],
  availableBrands = [],
  onCategoryChange,
  onBrandChange,
  onPriceRangeChange,
  onClear,
  hasActiveFilters,
  isOpen,
  onClose,
}) {
  const PRICE_RANGES = [
    { label: 'Tất cả',          min: null, max: null },
    { label: 'Dưới 2 triệu',   min: null, max: 2000000 },
    { label: '2 – 5 triệu',    min: 2000000, max: 5000000 },
    { label: '5 – 10 triệu',   min: 5000000, max: 10000000 },
    { label: 'Trên 10 triệu',  min: 10000000, max: null },
  ];

  const selectedPrice = PRICE_RANGES.findIndex(
    (r) => r.min === filters.priceMin && r.max === filters.priceMax
  );

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h3 className="font-bold text-gray-900">Bộ lọc</h3>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              onClick={onClear}
              className="text-xs text-red-500 hover:text-red-600 font-medium underline"
            >
              Xóa lọc
            </button>
          )}
          <button onClick={onClose} className="md:hidden p-1 text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-0">

        {/* Category */}
        <AccordionSection title="Danh mục">
          <div className="space-y-1">
            <CheckboxItem
              label="Tất cả"
              checked={!filters.category}
              onChange={() => onCategoryChange(null)}
            />
            {categories.map((cat) => (
              <CheckboxItem
                key={cat.id}
                label={cat.title}
                checked={filters.category === cat.id}
                onChange={() => onCategoryChange(filters.category === cat.id ? null : cat.id)}
              />
            ))}
          </div>
        </AccordionSection>

        {/* Price */}
        <AccordionSection title="Khoảng giá">
          <div className="space-y-1">
            {PRICE_RANGES.map((range, idx) => (
              <CheckboxItem
                key={idx}
                label={range.label}
                checked={selectedPrice === idx}
                onChange={() => onPriceRangeChange(range.min, range.max)}
              />
            ))}
          </div>
        </AccordionSection>

        {/* Brand */}
        {availableBrands.length > 0 && (
          <AccordionSection title="Thương hiệu" defaultOpen={false}>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {availableBrands.map((brand) => (
                <CheckboxItem
                  key={brand}
                  label={brand}
                  checked={filters.brand === brand}
                  onChange={() => onBrandChange(filters.brand === brand ? null : brand)}
                />
              ))}
            </div>
          </AccordionSection>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile: backdrop + drawer */}
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity md:hidden ${
          isOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed inset-y left-0 z-50 w-[300px] bg-white shadow-2xl transform transition-transform duration-300 md:hidden flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </div>

      {/* Desktop: sticky sidebar */}
      <aside className="hidden md:block w-56 shrink-0">
        <div className="sticky top-[180px] bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {sidebarContent}
        </div>
      </aside>
    </>
  );
}
