import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import { crearViviendaAction, editarViviendaAction, eliminarViviendaAction, aprobarMiembroAction, rechazarMiembroAction } from '../../actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function AdminCenso({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const viviendas = await prisma.vivienda.findMany({
    where: { comunidadId },
    include: {
      miembros: {
        where: { aprobado: true },
        include: { usuario: { select: { id: true, nombre: true, email: true, telefono: true } } },
      },
    },
    orderBy: { identificador: 'asc' },
  });

  const pendientes = await prisma.miembroComunidad.findMany({
    where: { comunidadId, aprobado: false },
    include: {
      usuario: { select: { nombre: true, email: true } },
      vivienda: { select: { identificador: true } },
    },
  });

  const totalCoef = viviendas.reduce((s, v) => s + v.coeficiente, 0);

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">🏠 Censo de Viviendas</h1>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{viviendas.length}</p>
          <p className="text-xs text-slate-500">Viviendas</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{viviendas.reduce((s, v) => s + v.miembros.length, 0)}</p>
          <p className="text-xs text-slate-500">Vecinos activos</p>
        </div>
        <div className="card p-4 text-center">
          <p className={`text-2xl font-bold ${Math.abs(totalCoef - 100) < 0.1 ? 'text-emerald-600' : 'text-amber-600'}`}>{totalCoef.toFixed(1)}%</p>
          <p className="text-xs text-slate-500">Total coeficientes</p>
        </div>
      </div>

      {pendientes.length > 0 && (
        <div className="card p-5 border-l-4 border-amber-400">
          <h2 className="font-semibold text-amber-800 mb-3">⏳ Solicitudes pendientes ({pendientes.length})</h2>
          <div className="space-y-2">
            {pendientes.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-2 rounded bg-amber-50 text-sm">
                <div>
                  <span className="font-medium">{p.usuario.nombre}</span>
                  <span className="text-xs text-slate-500 ml-2">{p.usuario.email}</span>
                  {p.vivienda && <span className="text-xs text-slate-500 ml-2">🏠 {p.vivienda.identificador}</span>}
                </div>
                <div className="flex gap-1">
                  <form action={aprobarMiembroAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <button type="submit" className="text-xs px-2 py-1 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200">✅ Aprobar</button>
                  </form>
                  <form action={rechazarMiembroAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <button type="submit" className="text-xs px-2 py-1 rounded bg-red-100 text-red-700 hover:bg-red-200">❌ Rechazar</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <details className="card p-5">
        <summary className="font-semibold text-slate-900 cursor-pointer">+ Añadir vivienda</summary>
        <form action={crearViviendaAction} className="space-y-3 mt-4 max-w-md">
          <input type="hidden" name="comunidadId" value={comunidadId} />
          <input name="identificador" placeholder="Identificador (ej: 3ºC)" className="input" required />
          <div className="grid grid-cols-2 gap-3">
            <input name="portal" placeholder="Portal" className="input" />
            <input name="planta" placeholder="Planta" className="input" />
          </div>
          <input name="coeficiente" type="number" step="0.01" min="0" max="100" placeholder="Coeficiente %" className="input" required />
          <button type="submit" className="btn-primary w-full">Añadir vivienda</button>
        </form>
      </details>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Viviendas ({viviendas.length})</h2>
        <div className="space-y-3">
          {viviendas.map((v) => (
            <details key={v.id} className="border rounded-lg bg-slate-50/40">
              <summary className="cursor-pointer flex items-center justify-between p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm">🏠 {v.identificador}</span>
                  {v.portal && <span className="text-xs text-slate-400">P. {v.portal}</span>}
                  {v.planta && <span className="text-xs text-slate-400">Pl. {v.planta}</span>}
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{v.coeficiente}%</span>
                  {v.miembros.length > 0 && (
                    <span className="text-xs text-emerald-700">👥 {v.miembros.length}</span>
                  )}
                </div>
              </summary>

              <div className="px-3 pb-3 space-y-3">
                {v.miembros.length > 0 && (
                  <div className="space-y-1">
                    {v.miembros.map((m) => (
                      <div key={m.id} className="text-xs flex items-center gap-2 flex-wrap p-2 bg-white border rounded">
                        <span className="font-medium">{m.usuario.nombre}</span>
                        <span className="text-slate-400">{m.usuario.email}</span>
                        {m.usuario.telefono && <span className="text-slate-400">📞 {m.usuario.telefono}</span>}
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${m.rol === 'PRESIDENTE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{m.rol}</span>
                        <Link href={`/admin/mensajes/${comunidadId}/${m.usuario.id}`} className="ml-auto text-emerald-600 hover:underline">✉️ Mensaje</Link>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-3">
                  <form action={editarViviendaAction} className="space-y-2">
                    <input type="hidden" name="id" value={v.id} />
                    <input name="identificador" defaultValue={v.identificador} className="input text-xs" required />
                    <div className="grid grid-cols-2 gap-2">
                      <input name="portal" defaultValue={v.portal ?? ''} placeholder="Portal" className="input text-xs" />
                      <input name="planta" defaultValue={v.planta ?? ''} placeholder="Planta" className="input text-xs" />
                    </div>
                    <input name="coeficiente" type="number" step="0.01" defaultValue={v.coeficiente} className="input text-xs" required />
                    <button type="submit" className="btn-primary text-xs w-full">Guardar</button>
                  </form>
                  <form action={eliminarViviendaAction}>
                    <input type="hidden" name="id" value={v.id} />
                    <button type="submit" className="w-full px-3 py-2 rounded bg-red-50 text-red-700 hover:bg-red-100 text-xs border border-red-200">
                      🗑️ Eliminar vivienda
                    </button>
                    <p className="text-[10px] text-slate-400 mt-1">⚠️ Se eliminarán también las cuotas asociadas.</p>
                  </form>
                </div>
              </div>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
