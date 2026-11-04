'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';
import Toast from '@/components/Toast';

export default function ProductFormClient({ productId }) {
  const router = useRouter();
  const isEdit = Boolean(productId);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    brand: '',
    category_id: '',
    cost_price: '',
    price: '',
    discount_percent: '0',
    image: '',
    description: '',
    tiktok_url: '',
    stock_quantity: '0',
    default_unit: 'Cái',
  });

  const [productUnits, setProductUnits] = useState([]);
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitQty, setNewUnitQty] = useState('1');

  const [mediaItems, setMediaItems] = useState([]);
  const [initialMediaIds, setInitialMediaIds] = useState([]);
  const [isDraggingUpload, setIsDraggingUpload] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ show: false, message: '' });
  const [ckeditorLib, setCkeditorLib] = useState(null);
  const [slugTouched, setSlugTouched] = useState(false);

  const toSlug = (value) => {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const mapSubmitErrorMessage = (err) => {
    const message = String(err?.message || '').trim();
    if (!message) return 'Lưu thất bại.';

    const quantityMismatch = message.match(
      /Total unit quantity \((\d+)\) must equal product stock_quantity \((\d+)\)\.?/i
    );
    if (quantityMismatch) {
      const totalUnits = quantityMismatch[1];
      const stockQty = quantityMismatch[2];
      return `Tổng số lượng quy đổi của đơn vị (${totalUnits}) phải bằng tồn kho (${stockQty}).`;
    }

    return message;
  };

  const extractCreatedProductId = (created) => {
    const candidates = [
      created?.id,
      created?.product_id,
      created?.data?.id,
      created?.data?.product_id,
      created?.product?.id,
      created?.result?.id,
    ];

    const validId = candidates.find((v) => typeof v === 'string' && v.trim() && v !== 'undefined');
    return validId ? validId.trim() : '';
  };

  const goToEditPage = (id) => {
    const editPath = `/admin/products/${id}/edit`;
    if (typeof window !== 'undefined') {
      window.location.assign(editPath);
      return;
    }
    router.replace(editPath);
  };

  const normalizeIncomingMedia = (productPayload) => {
    const rawMedia = [
      productPayload?.media,
      productPayload?.media_items,
      productPayload?.data?.media,
      productPayload?.data?.media_items,
    ].find(Array.isArray) || [];

    if (rawMedia.length > 0) {
      return rawMedia
        .map((m, idx) => ({
          id: m?.id,
          url: String(m?.url || '').trim(),
          type: m?.type === 'video' ? 'video' : 'image',
          alt_text: String(m?.alt_text || ''),
          is_active: m?.is_active ?? true,
          position: Number.isFinite(Number(m?.position)) ? Number(m.position) : idx,
        }))
        .filter((m) => !!m.url)
        .sort((a, b) => a.position - b.position)
        .map((m, idx) => ({ ...m, position: idx }));
    }

    const fallbackImage = String(productPayload?.image || productPayload?.data?.image || '').trim();
    if (!fallbackImage) return [];
    return [{
      id: undefined,
      url: fallbackImage,
      type: 'image',
      alt_text: String(productPayload?.name || productPayload?.data?.name || ''),
      is_active: true,
      position: 0,
    }];
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [{ CKEditor }, ClassicEditorModule] = await Promise.all([
          import('@ckeditor/ckeditor5-react'),
          import('@ckeditor/ckeditor5-build-classic'),
        ]);
        if (mounted) {
          setCkeditorLib({
            CKEditor,
            ClassicEditor: ClassicEditorModule.default,
          });
        }
      } catch {
        if (mounted) setError('Không tải được CKEditor.');
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    adminApi.getCategories().then(data => {
      setCategories(data.categories ?? data.data ?? (Array.isArray(data) ? data : []));
    }).catch(() => {});
    adminApi.getUnits().then(data => {
      setUnits(data.units ?? data.data ?? (Array.isArray(data) ? data : []));
    }).catch(() => {});

    if (isEdit) {
      adminApi.getProduct(productId).then((raw) => {
        const p = raw?.data && typeof raw.data === 'object' ? raw.data : raw;
        setForm({
          name: p.name ?? '',
          slug: p.slug ?? '',
          brand: p.brand ?? '',
          category_id: p.category_id ?? '',
          cost_price: String(p.cost_price ?? 0),
          price: String(p.price ?? ''),
          discount_percent: String(p.discount_percent ?? 0),
          image: p.image ?? '',
          description: p.description ?? '',
          tiktok_url: p.tiktok_url ?? '',
          stock_quantity: String(p.stock_quantity ?? 0),
          default_unit: p.default_unit ?? 'Cái',
        });
        setSlugTouched(Boolean(String(p.slug ?? '').trim()));

        if (p.product_units && p.product_units.length > 0) {
          const mergedUnitsMap = new Map();
          for (const u of p.product_units) {
            const key = String(u.unit_id || u.unit_name || '').trim().toLowerCase();
            if (!key) continue;
            if (!mergedUnitsMap.has(key)) {
              mergedUnitsMap.set(key, {
                unit_id: u.unit_id,
                unit_default_id: u.unit_default_id,
                unit_name: u.unit_name,
                unit_type: u.unit_type || 'default',
                quantity_per_unit: Number(u.quantity_per_unit || 0),
                is_default: Boolean(u.is_default),
              });
              continue;
            }

            const existing = mergedUnitsMap.get(key);
            existing.quantity_per_unit += Number(u.quantity_per_unit || 0);
            existing.is_default = existing.is_default || Boolean(u.is_default);
            existing.unit_type = existing.unit_type || u.unit_type || 'default';
          }

          const mappedUnits = Array.from(mergedUnitsMap.values());
          if (mappedUnits.length > 0 && !mappedUnits.some((u) => u.is_default)) {
            mappedUnits[0].is_default = true;
          }
          const customUnits = mappedUnits.filter(
            (u) => String(u.unit_type || '').toLowerCase() === 'custom'
          );
          if (customUnits.length > 0 && !customUnits.some((u) => u.is_default)) {
            customUnits[0].is_default = true;
          }
          setProductUnits(customUnits);
          const firstCustomUnit = customUnits[0] || null;
          setNewUnitName(firstCustomUnit?.unit_name || '');
          setNewUnitQty(String(firstCustomUnit?.quantity_per_unit || 1));
        } else {
          setNewUnitName('');
          setNewUnitQty('1');
        }

        const normalizedMedia = normalizeIncomingMedia(p);

        setMediaItems(normalizedMedia);
        setInitialMediaIds(normalizedMedia.filter(m => !!m.id).map(m => m.id));
      }).catch(err => setError(err.message)).finally(() => setLoading(false));
    }
  }, [productId, isEdit]);

  useEffect(() => {
    if (!error) return;

    setToast({ show: true, message: error });
    const timer = setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3000);

    return () => clearTimeout(timer);
  }, [error]);

  const defaultUnitOptions = Array.from(
    new Set(
      [
        ...units.map(u => String(u?.name || '').trim()).filter(Boolean),
        (form.default_unit || '').trim(),
        'Cái',
      ].filter(Boolean)
    )
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'name') {
      setForm(prev => ({
        ...prev,
        name: value,
        slug: slugTouched ? prev.slug : toSlug(value),
      }));
      return;
    }
    if (name === 'slug') {
      setSlugTouched(true);
      setForm(prev => ({ ...prev, slug: toSlug(value) }));
      return;
    }
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const addUnit = () => {
    const name = newUnitName.trim();
    if (!name) return;
    const qty = parseInt(newUnitQty) || 1;
    setProductUnits(prev => {
      const existingIdx = prev.findIndex(
        (u) => String(u.unit_name || '').trim().toLowerCase() === name.toLowerCase()
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], quantity_per_unit: qty };
        return next;
      }
      return [
        ...prev,
        {
          unit_id: `new_${Date.now()}`,
          unit_default_id: undefined,
          unit_name: name,
          unit_type: 'custom',
          quantity_per_unit: qty,
          is_default: prev.length === 0,
        },
      ];
    });
    setToast({ show: true, message: `Đã thêm/cập nhật đơn vị: ${name}` });
  };

  const removeUnit = (idx) => {
    setProductUnits(prev => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some(u => u.is_default)) {
        next[0] = { ...next[0], is_default: true };
      }
      return next;
    });
  };

  const toggleDefault = (idx) => {
    setProductUnits(prev => prev.map((u, i) => ({ ...u, is_default: i === idx })));
  };

  const appendUploadedMedia = (uploaded = []) => {
    if (!uploaded.length) return;

    setMediaItems(prev => {
      const start = prev.length;
      return [
        ...prev,
        ...uploaded.map((f, idx) => ({
          id: undefined,
          url: f.url,
          type: f.type || 'image',
          alt_text: f.original_name || '',
          is_active: true,
          position: start + idx,
        })),
      ];
    });

    if (!form.image && uploaded[0]?.url) {
      setForm(prev => ({ ...prev, image: uploaded[0].url }));
    }
  };

  const onPickCoverImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!(file.type || '').startsWith('image/')) {
      setError('Ảnh đại diện phải là file image.');
      return;
    }

    setUploadingCover(true);
    setError('');

    try {
      const res = await adminApi.uploadProductMedia([file]);
      const uploadedUrl = res?.files?.[0]?.url;
      if (!uploadedUrl) throw new Error('Không lấy được URL ảnh sau khi upload.');
      setForm(prev => ({ ...prev, image: uploadedUrl }));
    } catch (err) {
      setError(err.message || 'Upload ảnh đại diện thất bại.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleFilesUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const validFiles = files.filter(f => {
      const t = f.type || '';
      return t.startsWith('image/') || t.startsWith('video/');
    });

    if (!validFiles.length) {
      setError('Chỉ hỗ trợ file image/video.');
      return;
    }

    setUploadingFiles(true);
    setError('');

    try {
      const res = await adminApi.uploadProductMedia(validFiles);
      appendUploadedMedia(res?.files || []);
    } catch (err) {
      setError(err.message || 'Upload media thất bại.');
    } finally {
      setUploadingFiles(false);
    }
  };

  const onPickFiles = async (e) => {
    await handleFilesUpload(e.target.files);
    e.target.value = '';
  };

  const onDropUpload = async (e) => {
    e.preventDefault();
    setIsDraggingUpload(false);
    await handleFilesUpload(e.dataTransfer.files);
  };

  const removeMedia = (idx) => {
    setMediaItems(prev => prev.filter((_, i) => i !== idx).map((m, i) => ({ ...m, position: i })));
  };

  const updateMediaField = (idx, patch) => {
    setMediaItems(prev => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const moveMedia = (idx, direction) => {
    setMediaItems(prev => {
      const next = [...prev];
      const target = idx + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next.map((m, i) => ({ ...m, position: i }));
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const normalizedMedia = mediaItems
        .map((m, idx) => ({
          ...m,
          url: (m.url ?? '').trim(),
          alt_text: (m.alt_text ?? '').trim(),
          position: idx,
        }))
        .filter(m => !!m.url);

      const fallbackImage = normalizedMedia[0]?.url ?? '';
      const finalImage = (form.image || '').trim() || fallbackImage;
      const finalSlug = toSlug(form.slug || form.name);

      if (!finalSlug) {
        setError('Slug không hợp lệ. Vui lòng nhập tên sản phẩm hoặc slug hợp lệ.');
        setSubmitting(false);
        return;
      }

      if (!finalImage) {
        setError('Vui lòng nhập ảnh đại diện hoặc thêm ít nhất 1 media.');
        setSubmitting(false);
        return;
      }

      const expectedStockQuantity = Number(form.stock_quantity || 0);
      let draftUnits = [...productUnits];
      const pendingUnitName = newUnitName.trim();
      const pendingUnitQty = parseInt(newUnitQty) || 1;

      // Include the currently typed size even when user hasn't clicked "+" yet.
      if (pendingUnitName) {
        const pendingIdx = draftUnits.findIndex(
          (u) => String(u.unit_name || '').trim().toLowerCase() === pendingUnitName.toLowerCase()
        );
        if (pendingIdx >= 0) {
          draftUnits[pendingIdx] = {
            ...draftUnits[pendingIdx],
            quantity_per_unit: pendingUnitQty,
            unit_type: 'custom',
          };
        } else {
          draftUnits.push({
            unit_id: `new_${Date.now()}`,
            unit_default_id: undefined,
            unit_name: pendingUnitName,
            unit_type: 'custom',
            quantity_per_unit: pendingUnitQty,
            is_default: draftUnits.length === 0,
          });
        }
      }

      if (draftUnits.length === 0) {
        setError('Vui lòng nhập ít nhất 1 size ở phần Đơn vị tính nâng cao.');
        setSubmitting(false);
        return;
      }

      const totalUnitQuantity = draftUnits.reduce(
        (sum, unit) => sum + Number(unit.quantity_per_unit || 0),
        0
      );
      if (totalUnitQuantity !== expectedStockQuantity) {
        setError(
          `Tổng số lượng quy đổi của đơn vị (${totalUnitQuantity}) phải bằng tồn kho (${expectedStockQuantity}).`
        );
        setSubmitting(false);
        return;
      }

      const unitsData = await adminApi.getUnits().catch(() => ({ units: [] }));
      const availableUnits = unitsData?.units ?? unitsData?.data ?? (Array.isArray(unitsData) ? unitsData : []);
      const unitByName = new Map(
        availableUnits
          .filter(u => !!u?.id && !!u?.name)
          .map(u => [String(u.name).trim().toLowerCase(), u])
      );
      const unitIdByName = new Map(
        availableUnits
          .filter(u => !!u?.id && !!u?.name)
          .map(u => [String(u.name).trim().toLowerCase(), u.id])
      );

      const defaultUnitName = (form.default_unit || 'Cái').trim() || 'Cái';
      const defaultUnitKey = defaultUnitName.toLowerCase();
      let defaultUnitId = unitIdByName.get(defaultUnitKey) || '';
      if (!defaultUnitId) {
        try {
          const createdDefaultUnit = await adminApi.createUnit({ name: defaultUnitName, type: 'default' });
          defaultUnitId = createdDefaultUnit?.id || '';
          if (defaultUnitId) {
            unitIdByName.set(defaultUnitKey, defaultUnitId);
            unitByName.set(defaultUnitKey, createdDefaultUnit);
          }
        } catch {
          defaultUnitId = '';
        }
      }
      if (!defaultUnitId) {
        setError(`Không thể tạo hoặc tìm đơn vị mặc định: ${defaultUnitName}`);
        setSubmitting(false);
        return;
      }

      const normalizedUnits = [];
      for (const unit of draftUnits) {
        let resolvedUnitId = '';
        let resolvedDefaultUnitId = '';
        const rawUnitId = typeof unit.unit_id === 'string' ? unit.unit_id.trim() : '';
        const unitName = (unit.unit_name || form.default_unit || 'Cái').trim() || 'Cái';
        const unitType = String(unit.unit_type || '').toLowerCase() === 'custom' ? 'custom' : 'default';
        const unitNameKey = unitName.toLowerCase();

        if (rawUnitId && !rawUnitId.startsWith('new_')) {
          resolvedUnitId = rawUnitId;
          resolvedDefaultUnitId =
            (typeof unit.unit_default_id === 'string' && unit.unit_default_id.trim()) || defaultUnitId;
        } else {
          resolvedUnitId = unitIdByName.get(unitNameKey) || '';
          if (!resolvedUnitId) {
            try {
              const createdUnit = await adminApi.createUnit({ name: unitName, type: unitType });
              resolvedUnitId = createdUnit?.id || '';
              if (resolvedUnitId) unitIdByName.set(unitNameKey, resolvedUnitId);
            } catch {
              resolvedUnitId = '';
            }
          }
          resolvedDefaultUnitId = defaultUnitId;
        }

        if (!resolvedUnitId) {
          setError(`Không thể tạo hoặc tìm đơn vị tính: ${unitName}`);
          setSubmitting(false);
          return;
        }

        normalizedUnits.push({
          ...unit,
          unit_default_id: resolvedDefaultUnitId || defaultUnitId,
          unit_id: resolvedUnitId,
          unit_name: unitName,
          unit_type: unitType,
        });
      }

      const payload = {
        name: form.name,
        slug: finalSlug,
        brand: form.brand,
        category_id: form.category_id,
        cost_price: Number(form.cost_price || 0),
        price: Number(form.price),
        discount_percent: Number(form.discount_percent || 0),
        image: finalImage,
        description: form.description || undefined,
        tiktok_url: form.tiktok_url ? form.tiktok_url.trim() : null,
        stock_quantity: Number(form.stock_quantity || 0),
        default_unit: form.default_unit,
        product_units: normalizedUnits.map(u => ({
          unit_default_id: u.unit_default_id,
          unit_id: u.unit_id,
          unit_name: u.unit_name,
          quantity_per_unit: u.quantity_per_unit,
          is_default: u.is_default,
        })),
        media_items: normalizedMedia.map(m => ({
          url: m.url,
          type: m.type,
          alt_text: m.alt_text || null,
          position: m.position,
          is_active: m.is_active,
        })),
      };

      if (isEdit) {
        await adminApi.updateProduct(productId, payload);
        setSubmitting(false);
        setToast({ show: true, message: 'Cập nhật sản phẩm thành công.' });
      } else {
        const created = await adminApi.createProduct(payload);
        const createdId = extractCreatedProductId(created);
        if (!createdId) {
          throw new Error('Tạo sản phẩm thành công nhưng không lấy được ID sản phẩm.');
        }
        goToEditPage(createdId);
      }
    } catch (err) {
      setError(mapSubmitErrorMessage(err));
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-9xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEdit ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}
      </h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
        {error && (
          <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
        )}

        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Thông tin cơ bản</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên sản phẩm *</label>
              <input type="text" name="name" value={form.name} onChange={handleChange} required
                placeholder="Ví dụ: Sữa tươi Vinamilk"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>

            <div className="col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700">Slug *</label>
                <button
                  type="button"
                  onClick={() => {
                    setSlugTouched(true);
                    setForm(prev => ({ ...prev, slug: toSlug(prev.name) }));
                  }}
                  className="text-xs text-[#00ab56] hover:underline"
                >
                  Tạo lại từ tên
                </button>
              </div>
              <input
                type="text"
                name="slug"
                value={form.slug}
                onChange={handleChange}
                required
                placeholder="vi-du-slug-san-pham"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]"
              />
              <p className="mt-1 text-xs text-gray-500">Slug chỉ gồm chữ thường, số và dấu gạch ngang.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Thương hiệu *</label>
              <input type="text" name="brand" value={form.brand} onChange={handleChange} required
                placeholder="Ví dụ: Vinamilk"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục *</label>
              <select name="category_id" value={form.category_id} onChange={handleChange} required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56] bg-white">
                <option value="">— Chọn danh mục —</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Hình ảnh đại diện</label>
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={onPickCoverImage}
                  disabled={uploadingCover}
                  className="block w-full text-sm text-gray-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#00ab56] file:text-white file:font-semibold hover:file:bg-[#009046]"
                />
                {uploadingCover && <span className="text-xs text-gray-500">Đang upload ảnh...</span>}
              </div>
              <p className="mt-1 text-xs text-gray-500">Upload 1 ảnh làm đại diện. Có thể để trống nếu đã upload media phía dưới (hệ thống sẽ lấy media đầu tiên).</p>
              {form.image && (
                <img src={form.image} alt="preview" className="mt-2 w-24 h-24 object-cover rounded-xl border border-gray-200"
                  onError={e => { e.target.style.display = 'none'; }} />
              )}
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
              <div className="rounded-xl border border-gray-300 bg-white admin-ckeditor-wrap">
                {ckeditorLib ? (
                  <ckeditorLib.CKEditor
                    editor={ckeditorLib.ClassicEditor}
                    data={form.description || ''}
                    disableWatchdog
                    onError={(err) => {
                      console.error('[CKEditor]', err);
                    }}
                    onChange={(_, editor) => {
                      const data = editor.getData();
                      setForm(prev => ({ ...prev, description: data }));
                    }}
                  />
                ) : (
                  <div className="px-4 py-3 text-sm text-gray-500">Đang tải trình soạn thảo...</div>
                )}
              </div>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Link video TikTok</label>
              <input
                type="text"
                name="tiktok_url"
                value={form.tiktok_url}
                onChange={handleChange}
                maxLength={500}
                placeholder="https://www.tiktok.com/@..."
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]"
              />
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Media sản phẩm (multi upload + drag/drop)</h2>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={onPickFiles}
            className="hidden"
          />

          <div
            onDragOver={(e) => { e.preventDefault(); setIsDraggingUpload(true); }}
            onDragLeave={(e) => { e.preventDefault(); setIsDraggingUpload(false); }}
            onDrop={onDropUpload}
            className={`rounded-xl border-2 border-dashed p-4 mb-3 transition-colors ${
              isDraggingUpload ? 'border-[#00ab56] bg-green-50' : 'border-gray-300 bg-gray-50'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-800">Kéo & thả nhiều file vào đây</p>
                <p className="text-xs text-gray-500 mt-1">Hỗ trợ image/video. Có thể chọn nhiều file một lần.</p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingFiles}
                className="px-4 py-2 bg-[#00ab56] text-white rounded-lg text-sm font-semibold hover:bg-[#009046] disabled:opacity-60"
              >
                {uploadingFiles ? 'Đang upload...' : 'Chọn nhiều file'}
              </button>
            </div>
          </div>

          {mediaItems.length > 0 && (
            <div className="space-y-3 mb-3">
              {mediaItems.map((m, idx) => (
                <div key={`${m.id || 'new'}-${idx}`} className="rounded-xl border border-gray-200 p-3 bg-gray-50">
                  <div className="grid grid-cols-12 gap-2 items-start">
                    <div className="col-span-12 md:col-span-7">
                      <label className="block text-xs text-gray-500 mb-1">Preview</label>
                      <div className="w-full h-32 rounded-xl border border-gray-300 bg-white overflow-hidden flex items-center justify-center">
                        {m.type === 'video' ? (
                          <video
                            src={m.url}
                            controls
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={m.url}
                            alt={m.alt_text || `media-${idx + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                      </div>
                    </div>

                    <div className="col-span-6 md:col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">Loại</label>
                      <select
                        value={m.type}
                        onChange={(e) => updateMediaField(idx, { type: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]"
                      >
                        <option value="image">image</option>
                        <option value="video">video</option>
                      </select>
                    </div>

                    <div className="col-span-6 md:col-span-3">
                      <label className="block text-xs text-gray-500 mb-1">Alt text</label>
                      <input
                        type="text"
                        value={m.alt_text || ''}
                        onChange={(e) => updateMediaField(idx, { alt_text: e.target.value })}
                        placeholder="Mô tả media"
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]"
                      />
                    </div>

                    <div className="col-span-12 flex items-center justify-between">
                      <label className="inline-flex items-center gap-2 text-xs text-gray-600">
                        <input
                          type="checkbox"
                          checked={m.is_active ?? true}
                          onChange={(e) => updateMediaField(idx, { is_active: e.target.checked })}
                          className="accent-[#00ab56]"
                        />
                        Hiển thị
                      </label>

                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => moveMedia(idx, -1)}
                          className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-white disabled:opacity-40"
                          disabled={idx === 0}>
                          Lên
                        </button>
                        <button type="button" onClick={() => moveMedia(idx, 1)}
                          className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-white disabled:opacity-40"
                          disabled={idx === mediaItems.length - 1}>
                          Xuống
                        </button>
                        <button type="button" onClick={() => removeMedia(idx)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Giá & Tồn kho</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giá nhập (VNĐ)</label>
              <input type="number" name="cost_price" value={form.cost_price} onChange={handleChange} min="0"
                placeholder="30000"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giá bán gốc (VNĐ) *</label>
              <input type="number" name="price" value={form.price} onChange={handleChange} required min="0"
                placeholder="50000"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giảm giá (%)</label>
              <input type="number" name="discount_percent" value={form.discount_percent}
                onChange={handleChange} min="0" max="100"
                placeholder="0"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giá sau giảm (VNĐ)</label>
              <div className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-[#00ab56]">
                {form.price
                  ? Math.round(Number(form.price) * (1 - Number(form.discount_percent || 0) / 100)).toLocaleString()
                  : '0'} ₫
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Số lượng tồn kho</label>
              <input type="number" name="stock_quantity" value={form.stock_quantity}
                onChange={handleChange} min="0"
                placeholder="100"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Đơn vị tính mặc định</label>
              <select
                name="default_unit"
                value={form.default_unit}
                onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]"
              >
                {defaultUnitOptions.map(unitName => (
                  <option key={unitName} value={unitName}>{unitName}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Đơn vị tính nâng cao</h2>

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Size</label>
              <input type="text" value={newUnitName}
                onChange={e => setNewUnitName(e.target.value)}
                placeholder="Ví dụ: S, M, L hoặc 500g"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>
            <div className="w-24">
              <label className="block text-xs text-gray-500 mb-1">Số lượng size</label>
              <input type="number" value={newUnitQty}
                onChange={e => setNewUnitQty(e.target.value)}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>
            <button type="button" onClick={addUnit}
              className="p-2.5 bg-[#00ab56] text-white rounded-xl hover:bg-[#009046] transition-colors">
              <Plus size={16} />
            </button>
          </div>
          {productUnits.length > 0 && (
            <div className="mt-3 space-y-2">
              {productUnits.map((u, idx) => (
                <div
                  key={`${u.unit_id || u.unit_name}-${idx}`}
                  className="flex items-center justify-between px-3 py-2 rounded-xl border border-gray-200 bg-gray-50"
                >
                  <div className="text-sm text-gray-800">
                    <span className="font-medium">{u.unit_name}</span>
                    <span className="text-gray-500"> - {u.quantity_per_unit}</span>
                    {u.is_default && <span className="ml-2 text-xs text-[#00ab56]">(mặc định)</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeUnit(idx)}
                    className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-gray-500">
            Đã thêm {productUnits.length} size. Tổng số lượng các size phải bằng Số lượng tồn kho.
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => router.back()}
            className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
            Hủy
          </button>
          <button type="submit" disabled={submitting || uploadingFiles || uploadingCover}
            className="flex-1 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-semibold hover:bg-[#009046] disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
            {(submitting || uploadingFiles || uploadingCover) && <Loader2 size={14} className="animate-spin" />}
            {isEdit ? 'Cập nhật' : 'Tạo sản phẩm'}
          </button>
        </div>
      </form>
      <Toast show={toast.show} message={toast.message} />
      <style jsx global>{`
        .ck-editor__editable_inline {
          min-height: 320px;
        }
      `}</style>
    </div>
  );
}
