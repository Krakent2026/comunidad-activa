import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';

const TONE: Record<string, string> = {
  PENDIENTE: 'bg-amber-100 text-amber-800',
  APROBADA: 'bg-blue-100 text-blue-800',
  RECHAZADA: 'bg-red-100 text-red-800',
  EN_CURSO: 'bg-indigo-100 text-indigo-800',
  RESUELTA: 'bg-emerald-100 text-emerald-800',
  CERRADA: 'bg-slate-100 text-slate-700',
};

export default async function IncidenciasPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const incidencias = await prisma.incidencia.findMany({
    where: { comunidadId: m.comunidadId },
    include: { creador: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Incidencias</h1>
        <Link href="/incidencias/nueva" className="btn-primary">+ Nueva incidencia</Link>
      </div>

      {incidencias.length === 0 ? (
        <p className="text-slate-500 text-sm">Aún no hay incidencias en tu comunidad.</p>
      ) : (
        <ul className="space-y-2">
          {incidencias.map((i) => (
            <li key={i.id}>
              <Link href={`/incidencias/${i.id}`} className="card flex items-center justify-between hover:bg-slate-50">
                <div>
                  <p className="font-medium">{i.titulo}</p>
                  <p className="text-xs text-slate-500">
                    {i.categoria} · {i.creador.nombre} · {new Date(i.createdAt).toLocaleString('es-ES')}
                  </p>
                </div>
                <span className={`badge ${TONE[i.estado] ?? 'bg-slate-100'}`}>{i.estado}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
