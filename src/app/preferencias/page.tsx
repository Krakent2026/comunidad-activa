import { requireUser } from '@/lib/permissions';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { cambiarMiPasswordAction, actualizarMiPerfilAction } from '../(auth)/password-actions';

export default async function PreferenciasPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await requireUser();
  const sp = await searchParams;
  const dbUser = await prisma.usuario.findUnique({
    where: { id: u.id },
    select: { email: true, nombre: true, telefono: true, idioma: true },
  });

  const backHref =
    u.rolGlobal === 'SUPERADMIN' ? '/superadmin' : u.rolGlobal === 'ADMIN_FINCAS' ? '/admin' : '/dashboard';

  const rolLabel =
    u.rolGlobal === 'SUPERADMIN'
      ? '🛡️ SuperAdmin'
      : u.rolGlobal === 'ADMIN_FINCAS'
        ? '👤 Admin de Fincas'
        : '👥 Usuario';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="h-14 border-b bg-white flex items-center justify-between px-6">
        <Link href={backHref} className="text-sm text-emerald-600 hover:underline">← Volver</Link>
        <span className="text-sm text-slate-700">{u.name ?? u.email}</span>
      </header>

      <main className="max-w-2xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">⚙️ Preferencias</h1>
          <p className="text-sm text-slate-500 mt-1">
            Gestiona tus datos personales y la seguridad de tu cuenta. Rol actual:{' '}
            <span className="font-medium">{rolLabel}</span>
          </p>
        </div>

        {sp.ok && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
            ✅ {sp.ok}
          </div>
        )}
        {sp.error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            ⚠️ {sp.error}
          </div>
        )}

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Datos personales</h2>
          <form action={actualizarMiPerfilAction} className="space-y-3">
            <div>
              <label className="label">Email</label>
              <input className="input bg-slate-50" value={dbUser?.email ?? u.email ?? ''} disabled />
              <p className="text-xs text-slate-400 mt-1">El email no se puede modificar.</p>
            </div>
            <div>
              <label className="label">Nombre</label>
              <input className="input" name="nombre" defaultValue={dbUser?.nombre ?? u.name ?? ''} required minLength={2} />
            </div>
            <div>
              <label className="label">Teléfono</label>
              <input className="input" name="telefono" defaultValue={dbUser?.telefono ?? ''} placeholder="600 000 000" />
            </div>
            <div>
              <label className="label">Idioma</label>
              <select className="input" name="idioma" defaultValue={dbUser?.idioma ?? 'es'}>
                <option value="es">Español</option>
                <option value="ca">Català</option>
                <option value="en">English</option>
              </select>
            </div>
            <button className="btn-primary w-full" type="submit">Guardar cambios</button>
          </form>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-1">🔐 Cambiar contraseña</h2>
          <p className="text-xs text-slate-500 mb-4">
            Por seguridad, al cambiar tu contraseña se cerrará tu sesión actual y deberás iniciar sesión de nuevo.
          </p>
          <form action={cambiarMiPasswordAction} className="space-y-3">
            <div>
              <label className="label">Contraseña actual</label>
              <input
                className="input"
                name="actual"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="label">Nueva contraseña</label>
              <input
                className="input"
                name="nueva"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
              />
            </div>
            <div>
              <label className="label">Confirmar nueva contraseña</label>
              <input
                className="input"
                name="confirmar"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Repite la contraseña"
              />
            </div>
            <button className="btn-primary w-full" type="submit">Cambiar contraseña</button>
          </form>
        </div>
      </main>
    </div>
  );
}
