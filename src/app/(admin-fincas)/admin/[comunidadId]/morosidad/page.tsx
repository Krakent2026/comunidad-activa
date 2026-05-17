import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import { crearExpedienteAction, actualizarExpedienteAction, eliminarExpedienteAction } from '../../actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function AdminMorosidad({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const cuotasVencidas = await prisma.cuota.findMany({
    where: { comunidadId, estado: 'VENCIDA' },
    include: { vivienda: { select: { id: true, identificador: true } } },
    orderBy: { fechaVencimiento: 'asc' },
  });

  const viviendasMap = new Map<string, { id: string; identificador: string; cuotas: typeof cuotasVencidas; total: number }>();
  for (const c of cuotasVencidas) {
    const key = c.viviendaId;
    if (!viviendasMap.has(key)) {
      viviendasMap.set(key, { id: c.vivienda.id, identificador: c.vivienda.identificador, cuotas: [], total: 0 });
    }
    const entry = viviendasMap.get(key)!;
    entry.cuotas.push(c);
    entry.total += c.importe;
  }
  const morosos = Array.from(viviendasMap.values()).sort((a, b) => b.total - a.total);

  const expedientes = await prisma.expedienteMorosidad.findMany({
    where: { comunidadId },
    include: { vivienda: { select: { identificador: true } } },
    orderBy: { ultimaAccion: 'desc' },
  });
  const activos = expedientes.filter((e) => !e.cerrado);
  const cerrados = expedientes.filter((e) => e.cerrado);

  const viviendas = await prisma.vivienda.findMany({
    where: { comunidadId }, select: { id: true, identificador: true },
    orderBy: { identificador: 'asc' },
  });

  const FASES = ['AVISO', 'REQUERIMIENTO', 'BUROFAX', 'JUDICIAL'] as const;
  const faseColor: Record<string, string> = {
    AVISO: 'bg-yellow-100 text-yellow-800',
    REQUERIMIENTO: 'bg-orange-100 text-orange-800',
    BUROFAX: 'bg-red-100 text-red-800',
    JUDICIAL: 'bg-red-200 text-red-900',
  };

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">⚠️ Morosidad</h1>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{morosos.length}</p>
          <p className="text-xs text-slate-500">Viviendas morosas</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{cuotasVencidas.length}</p>
          <p className="text-xs text-slate-500">Cuotas vencidas</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{morosos.reduce((s, m) => s + m.total, 0).toFixed(2)} €</p>
          <p className="text-xs text-slate-500">Deuda total</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Viviendas con deuda</h2>
          {morosos.length === 0 ? (
            <p className="text-sm text-emerald-600">✅ No hay morosidad</p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {morosos.map((m) => {
                const dias = Math.floor((Date.now() - new Date(m.cuotas[0].fechaVencimiento).getTime()) / 86400000);
                return (
                  <div key={m.id} className="p-3 rounded-lg bg-red-50 border border-red-100">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-900">🏠 {m.identificador}</span>
                      <span className="font-bold text-red-600">{m.total.toFixed(2)} €</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{m.cuotas.length} cuota{m.cuotas.length > 1 ? 's' : ''} · {dias} días de retraso</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Abrir expediente</h2>
          <form action={crearExpedienteAction} className="space-y-3">
            <input type="hidden" name="comunidadId" value={comunidadId} />
            <select name="viviendaId" className="input" required>
              <option value="">Seleccionar vivienda...</option>
              {viviendas.map((v) => <option key={v.id} value={v.id}>{v.identificador}</option>)}
            </select>
            <select name="fase" className="input" required>
              {FASES.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <input name="deudaTotal" type="number" step="0.01" min="0" placeholder="Deuda total €" className="input" required />
            <textarea name="notas" placeholder="Notas / observaciones" className="input" rows={2} />
            <button type="submit" className="btn-primary w-full">Abrir expediente</button>
          </form>
        </div>
      </div>

      {activos.length > 0 && (
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Expedientes activos ({activos.length})</h2>
          <div className="space-y-3">
            {activos.map((e) => (
              <div key={e.id} className="p-3 rounded-lg bg-slate-50 border">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">🏠 {e.vivienda.identificador}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${faseColor[e.fase]}`}>{e.fase}</span>
                  </div>
                  <span className="font-bold text-red-600">{e.deudaTotal.toFixed(2)} €</span>
                </div>
                {e.notas && <p className="text-xs text-slate-500 mb-2">{e.notas}</p>}
                <div className="flex flex-wrap items-center gap-2">
                  <form action={actualizarExpedienteAction} className="flex flex-wrap items-center gap-2 flex-1">
                    <input type="hidden" name="expedienteId" value={e.id} />
                    <select name="fase" className="input text-xs py-1" defaultValue={e.fase}>
                      {FASES.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                    <input name="notas" placeholder="Actualizar notas" className="input text-xs py-1 flex-1 min-w-[150px]" defaultValue={e.notas ?? ''} />
                    <button type="submit" name="cerrado" value="false" className="text-xs px-2 py-1 rounded bg-amber-100 text-amber-700 hover:bg-amber-200">Actualizar</button>
                    <button type="submit" name="cerrado" value="true" className="text-xs px-2 py-1 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200">Cerrar</button>
                  </form>
                  <form action={eliminarExpedienteAction}>
                    <input type="hidden" name="id" value={e.id} />
                    <button type="submit" className="text-xs px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200">🗑️</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {cerrados.length > 0 && (
        <details className="card p-5">
          <summary className="font-semibold text-slate-900 cursor-pointer">Cerrados ({cerrados.length})</summary>
          <div className="space-y-2 mt-3">
            {cerrados.map((e) => (
              <div key={e.id} className="flex items-center justify-between p-2 rounded bg-slate-50 text-sm">
                <span>🏠 {e.vivienda.identificador} · {e.fase}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">{e.deudaTotal.toFixed(2)} €</span>
                  <form action={eliminarExpedienteAction}>
                    <input type="hidden" name="id" value={e.id} />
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
