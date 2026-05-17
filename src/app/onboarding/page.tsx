import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { redirect } from 'next/navigation';
import { crearComunidadAction, solicitarUnionAction } from './actions';
import { PROVINCIAS_ES, PAISES } from '@/lib/spain-locations';
import Link from 'next/link';

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; provincia?: string; cp?: string; error?: string }>;
}) {
  const u = await requireUser();
  const active = await getActiveMembership(u.id);
  if (active) redirect('/dashboard');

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

  const where = conditions.length > 0 ? { activa: true, AND: conditions } : { activa: true };

  const comunidades = hayFiltros
    ? await prisma.comunidad.findMany({
        where,
        select: { id: true, nombre: true, ciudad: true, provincia: true, cp: true, direccion: true, cif: true },
        orderBy: [{ provincia: 'asc' }, { ciudad: 'asc' }, { nombre: 'asc' }],
        take: 50,
      })
    : [];

  const totalComunidades = await prisma.comunidad.count({ where: { activa: true } });

  const pendiente = await prisma.miembroComunidad.findFirst({
    where: { usuarioId: u.id, aprobado: false },
    include: { comunidad: true },
  });

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">¡Bienvenido a ComunidadActiva!</h1>
          <p className="text-slate-600 mt-1">
            Para empezar, crea una nueva comunidad o solicita acceso a una existente.
          </p>
        </div>

        {sp.error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            ⚠️ {sp.error}
          </div>
        )}

        {pendiente && (
          <div className="card border-amber-300 bg-amber-50">
            <p className="text-sm">
              ⏳ Tienes una solicitud <b>pendiente de aprobación</b> en la comunidad{' '}
              <b>{pendiente.comunidad.nombre}</b>.
            </p>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {/* ───── CREAR ───── */}
          <section className="card">
            <h2 className="text-lg font-semibold mb-1">🏗️ Crear nueva comunidad</h2>
            <p className="text-sm text-slate-600 mb-4">
              Serás el primer presidente y podrás invitar a tus vecinos.
            </p>
            <form action={crearComunidadAction} className="space-y-3">
              <div>
                <label className="label">Nombre de la comunidad</label>
                <input className="input" name="nombre" placeholder="Residencial Los Olivos" required minLength={2} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">CIF (opcional)</label>
                  <input className="input" name="cif" placeholder="H12345678" />
                </div>
                <div>
                  <label className="label">País</label>
                  <select className="input" name="pais" defaultValue="España" required>
                    {PAISES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Provincia</label>
                  <select className="input" name="provincia" required defaultValue="">
                    <option value="" disabled>— Selecciona —</option>
                    {PROVINCIAS_ES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Municipio</label>
                  <input className="input" name="ciudad" placeholder="Madrid" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Código postal</label>
                  <input className="input" name="cp" placeholder="28001" required />
                </div>
                <div>
                  <label className="label">Número (opcional)</label>
                  <input className="input" name="numero" placeholder="45" />
                </div>
              </div>
              <div>
                <label className="label">Dirección (calle/avenida)</label>
                <input className="input" name="direccion" placeholder="Calle Mayor" required />
              </div>

              <hr className="my-2" />
              <p className="text-xs text-slate-500">Tu vivienda en esta comunidad:</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Identificador (ej. 1ºA)</label>
                  <input className="input" name="vivienda" placeholder="1ºA" required />
                </div>
                <div>
                  <label className="label">Coeficiente %</label>
                  <input className="input" name="coeficiente" type="number" step="0.01" min="0" max="100" defaultValue="1" />
                </div>
              </div>
              <button className="btn-primary w-full" type="submit">Crear comunidad</button>
            </form>
          </section>

          {/* ───── UNIRSE ───── */}
          <section className="card">
            <h2 className="text-lg font-semibold mb-1">🔑 Unirme a una comunidad existente</h2>
            <p className="text-sm text-slate-600 mb-4">
              Busca tu comunidad por provincia, municipio, CP o nombre. Tu solicitud quedará pendiente de aprobación por la junta.
            </p>

            {/* Buscador (GET form) */}
            <form method="GET" className="space-y-3 bg-slate-50 p-3 rounded-lg border">
              <div>
                <label className="label">Provincia</label>
                <select className="input" name="provincia" defaultValue={provinciaFiltro}>
                  <option value="">— Todas —</option>
                  {PROVINCIAS_ES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Código postal</label>
                  <input className="input" name="cp" defaultValue={cpFiltro} placeholder="28001" />
                </div>
                <div>
                  <label className="label">Buscar texto</label>
                  <input className="input" name="q" defaultValue={q} placeholder="Nombre, calle, CIF..." />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn-primary flex-1">🔍 Buscar</button>
                {hayFiltros && (
                  <Link href="/onboarding" className="btn-secondary px-4">Limpiar</Link>
                )}
              </div>
              <p className="text-xs text-slate-500 text-center">
                {totalComunidades} comunidad(es) registradas en la plataforma
              </p>
            </form>

            {/* Resultados + form de unión */}
            {hayFiltros && (
              <div className="mt-4">
                {comunidades.length === 0 ? (
                  <div className="text-center py-6 text-sm text-slate-500 border border-dashed rounded-lg">
                    😕 No se encontraron comunidades con estos filtros.
                    <br />
                    <span className="text-xs">Prueba con otros criterios o crea una nueva.</span>
                  </div>
                ) : (
                  <form action={solicitarUnionAction} className="space-y-3">
                    <div>
                      <label className="label">Comunidad ({comunidades.length} resultado{comunidades.length !== 1 ? 's' : ''})</label>
                      <select className="input" name="comunidadId" required defaultValue="">
                        <option value="" disabled>— Selecciona tu comunidad —</option>
                        {comunidades.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} — {c.direccion}, {c.cp} {c.ciudad} ({c.provincia})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Tu vivienda (ej. 2ºB)</label>
                      <input className="input" name="vivienda" placeholder="2ºB" required />
                    </div>
                    <div>
                      <label className="label">Rol</label>
                      <select className="input" name="rol">
                        <option value="PROPIETARIO">Propietario</option>
                        <option value="INQUILINO">Inquilino</option>
                      </select>
                    </div>
                    <button className="btn-secondary w-full" type="submit">Solicitar acceso</button>
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
