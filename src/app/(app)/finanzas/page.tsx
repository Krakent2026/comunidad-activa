import { prisma } from '@/lib/prisma';
import {
  requireUser, getActiveMembership, isPresidenteOTesorero, isJunta,
} from '@/lib/permissions';
import {
  registrarMovimientoAction, setSaldoInicialAction, emitirCuotaOrdinariaAction,
  crearDerramaAction, marcarCuotaPagadaAction,
} from './actions';
import Link from 'next/link';
import { SuscripcionAppCard } from '@/components/suscripcion-app-card';
const fmtEUR = (n: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);

const ESTADO_TONE: Record<string, string> = {
  PENDIENTE: 'bg-amber-100 text-amber-800',
  PAGADA: 'bg-emerald-100 text-emerald-800',
  VENCIDA: 'bg-red-100 text-red-800',
  CONDONADA: 'bg-slate-100 text-slate-700',
};

export default async function FinanzasPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const cId = m.comunidadId;
  const puedeGestionar = isPresidenteOTesorero(m.rol);

  const cuotasComunidad = isJunta(m.rol)
    ? await prisma.cuota.findMany({
        where: { comunidadId: cId, estado: { in: ['PENDIENTE', 'VENCIDA'] } },
        include: { vivienda: true },
        orderBy: { fechaVencimiento: 'asc' },
        take: 50,
      })
    : [];

  const [cuenta, movimientos, cuotasMias, derramas] = await Promise.all([
    prisma.cuentaComunidad.findUnique({ where: { comunidadId: cId } }),
    prisma.movimiento.findMany({
      where: { cuenta: { comunidadId: cId } },
      orderBy: { fecha: 'desc' },
      take: 30,
      include: { registradoPor: true },
    }),
    m.viviendaId
      ? prisma.cuota.findMany({
          where: { viviendaId: m.viviendaId },
          orderBy: { fechaVencimiento: 'desc' },
        })
      : Promise.resolve([] as Awaited<ReturnType<typeof prisma.cuota.findMany>>),
    prisma.derrama.findMany({
      where: { comunidadId: cId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { cuotas: true } } },
    }),
  ]);

  const saldo = (cuenta?.saldoInicial ?? 0) +
    movimientos.reduce((a, mv) => a + (mv.tipo === 'INGRESO' ? mv.importe : -mv.importe), 0);

  // KPIs financieros avanzados
  const ingresos12m = movimientos.filter((mv) => mv.tipo === 'INGRESO').reduce((a, mv) => a + mv.importe, 0);
  const gastos12m = movimientos.filter((mv) => mv.tipo === 'GASTO').reduce((a, mv) => a + mv.importe, 0);
  const cuotasVencidasAgg = isJunta(m.rol)
    ? await prisma.cuota.aggregate({
        where: { comunidadId: cId, estado: { in: ['PENDIENTE', 'VENCIDA'] }, fechaVencimiento: { lt: new Date() } },
        _sum: { importe: true },
        _count: true,
      })
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold">Finanzas</h1>
        <nav className="flex gap-2 text-sm">
          {puedeGestionar && (
            <>
              <Link href="/finanzas/morosidad" className="btn-secondary text-xs">⚠️ Morosidad</Link>
              <Link href="/finanzas/banca" className="btn-secondary text-xs">🏦 Banca PSD2</Link>
              <a href="/finanzas/export" className="btn-secondary text-xs">⬇️ Exportar CSV</a>
            </>
          )}
        </nav>
      </div>

      {/* DASHBOARD FINANCIERO AVANZADO */}
      {isJunta(m.rol) && (
        <section className="grid md:grid-cols-4 gap-3">
          <div className="card">
            <p className="text-xs uppercase text-slate-500">Saldo actual</p>
            <p className="text-xl font-bold text-brand-700">{fmtEUR(saldo)}</p>
          </div>
          <div className="card">
            <p className="text-xs uppercase text-slate-500">Ingresos (recientes)</p>
            <p className="text-xl font-bold text-emerald-700">{fmtEUR(ingresos12m)}</p>
          </div>
          <div className="card">
            <p className="text-xs uppercase text-slate-500">Gastos (recientes)</p>
            <p className="text-xl font-bold text-red-700">{fmtEUR(gastos12m)}</p>
          </div>
          <div className="card">
            <p className="text-xs uppercase text-slate-500">Morosidad acumulada</p>
            <p className="text-xl font-bold text-orange-700">
              {fmtEUR(cuotasVencidasAgg?._sum.importe ?? 0)}
            </p>
            <p className="text-[10px] text-slate-500">{cuotasVencidasAgg?._count ?? 0} cuota(s)</p>
          </div>
        </section>
      )}

      {/* SALDO */}
      <section className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase text-slate-500">Saldo cuenta de la comunidad</p>
            <p className="text-3xl font-bold text-brand-700">{fmtEUR(saldo)}</p>
            <p className="text-xs text-slate-500">
              Saldo inicial: {fmtEUR(cuenta?.saldoInicial ?? 0)} · {movimientos.length} movimientos recientes
            </p>
          </div>
          {puedeGestionar && (
            <form action={setSaldoInicialAction} className="flex items-end gap-2">
              <div>
                <label className="label">Saldo inicial</label>
                <input className="input" name="saldoInicial" type="number" step="0.01"
                  defaultValue={cuenta?.saldoInicial ?? 0} />
              </div>
              <button className="btn-secondary text-xs">Guardar</button>
            </form>
          )}
        </div>
      </section>

      {/* MOVIMIENTOS */}
      <section className="card">
        <h2 className="font-semibold mb-3">📒 Movimientos</h2>
        {puedeGestionar && (
          <form action={registrarMovimientoAction} className="grid md:grid-cols-5 gap-2 items-end mb-4 text-sm">
            <div>
              <label className="label">Tipo</label>
              <select className="input" name="tipo">
                <option value="INGRESO">Ingreso</option>
                <option value="GASTO">Gasto</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="label">Concepto</label>
              <input className="input" name="concepto" required />
            </div>
            <div>
              <label className="label">Importe €</label>
              <input className="input" name="importe" type="number" step="0.01" required />
            </div>
            <div>
              <label className="label">Fecha</label>
              <input className="input" name="fecha" type="date" required defaultValue={new Date().toISOString().slice(0,10)} />
            </div>
            <button className="btn-primary md:col-span-5">+ Registrar movimiento</button>
          </form>
        )}
        {movimientos.length === 0 ? (
          <p className="text-sm text-slate-500">Sin movimientos.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr><th className="py-2">Fecha</th><th>Concepto</th><th>Tipo</th><th className="text-right">Importe</th><th>Registrado por</th></tr>
            </thead>
            <tbody>
              {movimientos.map((mv) => (
                <tr key={mv.id} className="border-t">
                  <td className="py-2">{new Date(mv.fecha).toLocaleDateString('es-ES')}</td>
                  <td>{mv.concepto}</td>
                  <td>
                    <span className={`badge ${mv.tipo === 'INGRESO' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                      {mv.tipo}
                    </span>
                  </td>
                  <td className={`text-right font-mono ${mv.tipo === 'INGRESO' ? 'text-emerald-700' : 'text-red-700'}`}>
                    {mv.tipo === 'INGRESO' ? '+' : '−'} {fmtEUR(mv.importe)}
                  </td>
                  <td className="text-slate-600">{mv.registradoPor.nombre}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* DERRAMAS */}
      <section className="card">
        <h2 className="font-semibold mb-3">🏗️ Derramas extraordinarias</h2>
        {puedeGestionar && (
          <form action={crearDerramaAction} className="grid md:grid-cols-6 gap-2 items-end mb-4 text-sm">
            <div className="md:col-span-2"><label className="label">Título</label><input className="input" name="titulo" required /></div>
            <div><label className="label">Importe total €</label><input className="input" name="importeTotal" type="number" step="0.01" required /></div>
            <div><label className="label">N.º pagos</label><input className="input" name="numPagos" type="number" min={1} max={36} defaultValue={1} /></div>
            <div><label className="label">1.er vencimiento</label><input className="input" name="primerVencimiento" type="date" required /></div>
            <div><label className="label">Acta (ref.)</label><input className="input" name="aprobadaEnActa" placeholder="Acta 2026-04..." /></div>
            <div className="md:col-span-6"><label className="label">Descripción</label><input className="input" name="descripcion" /></div>
            <button className="btn-primary md:col-span-6">+ Aprobar y emitir derrama</button>
          </form>
        )}
        {derramas.length === 0 ? (
          <p className="text-sm text-slate-500">No hay derramas.</p>
        ) : (
          <ul className="text-sm space-y-1">
            {derramas.map((d) => (
              <li key={d.id} className="border-t py-2 flex justify-between">
                <span>
                  <b>{d.titulo}</b> · {fmtEUR(d.importeTotal)} en {d.numPagos} pago(s) · {d._count.cuotas} cuotas generadas
                  {d.aprobadaEnActa && <> · <span className="text-slate-500">{d.aprobadaEnActa}</span></>}
                </span>
                <span className="text-slate-500">{new Date(d.createdAt).toLocaleDateString('es-ES')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* SUSCRIPCIÓN APP (visible para junta) */}
      {puedeGestionar && <SuscripcionAppCard comunidadId={cId} />}

      {/* CUOTAS ORDINARIAS - emisión */}
      {puedeGestionar && (
        <section className="card">
          <h2 className="font-semibold mb-3">💶 Emitir cuota ordinaria</h2>          <form action={emitirCuotaOrdinariaAction} className="grid md:grid-cols-5 gap-2 items-end text-sm">
            <div className="md:col-span-2"><label className="label">Concepto</label><input className="input" name="concepto" required placeholder="Cuota mensual mayo" /></div>
            <div><label className="label">Total a repartir €</label><input className="input" name="importeBase" type="number" step="0.01" required /></div>
            <div>
              <label className="label">Reparto</label>
              <select className="input" name="modo">
                <option value="POR_COEFICIENTE">Por coeficiente</option>
                <option value="POR_PARTES_IGUALES">Partes iguales</option>
              </select>
            </div>
            <div><label className="label">Fecha emisión</label><input className="input" name="fechaEmision" type="date" required defaultValue={new Date().toISOString().slice(0,10)} /></div>
            <div><label className="label">Vencimiento</label><input className="input" name="fechaVencimiento" type="date" required /></div>
            <button className="btn-primary md:col-span-5">+ Emitir a todas las viviendas</button>
          </form>
        </section>
      )}

      {/* CUOTAS PENDIENTES (vista junta) */}
      {isJunta(m.rol) && cuotasComunidad.length > 0 && (
        <section className="card">
          <h2 className="font-semibold mb-3">⚠️ Cuotas pendientes en la comunidad ({cuotasComunidad.length})</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr><th className="py-2">Vivienda</th><th>Concepto</th><th>Vence</th><th>Origen</th><th className="text-right">Importe</th><th></th></tr>
            </thead>
            <tbody>
              {cuotasComunidad.map((c) => (
                <tr key={c.id} className="border-t">
                  <td className="py-2">{c.vivienda.identificador}</td>
                  <td>{c.concepto}</td>
                  <td>{new Date(c.fechaVencimiento).toLocaleDateString('es-ES')}</td>
                  <td>{c.origen}</td>
                  <td className="text-right font-mono">{fmtEUR(c.importe)}</td>
                  <td>
                    {puedeGestionar && (
                      <form action={marcarCuotaPagadaAction}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="btn-secondary text-xs">Marcar pagada</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* MIS CUOTAS */}
      {m.viviendaId && (
        <section className="card">
          <h2 className="font-semibold mb-3">🏠 Mis cuotas (vivienda {m.vivienda?.identificador})</h2>
          {cuotasMias.length === 0 ? (
            <p className="text-sm text-slate-500">No tienes cuotas registradas.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500">
                <tr><th className="py-2">Concepto</th><th>Origen</th><th>Vence</th><th>Estado</th><th className="text-right">Importe</th></tr>
              </thead>
              <tbody>
                {cuotasMias.map((c) => (
                  <tr key={c.id} className="border-t">
                    <td className="py-2">{c.concepto}</td>
                    <td>{c.origen}</td>
                    <td>{new Date(c.fechaVencimiento).toLocaleDateString('es-ES')}</td>
                    <td><span className={`badge ${ESTADO_TONE[c.estado] ?? 'bg-slate-100'}`}>{c.estado}</span></td>
                    <td className="text-right font-mono">{fmtEUR(c.importe)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
