import './globals.css';
import axios from 'axios';
import { AuthProvider } from '@/presentation/contexts/AuthContext';
import { AdminAuthProvider } from '@/presentation/contexts/AdminAuthContext';
import { StoreShellProvider } from '@/presentation/contexts/StoreShellProvider';
import { settingsPayloadToMap, buildInitialSiteSettings } from '@/lib/storeSettingsMap';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

const DEFAULT_SEO = {
  title: 'TongStore — Giày & Túi Xách Cao Cấp',
  description: 'Chuyên giày dép, túi xách, phụ kiện thời trang cao cấp',
  keywords: 'giay, tui xach, phu kien, thoi trang',
};

async function getSettingsMapByGroup(group) {
  try {
    const res = await axios.get(`${FASTAPI}/api/v1/settings/group/${group}`, {
      headers: { 'Content-Type': 'application/json' },
      validateStatus: (s) => s < 500,
    });

    if (res.status >= 400) return {};
    return settingsPayloadToMap(res.data);
  } catch {
    return {};
  }
}

export async function generateMetadata() {
  const [seoMap, generalMap] = await Promise.all([
    getSettingsMapByGroup('seo'),
    getSettingsMapByGroup('general'),
  ]);

  const title = seoMap.meta_title || DEFAULT_SEO.title;
  const description = seoMap.meta_description || DEFAULT_SEO.description;
  const keywords = seoMap.meta_keywords || DEFAULT_SEO.keywords;
  const ogImage = seoMap.og_image || '';
  const iconUrl = generalMap.favicon_url || '/favicon.ico';
  const siteName = generalMap.store_name || 'TongStore';

  return {
    title,
    description,
    keywords,
    icons: {
      icon: iconUrl,
      shortcut: iconUrl,
      apple: iconUrl,
    },
    openGraph: {
      title,
      description,
      siteName,
      type: 'website',
      images: ogImage ? [{ url: ogImage, alt: title }] : undefined,
    },
    twitter: {
      card: ogImage ? 'summary_large_image' : 'summary',
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function RootLayout({ children }) {
  const [generalMap, contactMap] = await Promise.all([
    getSettingsMapByGroup('general'),
    getSettingsMapByGroup('contact'),
  ]);
  const initialSiteSettings = buildInitialSiteSettings(generalMap, contactMap);

  return (
    <html lang="vi">
      <body className="font-sans text-zinc-900 bg-[#f5f5fa] min-h-screen">
        <AuthProvider>
          <AdminAuthProvider>
            <StoreShellProvider initialSiteSettings={initialSiteSettings}>
              {children}
            </StoreShellProvider>
          </AdminAuthProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
