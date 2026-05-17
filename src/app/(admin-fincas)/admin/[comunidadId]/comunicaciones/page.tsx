import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import { enviarCircularAction, editarAvisoAction, eliminarAvisoAction } from '../../actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function AdminComunicaciones({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const avisos = await prisma.tablonAviso.findMany({
    where: { comunidadId },
    include: {
      autor: { select: { nombre: true } },
      lecturas: { select: { id: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });

  const totalMiembros = await prisma.miembroComunidad.count({ where: { comunidadId, aprobado: true } });
  const presidente = await prisma.miembroComunidad.findFirst({
    where: { comunidadId, rol: 'PRESIDENTE', aprobado: true },
    include: { usuario: { select: { id: true, nombre: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">📢 Comunicaciones</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Link href={`/admin/mensajes/${comunidadId}`} className="card p-4 hover:shadow-md hover:border-emerald-300 text-center">
          <p className="text-2xl">✉️</p>
          <p className="font-semibold text-sm mt-1">Mensaje a un vecino</p>
          <p className="text-xs text-slate-500">Comunicación 1-a-1</p>
        </Link>
        {presidente && (
          <Link href={`/admin/mensajes/${comunidadId}/${presidente.usuario.id}`} className="card p-4 hover:shadow-md hover:border-emerald-300 text-center">
            <p className="text-2xl">🎩</p>
            <p className="font-semibold text-sm mt-1">Mensaje al presidente</p>
            <p className="text-xs text-slate-500">{presidente.usuario.nombre}</p>
          </Link>
        )}
        <div className="card p-4 text-center bg-emerald-50">
          <p className="text-2xl">📢</p>
          <p className="font-semibold text-sm mt-1">Circular general</p>
          <p className="text-xs text-slate-500">A toda la comunidad ({totalMiembros})</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">📢 Enviar circular</h2>
          <p className="text-xs text-slate-500 mb-3">Se publicará en el tablón y se notificará a los {totalMiembros} vecinos</p>
          <form action={enviarCircularAction} className="space-y-3">
            <input type="hidden" name="comunidadId" value={comunidadId} />
            <input name="titulo" placeholder="Asunto" className="input" required />
            <textarea name="contenido" placeholder="Contenido del aviso..." className="input" rows={5} required />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="importante" className="rounded" />
              <span>Marcar como importante</span>
            </label>
            <button type="submit" className="btn-primary w-full">📢 Publicar circular</button>
          </form>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Historial ({avisos.length})</h2>
          {avisos.length === 0 ? (
            <p className="text-sm text-slate-500">No hay avisos publicados</p>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {avisos.map((a) => (
                <details key={a.id} className={`p-3 rounded-lg border ${a.importante ? 'bg-red-50 border-red-200' : 'bg-slate-50'}`}>
                  <summary className="cursor-pointer">
                    <div className="flex items-start justify-between">
                      <h3 className="font-medium text-sm inline">{a.importante && '🔴 '}{a.titulo}</h3>
                      <span className="text-[10px] text-slate-400">{new Date(a.createdAt).toLocaleDateString('es-ES')}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{a.contenido.slice(0, 120)}{a.contenido.length > 120 ? '...' : ''}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                      <span>Por: {a.autor.nombre}</span>
                      <span>👁️ {a.lecturas.length}/{totalMiembros}</span>
                    </div>
                  </summary>
                  <div className="mt-3 pt-3 border-t space-y-2">
                    <form action={editarAvisoAction} className="space-y-2">
                      <input type="hidden" name="id" value={a.id} />
                      <input name="titulo" defaultValue={a.titulo} className="input text-xs" required />
                      <textarea name="contenido" defaultValue={a.contenido} className="input text-xs" rows={3} required />
                      <label className="flex items-center gap-2 text-xs">
                        <input type="checkbox" name="importante" defaultChecked={a.importante} className="rounded" />
                        Importante
                      </label>
                      <button type="submit" className="btn-primary text-xs w-full">Guardar cambios</button>
                    </form>
                    <form action={eliminarAvisoAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" className="w-full px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 text-xs border border-red-200">🗑️ Eliminar aviso</button>
                    </form>
                  </div>
                </details>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
