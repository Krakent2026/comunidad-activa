import { redirect } from 'next/navigation';
import { requireAdminUser, getComunidadesAdmin } from '@/lib/admin-permissions';
import AdminSidebar from '@/components/admin-sidebar';
import { logoutAction } from './admin/actions';
import Link from 'next/link';

function initials(name: string | null | undefined, email: string) {
  const base = (name?.trim() || email).split(/[\s@.]+/).filter(Boolean);
  return (base[0]?.[0] ?? '?').toUpperCase() + (base[1]?.[0]?.toUpperCase() ?? '');
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let u;
  try {
    u = await requireAdminUser();
  } catch {
    redirect('/dashboard');
  }

  const comunidades = await getComunidadesAdmin(u.id);

  return (
    <div className="min-h-screen flex bg-app-bg">
      <AdminSidebar comunidades={comunidades} />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex flex-col leading-tight min-w-0">
              <span className="text-[11px] uppercase tracking-wider text-slate-400">Administrador</span>
              <span className="font-semibold text-slate-900 truncate">{comunidades.length} comunidades</span>
            </div>
            <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
              🏢 ADMIN FINCAS
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="grid place-items-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Panel general"
            >
              <span className="text-lg">📊</span>
            </Link>
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="grid place-items-center w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-xs font-semibold shadow-sm">
                {initials(u.name, u.email!)}
              </div>
              <div className="hidden sm:flex flex-col leading-tight">
                <span className="text-sm font-medium text-slate-900">{u.name ?? u.email}</span>
                <span className="text-[11px] text-slate-500">{u.email}</span>
              </div>
              <Link
                href="/preferencias"
                className="text-xs px-2 py-1 rounded hover:bg-slate-100 text-slate-600"
                title="Preferencias"
              >
                ⚙️
              </Link>
              <form action={logoutAction}>
                <button className="btn-ghost text-xs ml-1" type="submit" title="Cerrar sesión">
                  Salir
                </button>
              </form>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8 mx-auto max-w-7xl w-full animate-fade-in">{children}</main>
      </div>
    </div>
  );
}
