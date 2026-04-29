import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';

export default async function CalendarioPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const reuniones = await prisma.reunion.findMany({
    where: { comunidadId: m.comunidadId },
    orderBy: { fechaInicio: 'desc' },
  });
  const ahora = Date.now();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Calendario de reuniones</h1>
        {isJunta(m.rol) && <Link href="/calendario/nueva" className="btn-primary">+ Convocar reunión</Link>}
      </div>
      {reuniones.length === 0 ? (
        <p className="text-slate-500 text-sm">No hay reuniones convocadas.</p>
      ) : (
        <ul className="space-y-2">
          {reuniones.map((r) => {
            const past = new Date(r.fechaFin).getTime() < ahora;
            return (
              <li key={r.id}>
                <Link href={`/calendario/${r.id}`} className="card flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <p className="font-medium">{r.titulo}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(r.fechaInicio).toLocaleString('es-ES')} · {r.lugar}
                    </p>
                  </div>
                  <span className={`badge ${past ? 'bg-slate-100 text-slate-600' : 'bg-brand-100 text-brand-700'}`}>
                    {past ? 'Pasada' : r.tipo}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
