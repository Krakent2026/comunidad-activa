import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta, isPresidente } from '@/lib/permissions';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { convocarReunionAction } from '../../votaciones/actions';
import { guardarActaAction, firmarActaAction, cerrarActaAction } from '../../actas/actions';

export default async function ReunionDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const junta = isJunta(m.rol);
  const presidente = isPresidente(m.rol);

  const r = await prisma.reunion.findUnique({
    where: { id },
    include: {
      acta: { include: { firmas: { include: { usuario: true } } } },
      votaciones: { orderBy: { createdAt: 'desc' }, include: { votos: true } },
    },
  });
  if (!r || r.comunidadId !== m.comunidadId) notFound();

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">{r.titulo}</h1>
      <div className="card space-y-2">
        <p className="text-sm">
          <b>Tipo:</b> {r.tipo} ·{' '}
          <b>Inicio:</b> {new Date(r.fechaInicio).toLocaleString('es-ES')} ·{' '}
          <b>Fin:</b> {new Date(r.fechaFin).toLocaleString('es-ES')}
        </p>
        <p className="text-sm"><b>Lugar:</b> {r.lugar}</p>
        <div>
          <p className="font-medium mt-3 mb-1 text-sm">Orden del día</p>
          <pre className="text-sm whitespace-pre-wrap font-sans">{r.ordenDelDia}</pre>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <Link href={`/calendario/${r.id}/ics`} className="btn-secondary text-sm">
            📅 Descargar .ics (Google / Apple / Outlook)
          </Link>
          {junta && !r.convocada && (
            <form action={convocarReunionAction}>
              <input type="hidden" name="reunionId" value={r.id} />
              <button className="btn-primary text-sm">📜 Convocar oficialmente</button>
            </form>
          )}
        </div>
        {r.convocada && (
          <div className="bg-blue-50 border border-blue-200 rounded p-3 mt-3 text-xs">
            <p>📜 <b>Convocada</b> el {r.convocadaAt && new Date(r.convocadaAt).toLocaleString('es-ES')}</p>
            <p>1ª: {r.primeraConvocatoria && new Date(r.primeraConvocatoria).toLocaleString('es-ES')} — {r.cuorum1}</p>
            <p>2ª: {r.segundaConvocatoria && new Date(r.segundaConvocatoria).toLocaleString('es-ES')} — {r.cuorum2}</p>
          </div>
        )}
      </div>

      {r.votaciones.length > 0 && (
        <section className="card">
          <h2 className="font-semibold mb-2">🗳️ Votaciones de esta junta</h2>
          <ul className="space-y-1 text-sm">
            {r.votaciones.map((v) => (
              <li key={v.id}>
                <Link href={`/votaciones/${v.id}`} className="text-brand-700 underline">
                  {v.titulo} — {v.cerrada ? v.resultado : 'Abierta'}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2 className="font-semibold mb-2">📜 Acta de la junta</h2>

        {r.acta?.cerrada ? (
          <div>
            <div className="bg-emerald-50 border border-emerald-200 rounded p-3 text-xs mb-3">
              ✅ Acta cerrada. Hash: <code>{r.acta.hashContenido?.slice(0, 32)}…</code>
            </div>
            <article className="whitespace-pre-wrap text-sm border rounded p-3 bg-white">
              {r.acta.contenido}
            </article>
            {r.acta.resumenIA && (
              <article className="mt-3 bg-violet-50 border border-violet-200 rounded p-3 text-xs whitespace-pre-wrap">
                {r.acta.resumenIA}
              </article>
            )}
            <p className="text-xs text-slate-500 mt-3">Firmada por:</p>
            <ul className="text-xs">
              {r.acta.firmas.map((f) => (
                <li key={f.id}>✓ {f.usuario.nombre} ({f.rolFirma}) — {f.hashFirma.slice(0, 12)}…</li>
              ))}
            </ul>
          </div>
        ) : junta ? (
          <>
            <form action={guardarActaAction} className="space-y-3">
              <input type="hidden" name="reunionId" value={r.id} />
              <textarea
                className="input min-h-60 font-mono text-xs"
                name="contenido"
                defaultValue={r.acta?.contenido ?? `# Acta de la junta\n\nFecha: ${new Date(r.fechaInicio).toLocaleDateString('es-ES')}\n\n## Asistentes\n- ...\n\n## Acuerdos\n1. ...`}
                required
              />
              <button className="btn-primary text-sm">💾 Guardar borrador</button>
            </form>
            {r.acta && (
              <div className="mt-4 space-y-3">
                {r.acta.resumenIA && (
                  <article className="bg-violet-50 border border-violet-200 rounded p-3 text-xs whitespace-pre-wrap">
                    {r.acta.resumenIA}
                  </article>
                )}
                <form action={firmarActaAction} className="flex gap-2">
                  <input type="hidden" name="actaId" value={r.acta.id} />
                  <select className="input flex-1 text-sm" name="rolFirma">
                    <option value="PRESIDENTE">Firmar como Presidente</option>
                    <option value="SECRETARIO">Firmar como Secretario</option>
                    <option value="VOCAL">Firmar como Vocal</option>
                  </select>
                  <button className="btn-secondary text-sm">✍️ Firmar</button>
                </form>
                <p className="text-xs text-slate-500">Firmas actuales: {r.acta.firmas.length}</p>
                {presidente && (
                  <form action={cerrarActaAction}>
                    <input type="hidden" name="actaId" value={r.acta.id} />
                    <button className="btn-danger text-sm">🔒 Cerrar acta (irreversible)</button>
                  </form>
                )}
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-500">El acta aún no está disponible.</p>
        )}
      </section>
    </div>
  );
}
