import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import Sidebar from '@/components/sidebar';
import { logoutAction } from './actions';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();

  // SUPERADMIN tiene su propio layout
  if (u.rolGlobal === 'SUPERADMIN') {
    redirect('/superadmin');
  }
  // Admin de fincas tiene su propio layout
  if (u.rolGlobal === 'ADMIN_FINCAS') {
    redirect('/admin');
  }

  const m = await getActiveMembership(u.id);
  if (!m) redirect('/onboarding');

  const noLeidas = await prisma.notificacion.count({
    where: { usuarioId: u.id, leida: false },
  });

  return (
    <div className="min-h-screen flex">
      <Sidebar noLeidas={noLeidas} />
      <div className="flex-1 flex flex-col">
        <header className="h-14 border-b bg-white flex items-center justify-between px-6">
          <div className="text-sm">
            <span className="text-slate-500">Comunidad:</span>{' '}
            <span className="font-medium">{m.comunidad.nombre}</span>
            {m.vivienda && <span className="text-slate-500"> · Vivienda {m.vivienda.identificador}</span>}
            <span className="ml-3 badge bg-brand-100 text-brand-700">{m.rol}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-700">{u.name ?? u.email}</span>
            <a href="/preferencias" className="text-xs px-2 py-1 rounded hover:bg-slate-100 text-slate-600" title="Preferencias">⚙️</a>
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
