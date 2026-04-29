import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { redirect } from 'next/navigation';
import { crearComunidadAction, solicitarUnionAction } from './actions';

export default async function OnboardingPage() {
  const u = await requireUser();
  const active = await getActiveMembership(u.id);
  if (active) redirect('/dashboard');

  const comunidades = await prisma.comunidad.findMany({
    select: { id: true, nombre: true, ciudad: true },
    orderBy: { nombre: 'asc' },
  });

  const pendiente = await prisma.miembroComunidad.findFirst({
    where: { usuarioId: u.id, aprobado: false },
    include: { comunidad: true },
  });

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-2xl font-bold">¡Bienvenido a ComunidadActiva!</h1>
        <p className="text-slate-600">
          Para empezar, crea una nueva comunidad o solicita acceso a una existente.
        </p>

        {pendiente && (
          <div className="card border-amber-300 bg-amber-50">
            <p className="text-sm">
              ⏳ Tienes una solicitud <b>pendiente de aprobación</b> en la comunidad{' '}
              <b>{pendiente.comunidad.nombre}</b>.
            </p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <section className="card">
            <h2 className="text-lg font-semibold mb-1">🏗️ Crear nueva comunidad</h2>
            <p className="text-sm text-slate-600 mb-4">
              Serás el primer presidente y podrás invitar a tus vecinos.
            </p>
            <form action={crearComunidadAction} className="space-y-3">
              <div><label className="label">Nombre</label><input className="input" name="nombre" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">CIF (opcional)</label><input className="input" name="cif" /></div>
                <div><label className="label">CP</label><input className="input" name="cp" required /></div>
              </div>
              <div><label className="label">Dirección</label><input className="input" name="direccion" required /></div>
              <div><label className="label">Ciudad</label><input className="input" name="ciudad" required /></div>
              <hr className="my-2" />
              <p className="text-xs text-slate-500">Tu vivienda en esta comunidad:</p>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">Identificador (ej. 1ºA)</label><input className="input" name="vivienda" required /></div>
                <div><label className="label">Coeficiente %</label><input className="input" name="coeficiente" type="number" step="0.01" defaultValue="1" /></div>
              </div>
              <button className="btn-primary w-full" type="submit">Crear comunidad</button>
            </form>
          </section>

          <section className="card">
            <h2 className="text-lg font-semibold mb-1">🔑 Unirme a una comunidad</h2>
            <p className="text-sm text-slate-600 mb-4">
              Tu solicitud quedará pendiente de aprobación por la junta.
            </p>
            <form action={solicitarUnionAction} className="space-y-3">
              <div>
                <label className="label">Comunidad</label>
                <select className="input" name="comunidadId" required>
                  <option value="">— Selecciona —</option>
                  {comunidades.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre} ({c.ciudad})</option>
                  ))}
                </select>
              </div>
              <div><label className="label">Vivienda (ej. 2ºB)</label><input className="input" name="vivienda" required /></div>
              <div>
                <label className="label">Rol</label>
                <select className="input" name="rol">
                  <option value="PROPIETARIO">Propietario</option>
                  <option value="INQUILINO">Inquilino</option>
                </select>
              </div>
              <button className="btn-secondary w-full" type="submit" disabled={!comunidades.length}>
                Solicitar acceso
              </button>
              {!comunidades.length && (
                <p className="text-xs text-slate-500">No hay comunidades aún. Crea la primera 👉</p>
              )}
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
