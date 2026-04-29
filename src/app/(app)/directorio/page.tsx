import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { crearContactoAction, eliminarContactoAction } from './actions';

const ROLES = ['PRESIDENTE','ADMINISTRADOR','CONSERJE','EMERGENCIA','PROVEEDOR','OTRO'];

export default async function DirectorioPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const junta = isJunta(m.rol);
  const contactos = await prisma.contacto.findMany({
    where: { comunidadId: m.comunidadId },
    orderBy: [{ rol: 'asc' }, { nombre: 'asc' }],
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Directorio de contactos</h1>

      {junta && (
        <form action={crearContactoAction} className="card grid md:grid-cols-6 gap-3 items-end">
          <div className="md:col-span-2"><label className="label">Nombre</label><input className="input" name="nombre" required /></div>
          <div>
            <label className="label">Rol</label>
            <select className="input" name="rol">{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
          </div>
          <div><label className="label">Teléfono</label><input className="input" name="telefono" /></div>
          <div><label className="label">Email</label><input className="input" name="email" type="email" /></div>
          <button className="btn-primary">+ Añadir</button>
          <div className="md:col-span-6"><label className="label">Notas</label><input className="input" name="notas" /></div>
        </form>
      )}

      {contactos.length === 0 ? (
        <p className="text-slate-500 text-sm">No hay contactos aún.</p>
      ) : (
        <ul className="space-y-2">
          {contactos.map((c) => (
            <li key={c.id} className="card flex justify-between items-center">
              <div>
                <p className="font-medium">{c.nombre} <span className="badge bg-slate-100 text-slate-700 ml-2">{c.rol}</span></p>
                <p className="text-xs text-slate-500">
                  {c.telefono && <a className="text-brand-700 mr-3" href={`tel:${c.telefono}`}>📞 {c.telefono}</a>}
                  {c.email && <a className="text-brand-700" href={`mailto:${c.email}`}>✉️ {c.email}</a>}
                </p>
                {c.notas && <p className="text-xs text-slate-600 mt-1">{c.notas}</p>}
              </div>
              {junta && (
                <form action={eliminarContactoAction}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="btn-danger text-xs">Eliminar</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
