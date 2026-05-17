import { prisma } from '@/lib/prisma';
import { requireAdminUser, requireAdminComunidad } from '@/lib/admin-permissions';
import { actualizarIncidenciaAction, asignarProveedorIncidenciaAction, editarIncidenciaAction, eliminarIncidenciaAction } from '../../actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function AdminIncidencias({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  const u = await requireAdminUser();
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const incidencias = await prisma.incidencia.findMany({
    where: { comunidadId },
    include: {
      creador: { select: { nombre: true } },
      proveedorAsignado: { select: { id: true, nombre: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 80,
  });

  const proveedores = await prisma.proveedor.findMany({
    where: u.rolGlobal === 'SUPERADMIN' ? {} : { adminId: u.id, activo: true },
    orderBy: { nombre: 'asc' },
  });

  const estados = ['PENDIENTE', 'APROBADA', 'EN_CURSO', 'RESUELTA', 'CERRADA', 'RECHAZADA'];
  const estadoColor: Record<string, string> = {
    PENDIENTE: 'bg-yellow-100 text-yellow-800',
    APROBADA: 'bg-blue-100 text-blue-800',
    EN_CURSO: 'bg-indigo-100 text-indigo-800',
    RESUELTA: 'bg-emerald-100 text-emerald-800',
    CERRADA: 'bg-slate-100 text-slate-600',
    RECHAZADA: 'bg-red-100 text-red-800',
  };
  const categorias = ['FONTANERIA', 'ELECTRICIDAD', 'ASCENSOR', 'LIMPIEZA', 'JARDINERIA', 'CERRAJERIA', 'PINTURA', 'OTROS'];

  const abiertas = incidencias.filter((i) => ['PENDIENTE', 'APROBADA', 'EN_CURSO'].includes(i.estado));
  const cerradas = incidencias.filter((i) => ['RESUELTA', 'CERRADA', 'RECHAZADA'].includes(i.estado));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <Link href={`/admin/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">🔧 Incidencias</h1>
        </div>
        <Link href="/admin/proveedores" className="text-sm px-3 py-1.5 rounded bg-blue-100 text-blue-700 hover:bg-blue-200">🛠️ Catálogo de proveedores</Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{abiertas.length}</p>
          <p className="text-xs text-slate-500">Abiertas</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{cerradas.length}</p>
          <p className="text-xs text-slate-500">Resueltas</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{proveedores.length}</p>
          <p className="text-xs text-slate-500">Proveedores disponibles</p>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Incidencias abiertas ({abiertas.length})</h2>
        {abiertas.length === 0 ? (
          <p className="text-sm text-emerald-600">✅ Sin incidencias abiertas</p>
        ) : (
          <div className="space-y-3">
            {abiertas.map((inc) => (
              <details key={inc.id} className="border rounded-lg bg-slate-50/40">
                <summary className="cursor-pointer p-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-sm">{inc.titulo}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${estadoColor[inc.estado]}`}>{inc.estado}</span>
                      {inc.proveedorAsignado && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">🛠️ {inc.proveedorAsignado.nombre}</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{inc.categoria} · {inc.creador.nombre} · {new Date(inc.createdAt).toLocaleDateString('es-ES')}</p>
                  </div>
                </summary>

                <div className="px-3 pb-3 space-y-3">
                  <p className="text-sm text-slate-700">{inc.descripcion}</p>
                  {inc.ubicacion && <p className="text-xs text-slate-500">📍 {inc.ubicacion}</p>}

                  <div className="grid md:grid-cols-3 gap-2">
                    <form action={actualizarIncidenciaAction} className="flex items-center gap-2">
                      <input type="hidden" name="incidenciaId" value={inc.id} />
                      <select name="estado" className="input text-xs py-1" defaultValue={inc.estado}>
                        {estados.map((e) => <option key={e} value={e}>{e}</option>)}
                      </select>
                      <button type="submit" className="text-xs px-3 py-1 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Estado</button>
                    </form>

                    <form action={asignarProveedorIncidenciaAction} className="flex items-center gap-2">
                      <input type="hidden" name="incidenciaId" value={inc.id} />
                      <select name="proveedorId" className="input text-xs py-1" defaultValue={inc.proveedorAsignadoId ?? ''}>
                        <option value="">— Sin proveedor —</option>
                        {proveedores.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.especialidad})</option>)}
                      </select>
                      <button type="submit" className="text-xs px-3 py-1 rounded bg-blue-100 text-blue-700 hover:bg-blue-200">Asignar</button>
                    </form>

                    <form action={eliminarIncidenciaAction}>
                      <input type="hidden" name="id" value={inc.id} />
                      <button type="submit" className="text-xs px-3 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 w-full">🗑️ Eliminar</button>
                    </form>
                  </div>

                  <details className="border-t pt-2">
                    <summary className="text-xs text-slate-500 cursor-pointer">Editar incidencia</summary>
                    <form action={editarIncidenciaAction} className="grid grid-cols-2 gap-2 mt-2">
                      <input type="hidden" name="id" value={inc.id} />
                      <input name="titulo" defaultValue={inc.titulo} className="input text-xs col-span-2" required />
                      <select name="categoria" defaultValue={inc.categoria} className="input text-xs">
                        {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input name="ubicacion" defaultValue={inc.ubicacion ?? ''} placeholder="Ubicación" className="input text-xs" />
                      <textarea name="descripcion" defaultValue={inc.descripcion} className="input text-xs col-span-2" rows={2} required />
                      <button type="submit" className="btn-primary text-xs col-span-2">Guardar cambios</button>
                    </form>
                  </details>
                </div>
              </details>
            ))}
          </div>
        )}
      </div>

      {cerradas.length > 0 && (
        <details className="card p-5">
          <summary className="font-semibold text-slate-900 cursor-pointer">Historial cerradas ({cerradas.length})</summary>
          <div className="space-y-2 mt-3">
            {cerradas.map((inc) => (
              <div key={inc.id} className="flex items-center justify-between p-2 rounded bg-slate-50 text-sm">
                <div>
                  <span className="font-medium">{inc.titulo}</span>
                  <span className="text-xs text-slate-500 ml-2">{inc.categoria}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${estadoColor[inc.estado]}`}>{inc.estado}</span>
                  <form action={eliminarIncidenciaAction}>
                    <input type="hidden" name="id" value={inc.id} />
                    <button type="submit" className="text-xs text-red-500 hover:text-red-700">🗑️</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
