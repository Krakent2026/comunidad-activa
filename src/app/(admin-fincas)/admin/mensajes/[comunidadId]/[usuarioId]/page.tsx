import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import { enviarMensajeAdminAction } from '../../../actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function MensajesHiloPage({
  params,
}: {
  params: Promise<{ comunidadId: string; usuarioId: string }>;
}) {
  const { comunidadId, usuarioId } = await params;
  const admin = await requireAdminComunidad(comunidadId);

  const [comunidad, usuario] = await Promise.all([
    prisma.comunidad.findUnique({ where: { id: comunidadId } }),
    prisma.usuario.findUnique({ where: { id: usuarioId }, select: { id: true, nombre: true, email: true } }),
  ]);
  if (!comunidad || !usuario) notFound();

  // Verificar que el usuario pertenece a la comunidad
  const miembro = await prisma.miembroComunidad.findFirst({
    where: { comunidadId, usuarioId, aprobado: true },
    include: { vivienda: { select: { identificador: true } } },
  });
  if (!miembro) notFound();

  const mensajes = await prisma.mensajeAdmin.findMany({
    where: { comunidadId, adminId: admin.id, usuarioId },
    orderBy: { createdAt: 'asc' },
  });

  // Marcar mensajes recibidos como leídos
  await prisma.mensajeAdmin.updateMany({
    where: { comunidadId, adminId: admin.id, usuarioId, remitente: 'USUARIO', leido: false },
    data: { leido: true },
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link href={`/admin/mensajes/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{usuario.nombre}</h1>
          <span className={`text-xs px-2 py-0.5 rounded ${miembro.rol === 'PRESIDENTE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{miembro.rol}</span>
        </div>
        <p className="text-sm text-slate-500">{usuario.email} {miembro.vivienda?.identificador && `· 🏠 ${miembro.vivienda.identificador}`}</p>
      </div>

      <div className="card p-5">
        <div className="space-y-3 max-h-[60vh] overflow-y-auto">
          {mensajes.length === 0 && <p className="text-sm text-slate-400 text-center py-8">No hay mensajes todavía. Empieza la conversación.</p>}
          {mensajes.map((m) => {
            const fromAdmin = m.remitente === 'ADMIN';
            return (
              <div key={m.id} className={`flex ${fromAdmin ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${fromAdmin ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-800'}`}>
                  {m.asunto && <p className="text-xs font-semibold mb-0.5">{m.asunto}</p>}
                  <p className="whitespace-pre-wrap">{m.contenido}</p>
                  <p className="text-[10px] text-slate-500 mt-1">
                    {fromAdmin ? '🛡️ Tú' : '👤 ' + usuario.nombre} · {new Date(m.createdAt).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <form action={enviarMensajeAdminAction} className="mt-4 pt-4 border-t space-y-2">
          <input type="hidden" name="comunidadId" value={comunidadId} />
          <input type="hidden" name="usuarioId" value={usuarioId} />
          <input name="asunto" placeholder="Asunto (opcional)" className="input text-sm" />
          <textarea name="contenido" placeholder="Escribe tu mensaje..." className="input text-sm" rows={4} required />
          <div className="flex justify-end">
            <button type="submit" className="btn-primary text-sm">Enviar →</button>
          </div>
        </form>
      </div>
    </div>
  );
}
