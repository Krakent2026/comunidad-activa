import { prisma } from '@/lib/prisma';
import { requireAdminUser } from '@/lib/admin-permissions';
import { crearProveedorAction, editarProveedorAction, eliminarProveedorAction } from '../actions';

const especialidades = ['FONTANERIA', 'ELECTRICIDAD', 'ASCENSOR', 'LIMPIEZA', 'JARDINERIA', 'CERRAJERIA', 'PINTURA', 'CLIMATIZACION', 'CONSTRUCCION', 'OTROS'];

export default async function ProveedoresGlobalPage() {
  const u = await requireAdminUser();
  const proveedores = await prisma.proveedor.findMany({
    where: u.rolGlobal === 'SUPERADMIN' ? {} : { adminId: u.id },
    include: { incidenciasAsignadas: { select: { id: true } } },
    orderBy: { nombre: 'asc' },
  });

  const porEspecialidad = especialidades
    .map((e) => ({ esp: e, items: proveedores.filter((p) => p.especialidad === e) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">🛠️ Catálogo de Proveedores</h1>
        <p className="text-sm text-slate-500 mt-1">Base de datos común para todas tus comunidades</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{proveedores.length}</p>
          <p className="text-xs text-slate-500">Proveedores totales</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{proveedores.filter((p) => p.activo).length}</p>
          <p className="text-xs text-slate-500">Activos</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{proveedores.reduce((s, p) => s + p.incidenciasAsignadas.length, 0)}</p>
          <p className="text-xs text-slate-500">Incidencias asignadas</p>
        </div>
      </div>

      <details className="card p-5">
        <summary className="font-semibold text-slate-900 cursor-pointer">+ Añadir proveedor</summary>
        <form action={crearProveedorAction} className="grid md:grid-cols-2 gap-3 mt-4">
          <input name="nombre" placeholder="Nombre / empresa" className="input" required />
          <select name="especialidad" className="input" required>
            <option value="">Especialidad...</option>
            {especialidades.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
          <input name="nif" placeholder="NIF / CIF" className="input" />
          <input name="telefono" placeholder="Teléfono" className="input" />
          <input name="email" type="email" placeholder="Email" className="input" />
          <input name="direccion" placeholder="Dirección" className="input" />
          <textarea name="notas" placeholder="Notas (servicios, valoración, etc.)" className="input md:col-span-2" rows={2} />
          <button type="submit" className="btn-primary md:col-span-2">Añadir proveedor</button>
        </form>
      </details>

      {porEspecialidad.length === 0 && (
        <div className="card p-8 text-center text-slate-500">
          <p className="text-4xl mb-3">🛠️</p>
          <p>Aún no tienes proveedores en tu catálogo.</p>
        </div>
      )}

      {porEspecialidad.map(({ esp, items }) => (
        <div key={esp} className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
            {esp}
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100">{items.length}</span>
          </h2>
          <div className="space-y-3">
            {items.map((p) => (
              <details key={p.id} className="border border-slate-200 rounded-lg p-3 bg-slate-50/40">
                <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-medium text-slate-900">{p.nombre}</span>
                    {p.nif && <span className="text-xs text-slate-500 ml-2">{p.nif}</span>}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    {p.telefono && <span>📞 {p.telefono}</span>}
                    {p.email && <span>✉️ {p.email}</span>}
                    {p.incidenciasAsignadas.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">{p.incidenciasAsignadas.length} incidencias</span>
                    )}
                  </div>
                </summary>
                <div className="grid md:grid-cols-2 gap-4 mt-4 pt-3 border-t">
                  <form action={editarProveedorAction} className="space-y-2">
                    <input type="hidden" name="id" value={p.id} />
                    <input name="nombre" defaultValue={p.nombre} className="input text-sm" required />
                    <select name="especialidad" defaultValue={p.especialidad} className="input text-sm" required>
                      {especialidades.map((e) => <option key={e} value={e}>{e}</option>)}
                    </select>
                    <input name="nif" defaultValue={p.nif ?? ''} placeholder="NIF" className="input text-sm" />
                    <input name="telefono" defaultValue={p.telefono ?? ''} placeholder="Teléfono" className="input text-sm" />
                    <input name="email" defaultValue={p.email ?? ''} type="email" placeholder="Email" className="input text-sm" />
                    <input name="direccion" defaultValue={p.direccion ?? ''} placeholder="Dirección" className="input text-sm" />
                    <textarea name="notas" defaultValue={p.notas ?? ''} placeholder="Notas" className="input text-sm" rows={2} />
                    <button type="submit" className="btn-primary text-sm w-full">Guardar</button>
                  </form>
                  <div className="space-y-3">
                    {p.notas && <p className="text-xs text-slate-600 bg-white border rounded p-2">📝 {p.notas}</p>}
                    {p.direccion && <p className="text-xs text-slate-500">📍 {p.direccion}</p>}
                    <form action={eliminarProveedorAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit" className="w-full px-3 py-2 rounded bg-red-50 text-red-700 hover:bg-red-100 text-sm border border-red-200">
                        🗑️ Eliminar proveedor
                      </button>
                    </form>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
