import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { crearPeticionAction } from './actions';

const CATS: Array<[string, string]> = [
  ['COMPRA', '🛒 Compra/recados'],
  ['MASCOTA', '🐕 Cuidar mascota'],
  ['REPARACION', '🔧 Pequeña reparación'],
  ['COMPANIA', '👵 Compañía'],
  ['PAQUETE', '📦 Recoger paquete'],
  ['OTROS', '✨ Otros'],
];

const TONO: Record<string, string> = {
  ABIERTA: 'bg-emerald-100 text-emerald-800',
  EN_CURSO: 'bg-blue-100 text-blue-800',
  CERRADA: 'bg-slate-100 text-slate-700',
};

export default async function AyudaPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;

  const [peticiones, karmaTop] = await Promise.all([
    prisma.ayudaPeticion.findMany({
      where: { comunidadId: m.comunidadId },
      orderBy: [{ estado: 'asc' }, { createdAt: 'desc' }],
      include: { solicitante: true, _count: { select: { ofrecimientos: true } } },
    }),
    prisma.agradecimiento.groupBy({
      by: ['paraUsuarioId'],
      where: { comunidadId: m.comunidadId },
      _count: { paraUsuarioId: true },
      orderBy: { _count: { paraUsuarioId: 'desc' } },
      take: 5,
    }),
  ]);

  const topUsers = karmaTop.length
    ? await prisma.usuario.findMany({
        where: { id: { in: karmaTop.map((k) => k.paraUsuarioId) } },
        select: { id: true, nombre: true },
      })
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Red de ayuda vecinal 🤝</h1>

      <details className="card">
        <summary className="cursor-pointer font-medium">+ Pedir ayuda</summary>
        <form action={crearPeticionAction} className="space-y-3 mt-4">
          <div>
            <label className="label">Categoría</label>
            <select className="input" name="categoria" required>
              {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div><label className="label">Título</label><input className="input" name="titulo" required /></div>
          <div><label className="label">Descripción</label><textarea className="input min-h-24" name="descripcion" required /></div>
          <button className="btn-primary">Publicar petición</button>
        </form>
      </details>

      {topUsers.length > 0 && (
        <section className="card">
          <h2 className="font-semibold mb-3">⭐ Vecinos más colaborativos</h2>
          <ul className="text-sm space-y-1">
            {karmaTop.map((k) => {
              const usr = topUsers.find((x) => x.id === k.paraUsuarioId);
              return (
                <li key={k.paraUsuarioId}>
                  {usr?.nombre} — <b>{k._count.paraUsuarioId}</b> agradecimientos
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {peticiones.length === 0 ? (
        <p className="text-slate-500 text-sm">Aún no hay peticiones de ayuda.</p>
      ) : (
        <ul className="space-y-2">
          {peticiones.map((p) => {
            const cat = CATS.find((c) => c[0] === p.categoria);
            return (
              <li key={p.id}>
                <Link href={`/ayuda/${p.id}`} className="card flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <p className="font-medium">{cat?.[1] ?? p.categoria} — {p.titulo}</p>
                    <p className="text-xs text-slate-500">
                      {p.solicitante.nombre} · {new Date(p.createdAt).toLocaleString('es-ES')} · {p._count.ofrecimientos} ofrecimientos
                    </p>
                  </div>
                  <span className={`badge ${TONO[p.estado] ?? 'bg-slate-100'}`}>{p.estado}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
