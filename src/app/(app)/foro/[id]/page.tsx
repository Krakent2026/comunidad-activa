import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { notFound } from 'next/navigation';
import { responderAction, toggleCerradoAction, toggleFijadoAction } from '../actions';

export default async function HiloDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const hilo = await prisma.foroHilo.findUnique({
    where: { id },
    include: {
      autor: true,
      respuestas: { include: { autor: true }, orderBy: { createdAt: 'asc' } },
    },
  });
  if (!hilo || hilo.comunidadId !== m.comunidadId) notFound();
  const junta = isJunta(m.rol);

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          {hilo.fijado && '📌 '}{hilo.cerrado && '🔒 '}{hilo.titulo}
        </h1>
        {junta && (
          <div className="flex gap-2">
            <form action={toggleFijadoAction}>
              <input type="hidden" name="id" value={hilo.id} />
              <button className="btn-secondary text-xs">{hilo.fijado ? 'Quitar fijado' : 'Fijar'}</button>
            </form>
            <form action={toggleCerradoAction}>
              <input type="hidden" name="id" value={hilo.id} />
              <button className="btn-secondary text-xs">{hilo.cerrado ? 'Reabrir' : 'Cerrar'}</button>
            </form>
          </div>
        )}
      </div>

      <article className="card">
        <p className="text-xs text-slate-500 mb-2">
          {hilo.autor.nombre} · {new Date(hilo.createdAt).toLocaleString('es-ES')} · {hilo.categoria}
        </p>
        <p className="text-sm whitespace-pre-wrap">{hilo.contenido}</p>
      </article>

      <h2 className="font-semibold">Respuestas ({hilo.respuestas.length})</h2>
      <ul className="space-y-2">
        {hilo.respuestas.map((r) => (
          <li key={r.id} className="card">
            <p className="text-xs text-slate-500 mb-1">
              {r.autor.nombre} · {new Date(r.createdAt).toLocaleString('es-ES')}
            </p>
            <p className="text-sm whitespace-pre-wrap">{r.contenido}</p>
          </li>
        ))}
      </ul>

      {!hilo.cerrado && (
        <form action={responderAction} className="card space-y-3">
          <input type="hidden" name="hiloId" value={hilo.id} />
          <label className="label">Tu respuesta</label>
          <textarea className="input min-h-24" name="contenido" required />
          <button className="btn-primary">Responder</button>
        </form>
      )}
    </div>
  );
}
