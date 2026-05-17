import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import { convocarJuntaAction, editarReunionAction, cancelarReunionAction, eliminarReunionAction } from '../../actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default async function AdminJuntas({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const reuniones = await prisma.reunion.findMany({
    where: { comunidadId },
    include: {
      acta: { select: { id: true, cerrada: true } },
    },
    orderBy: { fechaInicio: 'desc' },
    take: 30,
  });

  const proximas = reuniones.filter((r) => new Date(r.fechaInicio) >= new Date() && !r.cancelada);
  const pasadas = reuniones.filter((r) => new Date(r.fechaInicio) < new Date() || r.cancelada);

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">🏛️ Juntas y Reuniones</h1>
      </div>

      <details className="card p-5" open>
        <summary className="font-semibold text-slate-900 cursor-pointer">📅 Convocar nueva junta</summary>
        <form action={convocarJuntaAction} className="space-y-3 mt-4">
          <input type="hidden" name="comunidadId" value={comunidadId} />
          <input name="titulo" placeholder="Título" className="input" required />
          <select name="tipo" className="input">
            <option value="ORDINARIA">Ordinaria</option>
            <option value="EXTRAORDINARIA">Extraordinaria</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500">Inicio</label>
              <input name="fechaInicio" type="datetime-local" className="input" required />
            </div>
            <div>
              <label className="text-xs text-slate-500">Fin</label>
              <input name="fechaFin" type="datetime-local" className="input" required />
            </div>
          </div>
          <input name="lugar" placeholder="Lugar" className="input" required />
          <textarea name="ordenDelDia" placeholder="Orden del día (un punto por línea)" className="input" rows={4} required />
          <button type="submit" className="btn-primary w-full">🏛️ Convocar y notificar a vecinos</button>
        </form>
      </details>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Próximas ({proximas.length})</h2>
        {proximas.length === 0 ? (
          <p className="text-sm text-slate-500">No hay juntas programadas</p>
        ) : (
          <div className="space-y-3">
            {proximas.map((r) => (
              <details key={r.id} className="border rounded-lg bg-emerald-50/40 border-emerald-200">
                <summary className="cursor-pointer p-3 flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{r.titulo}</h3>
                    <p className="text-xs text-slate-600">📅 {new Date(r.fechaInicio).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })} · 📍 {r.lugar}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${r.tipo === 'EXTRAORDINARIA' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{r.tipo}</span>
                </summary>

                <div className="p-3 pt-0 space-y-3">
                  <div className="text-xs whitespace-pre-line bg-white border rounded p-2 text-slate-600">{r.ordenDelDia}</div>

                  <details>
                    <summary className="text-xs text-slate-600 cursor-pointer">✏️ Editar reunión</summary>
                    <form action={editarReunionAction} className="space-y-2 mt-2">
                      <input type="hidden" name="id" value={r.id} />
                      <input name="titulo" defaultValue={r.titulo} className="input text-xs" required />
                      <select name="tipo" defaultValue={r.tipo} className="input text-xs">
                        <option value="ORDINARIA">Ordinaria</option>
                        <option value="EXTRAORDINARIA">Extraordinaria</option>
                      </select>
                      <div className="grid grid-cols-2 gap-2">
                        <input name="fechaInicio" type="datetime-local" defaultValue={toLocalInput(new Date(r.fechaInicio))} className="input text-xs" required />
                        <input name="fechaFin" type="datetime-local" defaultValue={toLocalInput(new Date(r.fechaFin))} className="input text-xs" required />
                      </div>
                      <input name="lugar" defaultValue={r.lugar} className="input text-xs" required />
                      <textarea name="ordenDelDia" defaultValue={r.ordenDelDia} className="input text-xs" rows={3} required />
                      <button type="submit" className="btn-primary text-xs w-full">Guardar y notificar cambios</button>
                    </form>
                  </details>

                  <form action={cancelarReunionAction} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <input name="motivo" placeholder="Motivo de la cancelación" className="input text-xs flex-1" />
                    <button type="submit" className="text-xs px-3 py-1 rounded bg-amber-100 text-amber-700 hover:bg-amber-200">❌ Cancelar reunión</button>
                  </form>

                  <form action={eliminarReunionAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button type="submit" className="w-full text-xs px-3 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200">
                      🗑️ Eliminar (sin notificar)
                    </button>
                  </form>
                </div>
              </details>
            ))}
          </div>
        )}
      </div>

      {pasadas.length > 0 && (
        <details className="card p-5">
          <summary className="font-semibold text-slate-900 cursor-pointer">Historial / canceladas ({pasadas.length})</summary>
          <div className="space-y-2 mt-3">
            {pasadas.map((r) => (
              <div key={r.id} className={`flex items-center justify-between p-2 rounded text-sm ${r.cancelada ? 'bg-amber-50' : 'bg-slate-50'}`}>
                <div>
                  <span className="font-medium">{r.cancelada && '❌ '}{r.titulo}</span>
                  <span className="text-xs text-slate-400 ml-2">{new Date(r.fechaInicio).toLocaleDateString('es-ES')}</span>
                  {r.cancelada && r.motivoCancelacion && <span className="text-xs text-amber-700 ml-2">— {r.motivoCancelacion}</span>}
                </div>
                <div className="flex items-center gap-2">
                  {r.acta ? (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${r.acta.cerrada ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {r.acta.cerrada ? 'Acta cerrada' : 'Acta abierta'}
                    </span>
                  ) : !r.cancelada && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">Sin acta</span>
                  )}
                  <form action={eliminarReunionAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button type="submit" className="text-xs text-red-500 hover:text-red-700">🗑️</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
