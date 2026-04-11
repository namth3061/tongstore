'use client';

import { User, Package, Truck, CheckCircle } from 'lucide-react';

/** Single source for /khach-hang area navigation */
export const KHACH_HANG_NAV = [
  { id: 'profile', label: 'Thông tin cá nhân', shortLabel: 'Của tôi', icon: User, path: '/khach-hang' },
  { id: 'pending', label: 'Đơn hàng đã đặt', shortLabel: 'Đã đặt', icon: Package, path: '/khach-hang/pending' },
  { id: 'shipping', label: 'Đơn hàng đang giao', shortLabel: 'Đang giao', icon: Truck, path: '/khach-hang/shipping' },
  { id: 'delivered', label: 'Đơn hàng đã mua', shortLabel: 'Đã mua', icon: CheckCircle, path: '/khach-hang/delivered' },
];
