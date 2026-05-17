import { prisma } from '@/lib/prisma';
import { requireAdminUser, getComunidadesAdmin } from '@/lib/admin-permissions';
import { enviarMensajeBroadcastPresidentesAction } from '../actions';
import Link from 'next/link';

export default async function MensajesPage() {
  const u = await requireAdminUser();
  const comunidades = await getComunidadesAdmin(u.id);
  const comIds = comunidades.map((c) => c.id);

  // Conversaciones agrupadas por (comunidadId, usuarioId)
  const mensajes = await prisma.mensajeAdmin.findMany({
    where: { adminId: u.id, comunidadId: { in: comIds } },
    include: { usuario: { select: { id: true, nombre: true, email: true } }, comunidad: { select: { nombre: true } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  type Conv = {
    comunidadId: string;
    comunidadNombre: string;
    usuarioId: string;
    usuarioNombre: string;
    usuarioEmail: string;
    ultimoMensaje: string;
    ultimaFecha: Date;
    sinLeer: number;
  };
  const convMap = new Map<string, Conv>();
  for (const m of mensajes) {
    const key = `${m.comunidadId}::${m.usuarioId}`;
    const existing = convMap.get(key);
    if (!existing) {
      convMap.set(key, {
        comunidadId: m.comunidadId,
        comunidadNombre: m.comunidad.nombre,
        usuarioId: m.usuarioId,
        usuarioNombre: m.usuario.nombre,
        usuarioEmail: m.usuario.email,
        ultimoMensaje: m.contenido,
        ultimaFecha: m.createdAt,
        sinLeer: m.remitente === 'USUARIO' && !m.leido ? 1 : 0,
      });
    } else if (m.remitente === 'USUARIO' && !m.leido) {
      existing.sinLeer += 1;
    }
  }
  const conversaciones = Array.from(convMap.values()).sort((a, b) => b.ultimaFecha.getTime() - a.ultimaFecha.getTime());

  // Presidentes para iniciar nueva conversación
  const presidentes = await prisma.miembroComunidad.findMany({
    where: { comunidadId: { in: comIds }, rol: 'PRESIDENTE', aprobado: true },
    include: { usuario: { select: { id: true, nombre: true } }, comunidad: { select: { id: true, nombre: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">✉️ Mensajes</h1>
        <p className="text-sm text-slate-500 mt-1">Comunicación directa con presidentes y vecinos</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Conversaciones ({conversaciones.length})</h2>
          {conversaciones.length === 0 ? (
            <p className="text-sm text-slate-500">No hay conversaciones todavía.</p>
          ) : (
            <ul className="divide-y">
              {conversaciones.map((c) => (
                <li key={`${c.comunidadId}-${c.usuarioId}`}>
                  <Link
                    href={`/admin/mensajes/${c.comunidadId}/${c.usuarioId}`}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 rounded px-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900">{c.usuarioNombre}</span>
                        <span className="text-xs text-slate-400">({c.comunidadNombre})</span>
                        {c.sinLeer > 0 && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-red-500 text-white">{c.sinLeer}</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">{c.ultimoMensaje}</p>
                    </div>
                    <span className="text-xs text-slate-400 shrink-0">
                      {new Date(c.ultimaFecha).toLocaleDateString('es-ES')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="font-semibold text-slate-900 mb-3">📨 Broadcast a presidentes</h2>
            <p className="text-xs text-slate-500 mb-3">Envía un mismo mensaje a los presidentes de todas tus comunidades ({presidentes.length}).</p>
            <form action={enviarMensajeBroadcastPresidentesAction} className="space-y-2">
              <input name="asunto" placeholder="Asunto" className="input text-sm" />
              <textarea name="contenido" placeholder="Mensaje..." className="input text-sm" rows={4} required />
              <button type="submit" className="btn-primary w-full text-sm">Enviar a {presidentes.length} presidentes</button>
            </form>
          </div>

          <div className="card p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Iniciar conversación</h2>
            <p className="text-xs text-slate-500 mb-2">Selecciona una comunidad y abre la lista de vecinos:</p>
            <ul className="space-y-1 text-sm">
              {comunidades.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/mensajes/${c.id}`} className="block px-2 py-1.5 rounded hover:bg-slate-50">
                    🏘️ {c.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
