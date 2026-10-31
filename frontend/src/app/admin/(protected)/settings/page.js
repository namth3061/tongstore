'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Settings, Globe, Search, Phone, FileText, Info, Building2,
  Share2, Puzzle, Loader2, CheckCircle, AlertCircle, Save, Upload,
} from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

/* ── Group definitions ─────────────────────────────────────────────────── */
const GROUPS = [
  {
    key: 'general',
    label: 'Tổng quan',
    icon: Settings,
    fields: [
      { key: 'store_name',           label: 'Tên cửa hàng',          placeholder: 'TongStore',            type: 'text' },
      { key: 'store_tagline',        label: 'Tagline',                 placeholder: 'Giày & Túi Xách Cao Cấp', type: 'text' },
      { key: 'logo_url',             label: 'Logo URL',                placeholder: 'https://…',              type: 'text' },
      { key: 'favicon_url',          label: 'Favicon URL',             placeholder: 'https://…/favicon.ico', type: 'text' },
      { key: 'footer_text',          label: 'Nội dung chân trang',    placeholder: '© 2024 TongStore…',    type: 'textarea' },
      {
        key: 'cart_enabled',
        label: 'Hiển thị giỏ hàng',
        description: 'Khi tắt: ẩn icon giỏ hàng, nút "Thêm vào giỏ", "Mua ngay" và chặn trang thanh toán trên website.',
        type: 'toggle',
      },
    ],
  },
  {
    key: 'seo',
    label: 'SEO',
    icon: Search,
    fields: [
      { key: 'meta_title',       label: 'Meta Title',       placeholder: 'TongStore — Giày & Túi Xách Cao Cấp', type: 'text' },
      { key: 'meta_description', label: 'Meta Description', placeholder: 'Mô tả trang web…',                  type: 'textarea' },
      { key: 'meta_keywords',    label: 'Meta Keywords',    placeholder: 'giày, túi xách, phụ kiện…',          type: 'textarea' },
      { key: 'og_image',         label: 'OG Image URL',    placeholder: 'https://…/og-image.jpg',               type: 'text' },
    ],
  },
  {
    key: 'contact',
    label: 'Liên hệ',
    icon: Phone,
    fields: [
      { key: 'hotline',       label: 'Hotline',        placeholder: '0901 234 567',   type: 'text' },
      { key: 'phone',         label: 'Điện thoại',     placeholder: '028 1234 5678',  type: 'text' },
      { key: 'email',         label: 'Email',          placeholder: 'info@tongstore.vn', type: 'text' },
      { key: 'address',       label: 'Địa chỉ',        placeholder: '123 Nguyễn Trãi, Q.1, TP.HCM', type: 'textarea' },
      { key: 'zalo_url',      label: 'Zalo URL',       placeholder: 'https://zalo.me/…',  type: 'text' },
      { key: 'messenger_url', label: 'Messenger URL', placeholder: 'https://m.me/…',     type: 'text' },
      { key: 'facebook_url',  label: 'Facebook URL',  placeholder: 'https://facebook.com/…', type: 'text' },
    ],
  },
  {
    key: 'policy',
    label: 'Chính sách',
    icon: FileText,
    fields: [
      { key: 'privacy_policy',    label: 'Chính sách bảo mật',    placeholder: 'Nội dung chính sách bảo mật…', type: 'textarea' },
      { key: 'refund_policy',     label: 'Chính sách đổi trả',    placeholder: 'Nội dung đổi trả…',           type: 'textarea' },
      { key: 'shipping_policy',   label: 'Chính sách vận chuyển', placeholder: 'Nội dung vận chuyển…',        type: 'textarea' },
      { key: 'terms_of_service',  label: 'Điều khoản dịch vụ',   placeholder: 'Nội dung điều khoản…',        type: 'textarea' },
    ],
  },
  {
    key: 'about',
    label: 'Giới thiệu',
    icon: Info,
    fields: [
      { key: 'about_us',               label: 'Giới thiệu',               placeholder: 'TongStore là…',          type: 'textarea' },
      { key: 'about_short_description', label: 'Mô tả ngắn trang giới thiệu', placeholder: 'Tóm tắt ngắn…',    type: 'textarea' },
      { key: 'about_image_url',        label: 'Ảnh trang giới thiệu',      placeholder: 'https://…/about.jpg',   type: 'text' },
    ],
  },
  {
    key: 'business',
    label: 'Doanh nghiệp',
    icon: Building2,
    fields: [
      { key: 'business_name', label: 'Tên doanh nghiệp', placeholder: 'Công ty TNHH TongStore', type: 'text' },
      { key: 'tax_code',      label: 'Mã số thuế',        placeholder: '0123456789',              type: 'text' },
      { key: 'bank_account',  label: 'Tài khoản ngân hàng', placeholder: 'STK: 123456789…',         type: 'textarea' },
    ],
  },
  {
    key: 'social',
    label: 'Mạng xã hội',
    icon: Share2,
    fields: [
      { key: 'social_links', label: 'Liên kết mạng xã hội (JSON)', placeholder: '{"instagram":"…","tiktok":"…"}', type: 'textarea' },
    ],
  },
  {
    key: 'integration',
    label: 'Tích hợp',
    icon: Puzzle,
    fields: [
      { key: 'zalo_app_id',        label: 'Zalo App ID',        placeholder: '1234567890',                  type: 'text' },
      { key: 'zalo_verification',  label: 'Zalo Verification',  placeholder: 'Mã verification…',           type: 'text' },
      { key: 'google_analytics',   label: 'Google Analytics ID', placeholder: 'G-XXXXXXXXXX',                type: 'text' },
      { key: 'google_tag_manager', label: 'Google Tag Manager ID', placeholder: 'GTM-XXXXXXX',              type: 'text' },
    ],
  },
];

/* ── Helper: initial values map ────────────────────────────────────────── */
function buildInitialValues(groups) {
  const vals = {};
  groups.forEach(g => g.fields.forEach(f => { vals[f.key] = ''; }));
  return vals;
}

const UPLOADABLE_SETTING_KEYS = new Set(['logo_url', 'favicon_url', 'og_image', 'about_image_url']);

/** Toggle lưu dạng chuỗi "true"/"false"; chưa có giá trị = bật. */
const isToggleOn = (value) => value !== 'false';

function settingValueForSave(field, value) {
  if (field.type === 'toggle') return isToggleOn(value) ? 'true' : 'false';
  return value ?? '';
}

/* ── Toggle row (lưu ngay khi bấm) ─────────────────────────────────────── */
function ToggleRow({ field, value, onToggle, saving = false }) {
  const on = isToggleOn(value);
  return (
    <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-gray-200 bg-gray-50">
      <div>
        <p className="text-sm font-semibold text-gray-700">
          {field.label}
          <span className="text-gray-400 font-normal ml-1 text-xs">{field.key}</span>
        </p>
        {field.description && <p className="text-xs text-gray-500 mt-1">{field.description}</p>}
        <p className={`text-xs font-semibold mt-1.5 ${on ? 'text-[#00ab56]' : 'text-red-500'}`}>
          {on ? 'Đang bật' : 'Đang tắt'}
          {saving && <Loader2 size={11} className="inline ml-1.5 animate-spin" />}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={field.label}
        disabled={saving}
        onClick={() => onToggle(field, !on)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${
          on ? 'bg-[#00ab56]' : 'bg-gray-300'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            on ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

/* ── Single setting row ─────────────────────────────────────────────────── */
function SettingRow({ field, value, onChange, onUpload, uploading = false }) {
  const shared = {
    id: field.key,
    value,
    onChange: e => onChange(field.key, e.target.value),
    className:
      'w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-800 ' +
      'focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5 gap-3">
        <label htmlFor={field.key} className="block text-sm font-semibold text-gray-700">
          {field.label}
          <span className="text-gray-400 font-normal ml-1 text-xs">{field.key}</span>
        </label>
        {UPLOADABLE_SETTING_KEYS.has(field.key) && (
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer">
            {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
            {uploading ? 'Dang upload...' : 'Upload media'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={e => onUpload(field.key, e.target.files?.[0], e)}
            />
          </label>
        )}
      </div>
      {field.type === 'textarea' ? (
        <textarea
          {...shared}
          rows={field.type === 'textarea' ? 4 : 2}
          placeholder={field.placeholder}
        />
      ) : (
        <input
          {...shared}
          type="text"
          placeholder={field.placeholder}
        />
      )}
    </div>
  );
}

/* ── Group tab ──────────────────────────────────────────────────────────── */
function GroupTab({ group, values, onChange, onUpload, uploadingByKey, onToggle, togglingKey, onSave, saving, saved, saveLocked }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#00ab56]/10 flex items-center justify-center">
            <group.icon size={15} className="text-[#00ab56]" />
          </div>
          <h2 className="text-base font-bold text-gray-900">{group.label}</h2>
        </div>
        <button
          onClick={onSave}
          disabled={saving || saveLocked}
          className="flex items-center gap-2 px-4 py-2 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 transition-all shadow-sm shadow-green-100"
        >
          {saving ? (
            <><Loader2 size={14} className="animate-spin" /> Đang lưu…</>
          ) : saved ? (
            <><CheckCircle size={14} /> Đã lưu!</>
          ) : (
            <><Save size={14} /> Lưu thay đổi</>
          )}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
        {group.fields.map(field => field.type === 'toggle' ? (
          <ToggleRow
            key={field.key}
            field={field}
            value={values[field.key] ?? ''}
            onToggle={onToggle}
            saving={togglingKey === field.key}
          />
        ) : (
          <SettingRow
            key={field.key}
            field={field}
            value={values[field.key] ?? ''}
            onChange={onChange}
            onUpload={onUpload}
            uploading={!!uploadingByKey?.[field.key]}
          />
        ))}
      </div>
    </div>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */
export default function AdminSettingsPage() {
  const [activeGroup, setActiveGroup]   = useState(GROUPS[0].key);
  const [allSettings, setAllSettings]   = useState({});   // key → value string
  const [savingGroup, setSavingGroup]   = useState(null);
  const [savedGroup,  setSavedGroup]    = useState(null);
  const [saveAllNotice, setSaveAllNotice] = useState('');
  const [loading,     setLoading]       = useState(true);
  const [fetchError,  setFetchError]    = useState('');
  const [uploadingByKey, setUploadingByKey] = useState({});
  const [togglingKey, setTogglingKey] = useState(null);

  /** Đang lưu (bất kỳ thao tác nào) — khóa nút Lưu tất cả */
  const anySaveInProgress = savingGroup !== null;
  /** Không cho lưu nhóm đang xem: đang lưu toàn bộ, hoặc đang lưu một nhóm khác */
  const groupSaveLocked =
    savingGroup === '__all__' || (savingGroup != null && savingGroup !== activeGroup);

  const currentGroup = GROUPS.find(g => g.key === activeGroup);

  /* Load all settings once */
  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await adminApi.getSettings({ page: 1, limit: 500 });
      const items = data.data ?? data.settings ?? [];
      const map = {};
      items.forEach(s => { map[s.key] = s.value ?? ''; });
      setAllSettings(map);
    } catch (err) {
      setFetchError(err.message || 'Không tải được cài đặt.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  /* Per-group values (only from active group) */
  const values = {};
  currentGroup?.fields.forEach(f => {
    values[f.key] = allSettings[f.key] ?? '';
  });

  /* Update a single field */
  const handleChange = useCallback((key, val) => {
    setAllSettings(prev => ({ ...prev, [key]: val }));
    setSavedGroup(g => g === activeGroup ? null : g);
  }, [activeGroup]);

  const handleUpload = useCallback(async (key, file, event) => {
    if (event?.target) event.target.value = '';
    if (!file) return;
    if (!(file.type || '').startsWith('image/')) {
      alert('Chi ho tro upload file image.');
      return;
    }

    setUploadingByKey(prev => ({ ...prev, [key]: true }));
    try {
      const res = await adminApi.uploadProductMedia([file]);
      const uploadedUrl = res?.files?.[0]?.url;
      if (!uploadedUrl) {
        throw new Error('Khong lay duoc URL sau khi upload.');
      }
      setAllSettings(prev => ({ ...prev, [key]: uploadedUrl }));
      setSavedGroup(g => g === activeGroup ? null : g);
    } catch (err) {
      alert(err.message || 'Upload media that bai.');
    } finally {
      setUploadingByKey(prev => ({ ...prev, [key]: false }));
    }
  }, [activeGroup]);

  /* Toggle: lưu ngay một key, hoàn tác nếu lỗi */
  const handleToggle = useCallback(async (field, nextOn) => {
    const groupKey = GROUPS.find(g => g.fields.includes(field))?.key ?? 'general';
    const prevValue = allSettings[field.key];
    const nextValue = nextOn ? 'true' : 'false';
    setAllSettings(prev => ({ ...prev, [field.key]: nextValue }));
    setTogglingKey(field.key);
    try {
      await adminApi.upsertSetting(field.key, {
        value: nextValue,
        description: field.label,
        group: groupKey,
        is_active: true,
      });
    } catch (err) {
      setAllSettings(prev => ({ ...prev, [field.key]: prevValue }));
      alert(err.message || 'Lưu thất bại.');
    } finally {
      setTogglingKey(null);
    }
  }, [allSettings]);

  /* Save a group: upsert each key */
  const handleSave = async (group) => {
    setSavingGroup(group.key);
    setSavedGroup(null);
    setSaveAllNotice('');
    try {
      await Promise.all(
        group.fields.map(f =>
          adminApi.upsertSetting(f.key, {
            value: settingValueForSave(f, allSettings[f.key]),
            description: f.label,
            group: group.key,
            is_active: true,
          })
        )
      );
      setSavedGroup(group.key);
      // refresh list to get updated ids / timestamps
      await fetchSettings();
    } catch (err) {
      alert(err.message || 'Lưu thất bại.');
    } finally {
      setSavingGroup(null);
    }
  };

  /** Lưu một lần toàn bộ field của mọi nhóm (dữ liệu đã chỉnh trên mọi tab nằm trong allSettings). */
  const handleSaveAll = async () => {
    setSavingGroup('__all__');
    setSavedGroup(null);
    setSaveAllNotice('');
    try {
      const ops = [];
      for (const group of GROUPS) {
        for (const f of group.fields) {
          ops.push(
            adminApi.upsertSetting(f.key, {
              value: settingValueForSave(f, allSettings[f.key]),
              description: f.label,
              group: group.key,
              is_active: true,
            })
          );
        }
      }
      await Promise.all(ops);
      setSaveAllNotice('Đã lưu toàn bộ cài đặt.');
      await fetchSettings();
    } catch (err) {
      alert(err.message || 'Lưu thất bại.');
    } finally {
      setSavingGroup(null);
    }
  };

  return (
    <div className="max-w-9xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cài đặt</h1>
          <p className="text-gray-400 text-sm mt-0.5">
            Quản lý thông tin cửa hàng, SEO, liên hệ và các tích hợp. Có thể sửa nhiều tab rồi bấm <span className="text-gray-600 font-medium">Lưu tất cả</span> một lần.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={loading || !!fetchError || anySaveInProgress}
          className="inline-flex shrink-0 items-center justify-center gap-2 px-5 py-3 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm shadow-green-100"
        >
          {savingGroup === '__all__' ? (
            <><Loader2 size={18} className="animate-spin" /> Đang lưu toàn bộ…</>
          ) : (
            <><Save size={18} /> Lưu tất cả</>
          )}
        </button>
      </div>

      {saveAllNotice ? (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium">
          <CheckCircle size={18} className="text-emerald-600 shrink-0" />
          {saveAllNotice}
        </div>
      ) : null}

      {/* Tab bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {GROUPS.map(g => (
          <button
            key={g.key}
            onClick={() => setActiveGroup(g.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              activeGroup === g.key
                ? 'bg-[#00ab56] text-white shadow-sm shadow-green-100'
                : 'bg-white text-gray-500 border border-gray-200 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <g.icon size={14} />
            {g.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center gap-3 py-20">
          <Loader2 size={32} className="animate-spin text-[#00ab56]" />
          <p className="text-sm text-gray-400">Đang tải cài đặt…</p>
        </div>
      ) : fetchError ? (
        <div className="flex flex-col items-center gap-4 py-20">
          <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
            <AlertCircle size={24} className="text-red-400" />
          </div>
          <p className="text-gray-500 font-medium">{fetchError}</p>
          <button
            onClick={fetchSettings}
            className="px-5 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] transition-all"
          >
            Thử lại
          </button>
        </div>
      ) : currentGroup ? (
        <GroupTab
          group={currentGroup}
          values={values}
          onChange={handleChange}
          onUpload={handleUpload}
          uploadingByKey={uploadingByKey}
          onToggle={handleToggle}
          togglingKey={togglingKey}
          onSave={() => handleSave(currentGroup)}
          saving={savingGroup === currentGroup.key}
          saved={savedGroup === currentGroup.key}
          saveLocked={groupSaveLocked}
        />
      ) : null}
    </div>
  );
}
