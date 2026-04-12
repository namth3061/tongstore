import { redirect } from 'next/navigation';

/** Đơn hàng khách xem tại /khach-hang — giữ URL cũ /orders. */
export default function OrdersLegacyRedirect() {
  redirect('/khach-hang/pending');
}
