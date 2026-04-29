import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { abrirChat1a1Action, crearGrupoAction } from './actions';

export default async function ChatPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;

  const [convs, vecinos] = await Promise.all([
    prisma.conversacion.findMany({
      where: { comunidadId: m.comunidadId, participantes: { some: { usuarioId: u.id } } },
      include: {
        participantes: { include: { usuario: true } },
        mensajes: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.miembroComunidad.findMany({
      where: { comunidadId: m.comunidadId, aprobado: true, NOT: { usuarioId: u.id } },
      include: { usuario: true },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Chat</h1>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="card">
          <h2 className="font-semibold mb-3">💬 Iniciar chat 1-a-1</h2>
          <form action={abrirChat1a1Action} className="flex gap-2">
            <select className="input flex-1" name="usuarioId" required>
              <option value="">— elige un vecino —</option>
              {vecinos.map((v) => (
                <option key={v.usuarioId} value={v.usuarioId}>
                  {v.usuario.nombre} ({v.rol})
                </option>
              ))}
            </select>
            <button className="btn-primary">Abrir</button>
          </form>
        </section>

        <section className="card">
          <h2 className="font-semibold mb-3">👥 Crear grupo</h2>
          <form action={crearGrupoAction} className="space-y-2">
            <input className="input" name="titulo" placeholder="Nombre del grupo" required />
            <select className="input" name="participantes" multiple size={Math.min(5, vecinos.length || 1)}>
              {vecinos.map((v) => (
                <option key={v.usuarioId} value={v.usuarioId}>{v.usuario.nombre}</option>
              ))}
            </select>
            <p className="text-xs text-slate-500">Mantén Ctrl/Cmd para seleccionar varios.</p>
            <button className="btn-primary w-full">Crear grupo</button>
          </form>
        </section>
      </div>

      <h2 className="font-semibold">Tus conversaciones</h2>
      {convs.length === 0 ? (
        <p className="text-slate-500 text-sm">Aún no tienes conversaciones.</p>
      ) : (
        <ul className="space-y-2">
          {convs.map((c) => {
            const otros = c.participantes.filter((p) => p.usuarioId !== u.id).map((p) => p.usuario.nombre);
            const titulo = c.esGrupo ? c.titulo : otros.join(', ');
            const last = c.mensajes[0];
            const yo = c.participantes.find((p) => p.usuarioId === u.id);
            const noLeido = last && (!yo?.ultimaLecturaAt || last.createdAt > yo.ultimaLecturaAt) && last.autorId !== u.id;
            return (
              <li key={c.id}>
                <Link href={`/chat/${c.id}`} className={`card flex items-center justify-between hover:bg-slate-50 ${noLeido ? 'border-brand-300' : ''}`}>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{c.esGrupo ? '👥 ' : '💬 '}{titulo}</p>
                    {last && (
                      <p className="text-xs text-slate-500 truncate">
                        {last.contenido}
                      </p>
                    )}
                  </div>
                  {noLeido && <span className="badge bg-red-500 text-white">Nuevo</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
