import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-permissions';
import {
  crearAdminFincasAction,
  actualizarAdminFincasAction,
  cambiarPasswordAdminAction,
  activarAdminAction,
  eliminarAdminAction,
} from '../actions';

export default async function SuperAdminAdmins() {
  await requireSuperAdmin();

  const admins = await prisma.usuario.findMany({
    where: { rolGlobal: 'ADMIN_FINCAS' },
    include: {
      comunidadesAdmin: {
        where: { activo: true },
        include: { comunidad: { select: { id: true, nombre: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">👤 Administradores de fincas</h1>
        <p className="text-sm text-slate-500">Alta, modificación y baja de cuentas ADMIN_FINCAS</p>
      </div>

      <details className="card p-5" open>
        <summary className="font-semibold text-slate-900 cursor-pointer">+ Crear nuevo administrador</summary>
        <form action={crearAdminFincasAction} className="grid md:grid-cols-2 gap-3 mt-4">
          <input name="nombre" placeholder="Nombre completo" className="input" required />
          <input name="email" type="email" placeholder="Email (login)" className="input" required />
          <input name="password" type="password" placeholder="Contraseña inicial (mín. 6)" className="input" required minLength={6} />
          <input name="telefono" placeholder="Teléfono" className="input" />
          <input name="empresa" placeholder="Empresa / Despacho" className="input md:col-span-2" />
          <button type="submit" className="btn-primary md:col-span-2">Crear administrador</button>
        </form>
      </details>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Administradores ({admins.length})</h2>
        {admins.length === 0 ? (
          <p className="text-sm text-slate-500">No hay administradores creados</p>
        ) : (
          <div className="space-y-3">
            {admins.map((a) => (
              <details key={a.id} className="border rounded-lg bg-slate-50/40">
                <summary className="cursor-pointer p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{a.nombre}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${a.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                        {a.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{a.email}{a.empresa && ` · ${a.empresa}`}</p>
                  </div>
                  <span className="text-xs text-slate-500">🏢 {a.comunidadesAdmin.length}</span>
                </summary>

                <div className="p-3 pt-0 space-y-3">
                  {a.comunidadesAdmin.length > 0 && (
                    <div className="text-xs">
                      <p className="text-slate-500 mb-1">Comunidades asignadas:</p>
                      <div className="flex flex-wrap gap-1">
                        {a.comunidadesAdmin.map((ac) => (
                          <span key={ac.comunidad.id} className="px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                            {ac.comunidad.nombre}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <form action={actualizarAdminFincasAction} className="grid md:grid-cols-2 gap-2 border-t pt-3">
                    <input type="hidden" name="id" value={a.id} />
                    <input name="nombre" defaultValue={a.nombre} className="input text-xs" required />
                    <input name="telefono" defaultValue={a.telefono ?? ''} placeholder="Teléfono" className="input text-xs" />
                    <input name="empresa" defaultValue={a.empresa ?? ''} placeholder="Empresa" className="input text-xs md:col-span-2" />
                    <button type="submit" className="btn-primary text-xs md:col-span-2">Guardar datos</button>
                  </form>

                  <form action={cambiarPasswordAdminAction} className="flex items-center gap-2 border-t pt-3">
                    <input type="hidden" name="id" value={a.id} />
                    <input name="password" type="password" placeholder="Nueva contraseña (mín. 6)" minLength={6} className="input text-xs flex-1" required />
                    <button type="submit" className="text-xs px-3 py-1 rounded bg-amber-100 text-amber-700 hover:bg-amber-200">🔑 Cambiar</button>
                  </form>

                  <div className="flex gap-2 border-t pt-3">
                    <form action={activarAdminAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="activo" value={(!a.activo).toString()} />
                      <button type="submit" className={`text-xs px-3 py-1 rounded ${a.activo ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}`}>
                        {a.activo ? '⏸️ Desactivar' : '▶️ Activar'}
                      </button>
                    </form>
                    <form action={eliminarAdminAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" className="text-xs px-3 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200">🗑️ Eliminar</button>
                    </form>
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
