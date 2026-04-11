import { AdminAuthProvider } from '@/presentation/contexts/AdminAuthContext';

/** Admin auth (and /api/admin/me bootstrap) only mounts for /admin/* — not on the public store. */
export default function AdminSectionLayout({ children }) {
  return <AdminAuthProvider>{children}</AdminAuthProvider>;
}
