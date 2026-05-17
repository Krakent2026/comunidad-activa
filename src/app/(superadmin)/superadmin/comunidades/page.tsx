import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-permissions';
import { asignarAdminAComunidadAction, desasignarAdminDeComunidadAction, eliminarComunidadGlobalAction } from '../actions';
import { PROVINCIAS_ES } from '@/lib/spain-locations';
import Link from 'next/link';

export default async function SuperAdminComunidades({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; provincia?: string; cp?: string }>;
}) {
  await requireSuperAdmin();

  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const provinciaFiltro = (sp.provincia ?? '').trim();
  const cpFiltro = (sp.cp ?? '').trim();
  const hayFiltros = q.length > 0 || provinciaFiltro.length > 0 || cpFiltro.length > 0;

  const conditions: Array<Record<string, unknown>> = [];
  if (q) {
    conditions.push({
      OR: [
        { nombre: { contains: q } },
        { direccion: { contains: q } },
        { ciudad: { contains: q } },
        { cif: { contains: q } },
      ],
    });
  }
  if (provinciaFiltro) conditions.push({ provincia: provinciaFiltro });
  if (cpFiltro) conditions.push({ cp: { startsWith: cpFiltro } });

  const comunidades = await prisma.comunidad.findMany({
    where: conditions.length > 0 ? { AND: conditions } : undefined,
    include: {
      admins: { where: { activo: true }, include: { admin: { select: { id: true, nombre: true, email: true } } } },
      _count: { select: { viviendas: true, miembros: true } },
    },
    orderBy: [{ activa: 'desc' }, { provincia: 'asc' }, { nombre: 'asc' }],
  });

  const adminsDisponibles = await prisma.usuario.findMany({
    where: { rolGlobal: 'ADMIN_FINCAS', activo: true },
    select: { id: true, nombre: true, empresa: true },
    orderBy: { nombre: 'asc' },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">🏢 Comunidades</h1>
        <p className="text-sm text-slate-500">Asignación de administradores y gestión global</p>
      </div>

      <form method="GET" className="card p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs font-medium text-slate-600">Buscar</label>
          <input name="q" defaultValue={q} placeholder="Nombre, dirección, CIF..." className="input mt-1" />
        </div>
        <div className="min-w-[180px]">
          <label className="text-xs font-medium text-slate-600">Provincia</label>
          <select name="provincia" defaultValue={provinciaFiltro} className="input mt-1">
            <option value="">— Todas —</option>
            {PROVINCIAS_ES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="min-w-[120px]">
          <label className="text-xs font-medium text-slate-600">CP</label>
          <input name="cp" defaultValue={cpFiltro} placeholder="28001" className="input mt-1" />
        </div>
        <button type="submit" className="btn-primary">🔍 Filtrar</button>
        {hayFiltros && (
          <Link href="/superadmin/comunidades" className="text-sm text-slate-600 hover:underline">Limpiar</Link>
        )}
      </form>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Listado ({comunidades.length})</h2>
        <div className="space-y-3">
          {comunidades.map((c) => (
            <details key={c.id} className={`border rounded-lg ${c.activa ? 'bg-slate-50/40' : 'bg-slate-100 opacity-70'}`}>
              <summary className="cursor-pointer p-3 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{c.nombre}</span>
                    {!c.activa && <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">Archivada</span>}
                  </div>
                  <p className="text-xs text-slate-500">
                    📍 {c.direccion}{c.numero ? ' ' + c.numero : ''}, {c.cp} {c.ciudad}
                    {c.provincia ? ` (${c.provincia})` : ''} · 🏠 {c._count.viviendas} viviendas · 👥 {c._count.miembros} vecinos
                  </p>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">👤 {c.admins.length} admin(s)</span>
              </summary>

              <div className="p-3 pt-0 space-y-3">
                {c.admins.length > 0 ? (
                  <div className="space-y-1 border-t pt-3">
                    <p className="text-xs text-slate-500">Admins asignados:</p>
                    {c.admins.map((ac) => (
                      <div key={ac.admin.id} className="flex items-center justify-between p-2 rounded bg-white border text-sm">
                        <div>
                          <span className="font-medium">{ac.admin.nombre}</span>
                          <span className="text-xs text-slate-400 ml-2">{ac.admin.email}</span>
                        </div>
                        <form action={desasignarAdminDeComunidadAction}>
                          <input type="hidden" name="adminId" value={ac.admin.id} />
                          <input type="hidden" name="comunidadId" value={c.id} />
                          <button type="submit" className="text-xs px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100">Desasignar</button>
                        </form>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-amber-700 border-t pt-3">⚠️ Sin administrador asignado</p>
                )}

                <form action={asignarAdminAComunidadAction} className="flex items-center gap-2 border-t pt-3">
                  <input type="hidden" name="comunidadId" value={c.id} />
                  <select name="adminId" className="input text-xs flex-1" required>
                    <option value="">Asignar admin...</option>
                    {adminsDisponibles
                      .filter((a) => !c.admins.some((ac) => ac.admin.id === a.id))
                      .map((a) => (
                        <option key={a.id} value={a.id}>{a.nombre}{a.empresa ? ` (${a.empresa})` : ''}</option>
                      ))}
                  </select>
                  <button type="submit" className="text-xs px-3 py-1 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Asignar</button>
                </form>

                <form action={eliminarComunidadGlobalAction} className="border-t pt-3">
                  <input type="hidden" name="id" value={c.id} />
                  <button type="submit" className="text-xs px-3 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200">
                    🗑️ Eliminar comunidad permanentemente
                  </button>
                  <p className="text-[10px] text-slate-400 mt-1">⚠️ Borra todos los datos asociados (viviendas, finanzas, etc.)</p>
                </form>
              </div>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
