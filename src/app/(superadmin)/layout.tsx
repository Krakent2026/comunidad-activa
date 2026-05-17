import { requireSuperAdmin } from '@/lib/admin-permissions';
import SuperAdminSidebar from '@/components/superadmin-sidebar';
import Link from 'next/link';
import { logoutAction } from './superadmin/actions';

export default async function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const u = await requireSuperAdmin();

  return (
    <div className="min-h-screen flex">
      <SuperAdminSidebar />
      <div className="flex-1 flex flex-col">
        <header className="h-14 border-b bg-white flex items-center justify-between px-6">
          <div className="text-sm">
            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-medium">SUPERADMIN</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-700">{u.name ?? u.email}</span>
            <Link href="/preferencias" className="text-xs px-2 py-1 rounded hover:bg-slate-100 text-slate-600" title="Preferencias">⚙️</Link>
            <form action={logoutAction}>
              <button className="btn-secondary text-xs" type="submit">Salir</button>
            </form>
          </div>
        </header>
        <main className="flex-1 p-6 max-w-6xl w-full">{children}</main>
      </div>
    </div>
  );
}
