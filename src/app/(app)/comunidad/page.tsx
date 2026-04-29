import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta, isPresidente } from '@/lib/permissions';
import { aprobarMiembroAction, cambiarRolAction, crearViviendaAction } from './actions';

const ROLES = ['PRESIDENTE', 'VICEPRESIDENTE', 'SECRETARIO', 'TESORERO', 'PROPIETARIO', 'INQUILINO', 'INVITADO'];

export default async function ComunidadPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const cId = m.comunidadId;
  const junta = isJunta(m.rol);
  const pres = isPresidente(m.rol);

  const [comunidad, viviendas, miembros, pendientes] = await Promise.all([
    prisma.comunidad.findUnique({ where: { id: cId } }),
    prisma.vivienda.findMany({
      where: { comunidadId: cId },
      orderBy: { identificador: 'asc' },
      include: { miembros: { include: { usuario: true } } },
    }),
    prisma.miembroComunidad.findMany({
      where: { comunidadId: cId, aprobado: true },
      include: { usuario: true, vivienda: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.miembroComunidad.findMany({
      where: { comunidadId: cId, aprobado: false },
      include: { usuario: true, vivienda: true },
    }),
  ]);

  const totalCoef = viviendas.reduce((a, v) => a + v.coeficiente, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Comunidad</h1>

      <section className="card">
        <h2 className="font-semibold">{comunidad?.nombre}</h2>
        <p className="text-sm text-slate-600">
          {comunidad?.direccion}, {comunidad?.cp} {comunidad?.ciudad}
          {comunidad?.cif && <> · CIF {comunidad.cif}</>}
        </p>
        <p className="text-xs text-slate-500 mt-2">
          {viviendas.length} viviendas · coeficientes suman {totalCoef.toFixed(2)}%
        </p>
      </section>

      {pres && pendientes.length > 0 && (
        <section className="card border-amber-300 bg-amber-50">
          <h2 className="font-semibold mb-3">⏳ Solicitudes pendientes ({pendientes.length})</h2>
          <ul className="space-y-2">
            {pendientes.map((p) => (
              <li key={p.id} className="flex items-center justify-between text-sm">
                <span>
                  <b>{p.usuario.nombre}</b> ({p.usuario.email}) — vivienda {p.vivienda?.identificador ?? '—'} — rol {p.rol}
                </span>
                <span className="flex gap-2">
                  <form action={aprobarMiembroAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="aprobar" value="1" />
                    <button className="btn-primary text-xs">Aprobar</button>
                  </form>
                  <form action={aprobarMiembroAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="aprobar" value="0" />
                    <button className="btn-danger text-xs">Rechazar</button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">🏠 Censo de viviendas</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-2">Vivienda</th>
                <th>Portal</th>
                <th>Planta</th>
                <th>Coef. %</th>
                <th>Ocupantes</th>
              </tr>
            </thead>
            <tbody>
              {viviendas.map((v) => (
                <tr key={v.id} className="border-t">
                  <td className="py-2 font-medium">{v.identificador}</td>
                  <td>{v.portal ?? '—'}</td>
                  <td>{v.planta ?? '—'}</td>
                  <td>{v.coeficiente.toFixed(2)}</td>
                  <td className="text-slate-600">
                    {v.miembros.filter((mm) => mm.aprobado).map((mm) => mm.usuario.nombre).join(', ') || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {junta && (
          <form action={crearViviendaAction} className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
            <input className="input" name="identificador" placeholder="Identificador" required />
            <input className="input" name="portal" placeholder="Portal" />
            <input className="input" name="planta" placeholder="Planta" />
            <input className="input" name="coeficiente" type="number" step="0.01" defaultValue="1" />
            <button className="btn-primary">+ Añadir vivienda</button>
          </form>
        )}
      </section>

      <section className="card">
        <h2 className="font-semibold mb-3">👥 Miembros aprobados ({miembros.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-2">Nombre</th><th>Email</th><th>Vivienda</th><th>Rol</th>
                {pres && <th></th>}
              </tr>
            </thead>
            <tbody>
              {miembros.map((mm) => (
                <tr key={mm.id} className="border-t">
                  <td className="py-2">{mm.usuario.nombre}</td>
                  <td className="text-slate-600">{mm.usuario.email}</td>
                  <td>{mm.vivienda?.identificador ?? '—'}</td>
                  <td>
                    {pres && mm.usuarioId !== u.id ? (
                      <form action={cambiarRolAction} className="flex gap-2">
                        <input type="hidden" name="id" value={mm.id} />
                        <select name="rol" defaultValue={mm.rol} className="input py-1 text-xs">
                          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                        <button className="btn-secondary text-xs">Guardar</button>
                      </form>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-700">{mm.rol}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
