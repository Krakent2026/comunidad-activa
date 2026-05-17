import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-permissions';
import { toggleUsuarioActivoAction, eliminarUsuarioAction } from '../actions';
import Link from 'next/link';

const ROLES_GLOBAL = ['', 'USUARIO', 'ADMIN_FINCAS', 'SUPERADMIN'] as const;
const ROLES_COM = ['', 'PRESIDENTE', 'VICEPRESIDENTE', 'SECRETARIO', 'TESORERO', 'PROPIETARIO', 'INQUILINO', 'INVITADO'] as const;

export default async function SuperAdminUsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; rolGlobal?: string; rolCom?: string; activo?: string }>;
}) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const rolGlobalF = (sp.rolGlobal ?? '').trim();
  const rolComF = (sp.rolCom ?? '').trim();
  const activoF = (sp.activo ?? '').trim();

  // KPIs por rol global
  const [totalUsuarios, totalActivos, adminsFincas, superadmins, propietarios, inquilinos, presidentes] = await Promise.all([
    prisma.usuario.count(),
    prisma.usuario.count({ where: { activo: true } }),
    prisma.usuario.count({ where: { rolGlobal: 'ADMIN_FINCAS' } }),
    prisma.usuario.count({ where: { rolGlobal: 'SUPERADMIN' } }),
    prisma.miembroComunidad.count({ where: { rol: 'PROPIETARIO', aprobado: true } }),
    prisma.miembroComunidad.count({ where: { rol: 'INQUILINO', aprobado: true } }),
    prisma.miembroComunidad.count({ where: { rol: 'PRESIDENTE', aprobado: true } }),
  ]);

  const where: Record<string, unknown> = {};
  if (q) {
    where.OR = [
      { nombre: { contains: q } },
      { email: { contains: q } },
      { telefono: { contains: q } },
    ];
  }
  if (rolGlobalF) where.rolGlobal = rolGlobalF;
  if (activoF === 'si') where.activo = true;
  if (activoF === 'no') where.activo = false;
  if (rolComF) {
    where.miembros = { some: { rol: rolComF, aprobado: true } };
  }

  const usuarios = await prisma.usuario.findMany({
    where,
    select: {
      id: true, nombre: true, email: true, telefono: true, rolGlobal: true,
      activo: true, ultimaActividad: true, createdAt: true,
      miembros: {
        where: { aprobado: true },
        select: { rol: true, comunidad: { select: { nombre: true } } },
      },
    },
    orderBy: [{ activo: 'desc' }, { createdAt: 'desc' }],
    take: 200,
  });

  const hayFiltros = q || rolGlobalF || rolComF || activoF;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">👥 Usuarios de la plataforma</h1>
        <p className="text-sm text-slate-500">Gestión global de todos los usuarios dados de alta</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-slate-700">{totalUsuarios}</p>
          <p className="text-[10px] text-slate-500 uppercase">Total</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-emerald-600">{totalActivos}</p>
          <p className="text-[10px] text-slate-500 uppercase">Activos</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-red-600">{superadmins}</p>
          <p className="text-[10px] text-slate-500 uppercase">SuperAdmins</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-blue-600">{adminsFincas}</p>
          <p className="text-[10px] text-slate-500 uppercase">Admins fincas</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-amber-600">{presidentes}</p>
          <p className="text-[10px] text-slate-500 uppercase">Presidentes</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-indigo-600">{propietarios}</p>
          <p className="text-[10px] text-slate-500 uppercase">Propietarios</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-purple-600">{inquilinos}</p>
          <p className="text-[10px] text-slate-500 uppercase">Inquilinos</p>
        </div>
      </div>

      {/* Filtros */}
      <form method="GET" className="card p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs font-medium text-slate-600">Buscar</label>
          <input name="q" defaultValue={q} placeholder="Nombre, email, teléfono..." className="input mt-1" />
        </div>
        <div className="min-w-[150px]">
          <label className="text-xs font-medium text-slate-600">Rol global</label>
          <select name="rolGlobal" defaultValue={rolGlobalF} className="input mt-1">
            {ROLES_GLOBAL.map((r) => <option key={r} value={r}>{r || '— Todos —'}</option>)}
          </select>
        </div>
        <div className="min-w-[150px]">
          <label className="text-xs font-medium text-slate-600">Rol en comunidad</label>
          <select name="rolCom" defaultValue={rolComF} className="input mt-1">
            {ROLES_COM.map((r) => <option key={r} value={r}>{r || '— Cualquiera —'}</option>)}
          </select>
        </div>
        <div className="min-w-[120px]">
          <label className="text-xs font-medium text-slate-600">Estado</label>
          <select name="activo" defaultValue={activoF} className="input mt-1">
            <option value="">— Todos —</option>
            <option value="si">Activos</option>
            <option value="no">Inactivos</option>
          </select>
        </div>
        <button type="submit" className="btn-primary">🔍 Filtrar</button>
        {hayFiltros && <Link href="/superadmin/usuarios" className="text-sm text-slate-600 hover:underline">Limpiar</Link>}
      </form>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Resultados ({usuarios.length})</h2>
        {usuarios.length === 0 ? (
          <p className="text-sm text-slate-500">No hay usuarios con esos filtros.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500 border-b">
                <tr>
                  <th className="py-2">Usuario</th>
                  <th>Rol global</th>
                  <th>Roles comunidad</th>
                  <th>Última actividad</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => {
                  const onlineMs = u.ultimaActividad ? Date.now() - new Date(u.ultimaActividad).getTime() : Infinity;
                  const online = onlineMs < 5 * 60_000;
                  return (
                    <tr key={u.id} className="border-b last:border-b-0">
                      <td className="py-2">
                        <div className="font-medium">{u.nombre}</div>
                        <div className="text-xs text-slate-400">{u.email}</div>
                      </td>
                      <td>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${u.rolGlobal === 'SUPERADMIN' ? 'bg-red-100 text-red-700' : u.rolGlobal === 'ADMIN_FINCAS' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                          {u.rolGlobal}
                        </span>
                      </td>
                      <td className="text-xs text-slate-600">
                        {u.miembros.length === 0 ? '—' : u.miembros.map((m, i) => (
                          <span key={i} className="inline-block mr-1 mb-1 px-1.5 py-0.5 rounded bg-slate-100">
                            {m.rol} <span className="text-slate-400">{m.comunidad.nombre}</span>
                          </span>
                        ))}
                      </td>
                      <td className="text-xs">
                        {u.ultimaActividad ? (
                          <>
                            {online && <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1" />}
                            {new Date(u.ultimaActividad).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
                          </>
                        ) : (
                          <span className="text-slate-400">Nunca</span>
                        )}
                      </td>
                      <td>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${u.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <form action={toggleUsuarioActivoAction}>
                            <input type="hidden" name="id" value={u.id} />
                            <input type="hidden" name="activo" value={u.activo ? 'false' : 'true'} />
                            <button type="submit" className="text-xs px-2 py-1 rounded bg-amber-50 text-amber-700 hover:bg-amber-100">
                              {u.activo ? 'Desactivar' : 'Activar'}
                            </button>
                          </form>
                          {u.rolGlobal !== 'SUPERADMIN' && (
                            <form action={eliminarUsuarioAction}>
                              <input type="hidden" name="id" value={u.id} />
                              <button type="submit" className="text-xs px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100">🗑️</button>
                            </form>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
