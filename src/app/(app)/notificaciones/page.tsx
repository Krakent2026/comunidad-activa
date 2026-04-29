import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/permissions';
import { marcarLeidasAction } from './actions';

export default async function NotificacionesPage() {
  const u = await requireUser();
  const notis = await prisma.notificacion.findMany({
    where: { usuarioId: u.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  const noLeidas = notis.filter((n) => !n.leida).length;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Notificaciones</h1>
        {noLeidas > 0 && (
          <form action={marcarLeidasAction}>
            <button className="btn-secondary text-xs">Marcar todas como leídas ({noLeidas})</button>
          </form>
        )}
      </div>
      {notis.length === 0 ? (
        <p className="text-slate-500 text-sm">Sin notificaciones.</p>
      ) : (
        <ul className="space-y-2">
          {notis.map((n) => {
            const inner = (
              <div className={`card ${!n.leida ? 'border-brand-300 bg-brand-50/40' : ''}`}>
                <div className="flex items-center justify-between">
                  <p className="font-medium">{n.titulo}</p>
                  <span className="text-xs text-slate-500">
                    {new Date(n.createdAt).toLocaleString('es-ES')}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{n.mensaje}</p>
              </div>
            );
            return (
              <li key={n.id}>
                {n.url ? <Link href={n.url}>{inner}</Link> : inner}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
