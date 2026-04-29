import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { notFound } from 'next/navigation';
import { rsvpAction, aportarAction } from '../actions';

export default async function EventoDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const ev = await prisma.evento.findUnique({
    where: { id },
    include: {
      organizador: true,
      rsvps: { include: { usuario: true }, orderBy: { createdAt: 'asc' } },
      aportaciones: { include: { usuario: true }, orderBy: { createdAt: 'asc' } },
    },
  });
  if (!ev || ev.comunidadId !== m.comunidadId) notFound();

  const miRsvp = ev.rsvps.find((r) => r.usuarioId === u.id);
  const confirmados = ev.rsvps.filter((r) => r.estado === 'CONFIRMADO');
  const enEspera = ev.rsvps.filter((r) => r.estado === 'LISTA_ESPERA');
  const totalConf = confirmados.reduce((a, r) => a + 1 + r.numAcomp, 0);

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">{ev.titulo}</h1>

      <article className="card space-y-2">
        <p className="text-sm">
          📅 <b>{new Date(ev.fechaInicio).toLocaleString('es-ES')}</b> → {new Date(ev.fechaFin).toLocaleString('es-ES')}
        </p>
        <p className="text-sm">📍 {ev.lugar}</p>
        <p className="text-sm">👤 Organiza: {ev.organizador.nombre}</p>
        <p className="text-sm whitespace-pre-wrap mt-3">{ev.descripcion}</p>
        <p className="text-sm text-slate-600 mt-3">
          🙋 <b>{totalConf}</b>{ev.capacidad ? ` / ${ev.capacidad}` : ''} confirmados
          {enEspera.length > 0 && <> · ⏳ {enEspera.length} en lista de espera</>}
        </p>
      </article>

      <section className="card">
        <h2 className="font-semibold mb-3">Tu asistencia</h2>
        <form action={rsvpAction} className="grid grid-cols-3 gap-3 items-end">
          <input type="hidden" name="eventoId" value={ev.id} />
          <div className="col-span-1">
            <label className="label">Asistencia</label>
            <select className="input" name="estado" defaultValue={miRsvp?.estado === 'NO_ASISTE' ? 'NO_ASISTE' : 'CONFIRMADO'}>
              <option value="CONFIRMADO">Confirmar</option>
              <option value="NO_ASISTE">No asistiré</option>
            </select>
          </div>
          <div className="col-span-1">
            <label className="label">Acompañantes</label>
            <input className="input" name="numAcomp" type="number" min={0} max={10} defaultValue={miRsvp?.numAcomp ?? 0} />
          </div>
          <button className="btn-primary">{miRsvp ? 'Actualizar' : 'Confirmar'}</button>
        </form>
        {miRsvp?.estado === 'LISTA_ESPERA' && (
          <p className="text-xs text-amber-700 mt-3">⏳ Estás en lista de espera (capacidad completa).</p>
        )}
      </section>

      <section className="card">
        <h2 className="font-semibold mb-3">🍽️ Aportaciones colaborativas</h2>
        {ev.aportaciones.length === 0 ? (
          <p className="text-sm text-slate-500 mb-3">Aún nadie ha aportado nada.</p>
        ) : (
          <ul className="text-sm space-y-1 mb-3">
            {ev.aportaciones.map((a) => (
              <li key={a.id}>• <b>{a.usuario.nombre}</b>: {a.descripcion}</li>
            ))}
          </ul>
        )}
        <form action={aportarAction} className="flex gap-2">
          <input type="hidden" name="eventoId" value={ev.id} />
          <input className="input flex-1" name="descripcion" placeholder="Yo traigo... (tortilla, refrescos, altavoz)" required />
          <button className="btn-secondary">+ Añadir</button>
        </form>
      </section>

      <section className="card">
        <h2 className="font-semibold mb-3">Asistentes</h2>
        {confirmados.length === 0 ? (
          <p className="text-sm text-slate-500">Nadie ha confirmado todavía.</p>
        ) : (
          <ul className="text-sm grid grid-cols-2 gap-1">
            {confirmados.map((r) => (
              <li key={r.id}>✅ {r.usuario.nombre}{r.numAcomp > 0 && ` (+${r.numAcomp})`}</li>
            ))}
          </ul>
        )}
        {enEspera.length > 0 && (
          <>
            <h3 className="font-medium text-sm mt-4 mb-2">Lista de espera</h3>
            <ul className="text-sm grid grid-cols-2 gap-1">
              {enEspera.map((r) => (
                <li key={r.id}>⏳ {r.usuario.nombre}{r.numAcomp > 0 && ` (+${r.numAcomp})`}</li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
