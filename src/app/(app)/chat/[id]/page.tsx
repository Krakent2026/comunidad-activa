import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { notFound } from 'next/navigation';
import { enviarMensajeAction, marcarLeidoChatAction } from '../actions';

export default async function ChatDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const conv = await prisma.conversacion.findUnique({
    where: { id },
    include: {
      participantes: { include: { usuario: true } },
      mensajes: { include: { autor: true }, orderBy: { createdAt: 'asc' }, take: 200 },
    },
  });
  if (!conv || conv.comunidadId !== m.comunidadId) notFound();
  if (!conv.participantes.some((p) => p.usuarioId === u.id)) notFound();

  // Marcar como leído
  await prisma.conversacionParticipante.updateMany({
    where: { conversacionId: conv.id, usuarioId: u.id },
    data: { ultimaLecturaAt: new Date() },
  });

  const otros = conv.participantes.filter((p) => p.usuarioId !== u.id).map((p) => p.usuario.nombre);
  const titulo = conv.esGrupo ? conv.titulo : otros.join(', ');

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-bold">{conv.esGrupo ? '👥 ' : '💬 '}{titulo}</h1>
      <p className="text-xs text-slate-500">
        Participantes: {conv.participantes.map((p) => p.usuario.nombre).join(', ')}
      </p>

      <div className="card max-h-[60vh] overflow-y-auto space-y-2">
        {conv.mensajes.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">Sé el primero en enviar un mensaje.</p>
        ) : (
          conv.mensajes.map((msg) => {
            const mio = msg.autorId === u.id;
            return (
              <div key={msg.id} className={`flex ${mio ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${mio ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-900'}`}>
                  {!mio && <p className="text-xs font-medium mb-0.5">{msg.autor.nombre}</p>}
                  <p className="whitespace-pre-wrap">{msg.contenido}</p>
                  <p className={`text-[10px] mt-1 ${mio ? 'text-brand-100' : 'text-slate-500'}`}>
                    {new Date(msg.createdAt).toLocaleString('es-ES')}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form action={enviarMensajeAction} className="flex gap-2">
        <input type="hidden" name="conversacionId" value={conv.id} />
        <input
          className="input flex-1"
          name="contenido"
          placeholder="Escribe un mensaje..."
          required
          autoFocus
          autoComplete="off"
        />
        <button className="btn-primary">Enviar</button>
      </form>

      <p className="text-xs text-slate-500">
        🔒 Conversación privada entre los participantes. Recargar para ver mensajes nuevos.
      </p>
    </div>
  );
}
