import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-permissions';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function SuperAdminDashboard() {
  await requireSuperAdmin();

  const ahora = Date.now();
  const ventana5min = new Date(ahora - 5 * 60_000);
  const ventana24h = new Date(ahora - 24 * 60 * 60_000);

  const [
    adminsTotal, adminsActivos,
    comunidadesTotal, comunidadesActivas,
    viviendasTotal,
    usuariosTotal, usuariosActivos,
    presidentes, propietarios, inquilinos,
    incidenciasAbiertas,
    online5, online24h,
    facturasPendientes, facturasVencidas, totalCobrado,
    comunidadesSinAdmin,
  ] = await Promise.all([
    prisma.usuario.count({ where: { rolGlobal: 'ADMIN_FINCAS' } }),
    prisma.usuario.count({ where: { rolGlobal: 'ADMIN_FINCAS', activo: true } }),
    prisma.comunidad.count(),
    prisma.comunidad.count({ where: { activa: true } }),
    prisma.vivienda.count(),
    prisma.usuario.count(),
    prisma.usuario.count({ where: { activo: true } }),
    prisma.miembroComunidad.count({ where: { rol: 'PRESIDENTE', aprobado: true } }),
    prisma.miembroComunidad.count({ where: { rol: 'PROPIETARIO', aprobado: true } }),
    prisma.miembroComunidad.count({ where: { rol: 'INQUILINO', aprobado: true } }),
    prisma.incidencia.count({ where: { estado: { in: ['PENDIENTE', 'APROBADA', 'EN_CURSO'] } } }),
    prisma.usuario.count({ where: { ultimaActividad: { gte: ventana5min } } }),
    prisma.usuario.count({ where: { ultimaActividad: { gte: ventana24h } } }),
    prisma.facturaApp.aggregate({ where: { estado: 'PENDIENTE' }, _sum: { importe: true }, _count: true }),
    prisma.facturaApp.aggregate({ where: { estado: 'VENCIDA' }, _sum: { importe: true }, _count: true }),
    prisma.facturaApp.aggregate({ where: { estado: 'PAGADA' }, _sum: { importe: true }, _count: true }),
    prisma.comunidad.count({ where: { activa: true, admins: { none: { activo: true } } } }),
  ]);

  const recientes = await prisma.usuario.findMany({
    where: { rolGlobal: 'ADMIN_FINCAS' },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, nombre: true, email: true, empresa: true, activo: true, createdAt: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">🛡️ Panel SuperAdmin</h1>
        <p className="text-sm text-slate-500">Administración global de la plataforma</p>
      </div>

      {/* Bloque: USUARIOS */}
      <section>
        <h2 className="text-sm font-semibold text-slate-700 mb-2">👥 Usuarios</h2>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-slate-700">{usuariosActivos}<span className="text-base text-slate-400">/{usuariosTotal}</span></p>
            <p className="text-xs text-slate-500">Total activos</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-blue-600">{adminsActivos}<span className="text-base text-slate-400">/{adminsTotal}</span></p>
            <p className="text-xs text-slate-500">Admins fincas</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-amber-600">{presidentes}</p>
            <p className="text-xs text-slate-500">Presidentes</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-indigo-600">{propietarios}</p>
            <p className="text-xs text-slate-500">Propietarios</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-purple-600">{inquilinos}</p>
            <p className="text-xs text-slate-500">Inquilinos</p>
          </div>
          <div className="card p-3 text-center bg-emerald-50 border-emerald-200">
            <p className="text-2xl font-bold text-emerald-600">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 align-middle mr-1" />
              {online5}
            </p>
            <p className="text-xs text-slate-500">Conectados ahora</p>
          </div>
        </div>
      </section>

      {/* Bloque: COMUNIDADES */}
      <section>
        <h2 className="text-sm font-semibold text-slate-700 mb-2">🏢 Comunidades</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-emerald-600">{comunidadesActivas}<span className="text-base text-slate-400">/{comunidadesTotal}</span></p>
            <p className="text-xs text-slate-500">Activas</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-indigo-600">{viviendasTotal}</p>
            <p className="text-xs text-slate-500">Viviendas</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-amber-600">{incidenciasAbiertas}</p>
            <p className="text-xs text-slate-500">Incidencias abiertas</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-purple-600">{online24h}</p>
            <p className="text-xs text-slate-500">Activos 24 h</p>
          </div>
        </div>
      </section>

      {/* Bloque: FACTURACIÓN */}
      <section>
        <h2 className="text-sm font-semibold text-slate-700 mb-2">💳 Facturación SaaS</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-emerald-600">{(totalCobrado._sum.importe ?? 0).toFixed(2)} €</p>
            <p className="text-xs text-slate-500">Cobrado ({totalCobrado._count})</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-amber-600">{(facturasPendientes._sum.importe ?? 0).toFixed(2)} €</p>
            <p className="text-xs text-slate-500">Pendiente ({facturasPendientes._count})</p>
          </div>
          <div className="card p-3 text-center">
            <p className="text-2xl font-bold text-red-600">{(facturasVencidas._sum.importe ?? 0).toFixed(2)} €</p>
            <p className="text-xs text-slate-500">Vencido ({facturasVencidas._count})</p>
          </div>
        </div>
      </section>

      {/* Accesos rápidos */}
      <div className="grid md:grid-cols-3 gap-4">
        <Link href="/superadmin/admins" className="card p-5 hover:shadow-md hover:border-emerald-300">
          <h2 className="font-semibold text-slate-900">👤 Administradores</h2>
          <p className="text-sm text-slate-500 mt-1">Alta, baja y asignación a comunidades</p>
        </Link>
        <Link href="/superadmin/comunidades" className="card p-5 hover:shadow-md hover:border-emerald-300">
          <h2 className="font-semibold text-slate-900">🏢 Comunidades</h2>
          <p className="text-sm text-slate-500 mt-1">Gestión global y archivado</p>
        </Link>
        <Link href="/superadmin/usuarios" className="card p-5 hover:shadow-md hover:border-emerald-300">
          <h2 className="font-semibold text-slate-900">👥 Usuarios</h2>
          <p className="text-sm text-slate-500 mt-1">Listado completo: presidentes, vecinos, familiares...</p>
        </Link>
        <Link href="/superadmin/conectados" className="card p-5 hover:shadow-md hover:border-emerald-300">
          <h2 className="font-semibold text-slate-900">🟢 Conectados</h2>
          <p className="text-sm text-slate-500 mt-1">Quién está usando la app ahora mismo</p>
        </Link>
        <Link href="/superadmin/facturacion" className="card p-5 hover:shadow-md hover:border-emerald-300">
          <h2 className="font-semibold text-slate-900">💳 Facturación</h2>
          <p className="text-sm text-slate-500 mt-1">Estado de pagos de la plataforma</p>
        </Link>
      </div>

      {comunidadesSinAdmin > 0 && (
        <div className="card p-4 bg-amber-50 border-amber-200">
          <p className="text-sm text-amber-800">⚠️ Hay {comunidadesSinAdmin} comunidad(es) activa(s) sin administrador asignado.</p>
        </div>
      )}

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Admins recientes</h2>
        {recientes.length === 0 ? (
          <p className="text-sm text-slate-500">No hay administradores aún</p>
        ) : (
          <div className="space-y-2">
            {recientes.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm border-b last:border-b-0 pb-2 last:pb-0">
                <div>
                  <span className="font-medium">{a.nombre}</span>
                  <span className="text-xs text-slate-400 ml-2">{a.email}</span>
                  {a.empresa && <span className="text-xs text-slate-400 ml-2">· {a.empresa}</span>}
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${a.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {a.activo ? 'Activo' : 'Inactivo'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
