import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { notFound } from 'next/navigation';
import {
  ofrecerAyudaAction, aceptarOfrecimientoAction, cerrarPeticionAction, agradecerAction,
} from '../actions';

export default async function AyudaDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const p = await prisma.ayudaPeticion.findUnique({
    where: { id },
    include: {
      solicitante: true,
      ofrecimientos: { include: { voluntario: true }, orderBy: { createdAt: 'asc' } },
    },
  });
  if (!p || p.comunidadId !== m.comunidadId) notFound();

  const esSolicitante = p.solicitanteId === u.id;
  const miOferta = p.ofrecimientos.find((o) => o.voluntarioId === u.id);
  const aceptado = p.ofrecimientos.find((o) => o.aceptado);

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">{p.titulo}</h1>

      <article className="card space-y-2">
        <p className="text-xs text-slate-500">
          {p.solicitante.nombre} · {new Date(p.createdAt).toLocaleString('es-ES')} · {p.categoria} · <b>{p.estado}</b>
        </p>
        <p className="text-sm whitespace-pre-wrap">{p.descripcion}</p>
        {esSolicitante && p.estado !== 'CERRADA' && (
          <form action={cerrarPeticionAction} className="mt-3">
            <input type="hidden" name="peticionId" value={p.id} />
            <button className="btn-secondary text-xs">Cerrar petición</button>
          </form>
        )}
      </article>

      {!esSolicitante && p.estado === 'ABIERTA' && (
        <form action={ofrecerAyudaAction} className="card space-y-3">
          <input type="hidden" name="peticionId" value={p.id} />
          <label className="label">{miOferta ? 'Actualiza tu mensaje' : 'Ofrécete a ayudar'}</label>
          <textarea className="input min-h-20" name="mensaje" defaultValue={miOferta?.mensaje ?? ''} placeholder="Cuándo puedes, condiciones..." />
          <button className="btn-primary">{miOferta ? 'Actualizar' : 'Me ofrezco 🙋'}</button>
        </form>
      )}

      <section className="card">
        <h2 className="font-semibold mb-3">Ofrecimientos ({p.ofrecimientos.length})</h2>
        {p.ofrecimientos.length === 0 ? (
          <p className="text-sm text-slate-500">Aún nadie se ha ofrecido.</p>
        ) : (
          <ul className="space-y-2">
            {p.ofrecimientos.map((o) => (
              <li key={o.id} className={`p-3 rounded border ${o.aceptado ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200'}`}>
                <p className="text-sm">
                  <b>{o.voluntario.nombre}</b>
                  {o.aceptado && <span className="badge bg-emerald-200 text-emerald-900 ml-2">Aceptado</span>}
                </p>
                {o.mensaje && <p className="text-sm text-slate-600 mt-1">{o.mensaje}</p>}
                {esSolicitante && !aceptado && (
                  <form action={aceptarOfrecimientoAction} className="mt-2">
                    <input type="hidden" name="ofrecimientoId" value={o.id} />
                    <button className="btn-primary text-xs">Aceptar este ofrecimiento</button>
                  </form>
                )}
                {esSolicitante && o.aceptado && p.estado !== 'CERRADA' && (
                  <form action={agradecerAction} className="mt-2 flex gap-2">
                    <input type="hidden" name="paraUsuarioId" value={o.voluntarioId} />
                    <input className="input flex-1 text-xs" name="motivo" placeholder="Motivo del agradecimiento..." required />
                    <button className="btn-secondary text-xs">⭐ Agradecer</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
