'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Pencil } from 'lucide-react';
import Link from 'next/link';
import { adminApi } from '@/lib/adminApi';

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminApi.getProduct(id),
      adminApi.getCategories(),
    ]).then(([p, catData]) => {
      setProduct(p);
      if (p.category_id) {
        const found = (catData.categories ?? catData.data ?? (Array.isArray(catData) ? catData : [])).find(c => c.id === p.category_id);
        setCategory(found ?? null);
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">Không tìm thấy sản phẩm.</p>
        <button onClick={() => router.push('/admin/products')} className="px-6 py-2 bg-[#00ab56] text-white rounded-xl">Quay lại</button>
      </div>
    );
  }

  return (
    <div className="max-w-9xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => router.push('/admin/products')} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft size={20} className="text-gray-500" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">{product.name}</h1>
          <p className="text-sm text-gray-500">{product.brand}</p>
        </div>
        <Link href={`/admin/products/${id}/edit`}
          className="flex items-center gap-2 px-4 py-2 bg-[#00ab56] text-white rounded-xl text-sm font-semibold hover:bg-[#009046] transition-colors">
          <Pencil size={16} /> Sửa
        </Link>
      </div>

      {/* Product card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <img
          src={product.image || 'https://via.placeholder.com/600x400?text=No+Image'}
          alt={product.name}
          className="w-full h-64 object-cover"
          onError={e => { e.target.src = 'https://via.placeholder.com/600x400?text=No+Image'; }}
        />
        <div className="p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{product.name}</h2>
              <p className="text-sm text-gray-500 mt-1">{product.brand}</p>
            </div>
            <div className="text-right">
              {product.discount_percent > 0 && (
                <p className="text-sm text-gray-400 line-through mb-1">{product.price?.toLocaleString()} ₫</p>
              )}
              <p className="text-2xl font-bold text-[#00ab56]">{product.sell_price?.toLocaleString()} ₫</p>
              {product.discount_percent > 0 && (
                <span className="inline-block mt-1 px-2 py-0.5 bg-red-100 text-red-600 rounded text-xs font-semibold">
                  -{product.discount_percent}%
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Danh mục</span>
              <span className="font-medium">{category?.title ?? product.category_id}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Giá nhập</span>
              <span>{product.cost_price != null ? `${product.cost_price?.toLocaleString()} ₫` : '—'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Giá gốc</span>
              <span>{product.price?.toLocaleString()} ₫</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Đơn vị tính</span>
              <span>{product.default_unit}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Tồn kho</span>
              {product.stock_quantity > 0 ? (
                <span>{product.stock_quantity?.toLocaleString()}</span>
              ) : (
                <span className="text-red-500 font-medium">Hết hàng</span>
              )}
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Ngày tạo</span>
              <span>{product.created_at ? new Date(product.created_at).toLocaleDateString('vi-VN') : '—'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Cập nhật lần cuối</span>
              <span>{product.updated_at ? new Date(product.updated_at).toLocaleDateString('vi-VN') : '—'}</span>
            </div>
          </div>

          {product.description && (
            <div className="mt-4">
              <h3 className="font-semibold text-gray-900 mb-2">Mô tả</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
