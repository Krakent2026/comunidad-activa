import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import { registrarMovimientoAction, editarMovimientoAction, eliminarMovimientoAction, marcarCuotaPagadaAction, condonarCuotaAction } from '../../actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function AdminFinanzas({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const cuenta = await prisma.cuentaComunidad.findUnique({ where: { comunidadId } });
  let saldo = cuenta?.saldoInicial ?? 0;
  let totalIngresos = 0;
  let totalGastos = 0;
  let movimientos: { id: string; tipo: string; concepto: string; importe: number; fecha: Date }[] = [];
  if (cuenta) {
    movimientos = await prisma.movimiento.findMany({
      where: { cuentaId: cuenta.id },
      orderBy: { fecha: 'desc' },
      take: 30,
    });
    for (const m of movimientos) {
      if (m.tipo === 'INGRESO') { totalIngresos += m.importe; saldo += m.importe; }
      else { totalGastos += m.importe; saldo -= m.importe; }
    }
  }

  const cuotasPendientes = await prisma.cuota.findMany({
    where: { comunidadId, estado: { in: ['PENDIENTE', 'VENCIDA'] } },
    include: { vivienda: { select: { identificador: true } } },
    orderBy: { fechaVencimiento: 'asc' },
    take: 30,
  });

  const hoy = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">💰 Finanzas</h1>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{saldo.toFixed(2)} €</p>
          <p className="text-xs text-slate-500">Saldo actual</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">+{totalIngresos.toFixed(2)} €</p>
          <p className="text-xs text-slate-500">Ingresos</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-red-600">-{totalGastos.toFixed(2)} €</p>
          <p className="text-xs text-slate-500">Gastos</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Registrar movimiento</h2>
          <form action={registrarMovimientoAction} className="space-y-3">
            <input type="hidden" name="comunidadId" value={comunidadId} />
            <select name="tipo" className="input" required>
              <option value="INGRESO">💰 Ingreso</option>
              <option value="GASTO">💸 Gasto</option>
            </select>
            <input name="concepto" placeholder="Concepto" className="input" required />
            <input name="importe" type="number" step="0.01" min="0.01" placeholder="Importe €" className="input" required />
            <input name="fecha" type="date" defaultValue={hoy} className="input" required />
            <button type="submit" className="btn-primary w-full">Registrar</button>
          </form>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">Cuotas pendientes ({cuotasPendientes.length})</h2>
          {cuotasPendientes.length === 0 ? (
            <p className="text-sm text-emerald-600">✅ Todo cobrado</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {cuotasPendientes.map((c) => (
                <div key={c.id} className={`p-2.5 rounded-lg text-sm border ${c.estado === 'VENCIDA' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-100'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium">🏠 {c.vivienda.identificador}</span>
                    <span className="font-bold">{c.importe.toFixed(2)} €</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Vence {new Date(c.fechaVencimiento).toLocaleDateString('es-ES')}</span>
                    <div className="flex gap-1">
                      <form action={marcarCuotaPagadaAction}>
                        <input type="hidden" name="cuotaId" value={c.id} />
                        <button type="submit" className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200">✅ Pagada</button>
                      </form>
                      <form action={condonarCuotaAction}>
                        <input type="hidden" name="cuotaId" value={c.id} />
                        <button type="submit" className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 hover:bg-slate-200">Condonar</button>
                      </form>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Movimientos recientes ({movimientos.length})</h2>
        {movimientos.length === 0 ? (
          <p className="text-sm text-slate-500">No hay movimientos</p>
        ) : (
          <div className="space-y-2">
            {movimientos.map((m) => (
              <details key={m.id} className="border rounded-lg bg-slate-50/40">
                <summary className="cursor-pointer flex items-center justify-between p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <span className={m.tipo === 'INGRESO' ? 'text-emerald-600' : 'text-red-600'}>
                      {m.tipo === 'INGRESO' ? '💰' : '💸'}
                    </span>
                    <span className="font-medium">{m.concepto}</span>
                    <span className="text-xs text-slate-400">{new Date(m.fecha).toLocaleDateString('es-ES')}</span>
                  </div>
                  <span className={`font-bold ${m.tipo === 'INGRESO' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {m.tipo === 'INGRESO' ? '+' : '-'}{m.importe.toFixed(2)} €
                  </span>
                </summary>
                <div className="p-3 pt-0 grid md:grid-cols-2 gap-3">
                  <form action={editarMovimientoAction} className="space-y-2">
                    <input type="hidden" name="id" value={m.id} />
                    <select name="tipo" defaultValue={m.tipo} className="input text-xs">
                      <option value="INGRESO">Ingreso</option>
                      <option value="GASTO">Gasto</option>
                    </select>
                    <input name="concepto" defaultValue={m.concepto} className="input text-xs" required />
                    <input name="importe" type="number" step="0.01" defaultValue={m.importe} className="input text-xs" required />
                    <input name="fecha" type="date" defaultValue={new Date(m.fecha).toISOString().slice(0, 10)} className="input text-xs" required />
                    <button type="submit" className="btn-primary text-xs w-full">Guardar</button>
                  </form>
                  <form action={eliminarMovimientoAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className="w-full px-3 py-2 rounded bg-red-50 text-red-700 hover:bg-red-100 text-xs border border-red-200">
                      🗑️ Eliminar movimiento
                    </button>
                  </form>
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
