import { prisma } from '@/lib/prisma';
import { requireAdminUser, getComunidadesAdmin } from '@/lib/admin-permissions';
import { actualizarComunidadAction, archivarComunidadAction, reactivarComunidadAction, desasignarComunidadAction } from '../actions';
import { PROVINCIAS_ES, PAISES } from '@/lib/spain-locations';
import Link from 'next/link';

export default async function AdminComunidadesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; provincia?: string }>;
}) {
  const u = await requireAdminUser();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().toLowerCase();
  const provinciaFiltro = (sp.provincia ?? '').trim();

  let comunidades = await getComunidadesAdmin(u.id);

  if (provinciaFiltro) {
    comunidades = comunidades.filter((c) => c.provincia === provinciaFiltro);
  }
  if (q) {
    comunidades = comunidades.filter((c) =>
      [c.nombre, c.direccion, c.ciudad, c.cp, c.cif ?? '']
        .some((field) => field.toLowerCase().includes(q))
    );
  }

  const detalladas = await Promise.all(
    comunidades.map(async (c) => {
      const [vivs, miembros, com] = await Promise.all([
        prisma.vivienda.count({ where: { comunidadId: c.id } }),
        prisma.miembroComunidad.count({ where: { comunidadId: c.id, aprobado: true } }),
        prisma.comunidad.findUnique({ where: { id: c.id }, select: { activa: true } }),
      ]);
      return { ...c, vivs, miembros, activa: com?.activa ?? true };
    })
  );

  const hayFiltros = q.length > 0 || provinciaFiltro.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">🏘️ Mis Comunidades</h1>
          <p className="text-sm text-slate-500 mt-1">Gestiona el alta, modificación y baja de tus comunidades</p>
        </div>
        <Link href="/admin/comunidades/nueva" className="btn-primary">+ Nueva comunidad</Link>
      </div>

      {/* Filtros */}
      <form method="GET" className="card p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs font-medium text-slate-600">Buscar</label>
          <input name="q" defaultValue={q} placeholder="Nombre, dirección, CP, CIF..." className="input mt-1" />
        </div>
        <div className="min-w-[180px]">
          <label className="text-xs font-medium text-slate-600">Provincia</label>
          <select name="provincia" defaultValue={provinciaFiltro} className="input mt-1">
            <option value="">— Todas —</option>
            {PROVINCIAS_ES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary">🔍 Filtrar</button>
        {hayFiltros && (
          <Link href="/admin/comunidades" className="text-sm text-slate-600 hover:underline">Limpiar</Link>
        )}
      </form>

      <div className="grid gap-4">
        {detalladas.length === 0 && (
          <div className="card p-8 text-center text-slate-500">
            <p className="text-4xl mb-3">🏘️</p>
            {hayFiltros ? (
              <p>No se encontraron comunidades con esos filtros.</p>
            ) : (
              <>
                <p>No gestionas ninguna comunidad todavía.</p>
                <Link href="/admin/comunidades/nueva" className="btn-primary inline-block mt-4">Crear primera comunidad</Link>
              </>
            )}
          </div>
        )}

        {detalladas.map((c) => (
          <details key={c.id} className="card p-5">
            <summary className="cursor-pointer flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏘️</span>
                <div>
                  <h2 className="font-semibold text-slate-900">{c.nombre}</h2>
                  <p className="text-xs text-slate-500">
                    {c.direccion}{c.numero ? ' ' + c.numero : ''}, {c.cp} {c.ciudad}
                    {c.provincia ? ` (${c.provincia})` : ''} · CIF {c.cif ?? '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{c.vivs} viviendas</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">{c.miembros} vecinos</span>
                {!c.activa && <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">Archivada</span>}
                <Link href={`/admin/${c.id}`} className="text-xs px-3 py-1 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Abrir →</Link>
              </div>
            </summary>

            <div className="grid md:grid-cols-2 gap-6 mt-4 pt-4 border-t">
              <form action={actualizarComunidadAction} className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-700">Editar datos</h3>
                <input type="hidden" name="id" value={c.id} />
                <div>
                  <label className="text-xs text-slate-600">Nombre</label>
                  <input name="nombre" defaultValue={c.nombre} className="input" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-600">CIF</label>
                    <input name="cif" defaultValue={c.cif ?? ''} placeholder="CIF" className="input" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-600">País</label>
                    <select name="pais" defaultValue={c.pais ?? 'España'} className="input" required>
                      {PAISES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-600">Provincia</label>
                    <select name="provincia" defaultValue={c.provincia ?? ''} className="input" required>
                      <option value="" disabled>—</option>
                      {PROVINCIAS_ES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-600">Municipio</label>
                    <input name="ciudad" defaultValue={c.ciudad} className="input" required />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-slate-600">CP</label>
                    <input name="cp" defaultValue={c.cp} className="input" required />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-slate-600">Dirección</label>
                    <input name="direccion" defaultValue={c.direccion} className="input" required />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-600">Número</label>
                  <input name="numero" defaultValue={c.numero ?? ''} className="input" placeholder="opcional" />
                </div>
                <button type="submit" className="btn-primary w-full">Guardar cambios</button>
              </form>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-700">Acciones</h3>
                {c.activa ? (
                  <form action={archivarComunidadAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className="w-full px-3 py-2 rounded bg-amber-100 text-amber-800 hover:bg-amber-200 text-sm">
                      📦 Archivar comunidad
                    </button>
                    <p className="text-xs text-slate-400 mt-1">No se borran datos. Se marcará como archivada.</p>
                  </form>
                ) : (
                  <form action={reactivarComunidadAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className="w-full px-3 py-2 rounded bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-sm">
                      ▶️ Reactivar comunidad
                    </button>
                  </form>
                )}
                <form action={desasignarComunidadAction}>
                  <input type="hidden" name="comunidadId" value={c.id} />
                  <button type="submit" className="w-full px-3 py-2 rounded bg-red-50 text-red-700 hover:bg-red-100 text-sm border border-red-200">
                    🚫 Dejar de gestionar
                  </button>
                  <p className="text-xs text-slate-400 mt-1">Desasignarte como administrador. La comunidad seguirá existiendo.</p>
                </form>
              </div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
