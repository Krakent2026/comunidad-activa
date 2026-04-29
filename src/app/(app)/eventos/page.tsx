import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';

export default async function EventosPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const eventos = await prisma.evento.findMany({
    where: { comunidadId: m.comunidadId },
    orderBy: { fechaInicio: 'asc' },
    include: {
      _count: { select: { rsvps: true } },
      rsvps: { where: { estado: 'CONFIRMADO' }, select: { numAcomp: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Eventos</h1>
        <Link href="/eventos/nuevo" className="btn-primary">+ Nuevo evento</Link>
      </div>
      {eventos.length === 0 ? (
        <p className="text-slate-500 text-sm">No hay eventos programados.</p>
      ) : (
        <ul className="space-y-2">
          {eventos.map((ev) => {
            const asistentes = ev.rsvps.reduce((a, r) => a + 1 + r.numAcomp, 0);
            const past = new Date(ev.fechaFin).getTime() < Date.now();
            return (
              <li key={ev.id}>
                <Link href={`/eventos/${ev.id}`} className="card flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <p className="font-medium">{ev.titulo}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(ev.fechaInicio).toLocaleString('es-ES')} · {ev.lugar}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      🙋 {asistentes}{ev.capacidad ? `/${ev.capacidad}` : ''} confirmados
                    </p>
                  </div>
                  <span className={`badge ${past ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>
                    {past ? 'Pasado' : 'Próximo'}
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
