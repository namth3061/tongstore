'use client';

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';

/**
 * Shell chung: Header + nội dung trang + Footer.
 * Logo, tagline, liên hệ footer lấy từ StoreShellProvider (một lần cho mọi route shop).
 * headerProps / footerProps chỉ cần truyền phần ghi đè (vd. cart, wishlist).
 *
 * overflow-x-hidden chỉ bọc phần main — không bọc Footer — để position:fixed (nút Zalo/phone) không bị cắt.
 */
export default function StoreShell({
  children,
  headerProps = {},
  footerProps = {},
  wrapperClassName = 'min-h-screen',
}) {
  const { siteSettings } = useStoreContext();

  const mergedHeader = {
    logoUrl: siteSettings.logoUrl,
    storeName: siteSettings.storeName,
    showCart: siteSettings.cartEnabled !== false,
    ...headerProps,
  };

  const mergedFooter = {
    logoUrl: siteSettings.logoUrl,
    storeName: siteSettings.storeName,
    storeTagline: siteSettings.storeTagline,
    footerText: siteSettings.footerText,
    hotline: siteSettings.hotline,
    email: siteSettings.email,
    address: siteSettings.address,
    ...footerProps,
  };

  return (
    <div className={wrapperClassName}>
      <Header {...mergedHeader} />
      <div className="min-w-0 overflow-x-hidden">{children}</div>
      <Footer {...mergedFooter} />
    </div>
  );
}
