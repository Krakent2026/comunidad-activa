import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-permissions';
import { generarFacturasMensualAction, marcarFacturaPagadaAction, anularFacturaAction, eliminarFacturaAction } from '../actions';
import { periodoActual, TARIFA_BASE_POR_PROPIETARIO, TARIFA_FIJA_SUGERIDA, calcularImportePorPropietario } from '@/lib/billing';
import Link from 'next/link';

const ESTADOS = ['', 'PENDIENTE', 'PAGADA', 'VENCIDA', 'ANULADA'] as const;
type Modo = 'POR_PROPIETARIO' | 'FIJO_GLOBAL' | 'FIJO_PERSONALIZADO';

export default async function SuperAdminFacturacionPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; estado?: string; modo?: string; tarifa?: string; importeFijo?: string }>;
}) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const periodoFiltro = (sp.periodo ?? '').trim();
  const estadoFiltro = (sp.estado ?? '').trim();
  const modo: Modo = (sp.modo as Modo) ?? 'POR_PROPIETARIO';
  const tarifaActual = Number(sp.tarifa ?? TARIFA_BASE_POR_PROPIETARIO);
  const importeFijoActual = Number(sp.importeFijo ?? TARIFA_FIJA_SUGERIDA);

  const where: Record<string, unknown> = {};
  if (periodoFiltro) where.periodo = periodoFiltro;
  if (estadoFiltro) where.estado = estadoFiltro;

  const periodoSugerido = periodoActual();

  const [facturas, agregados, comunidadesActivas, comunidadesPreview, periodos] = await Promise.all([
    prisma.facturaApp.findMany({
      where,
      include: {
        comunidad: {
          select: {
            id: true, nombre: true, ciudad: true, provincia: true,
            _count: { select: { viviendas: true } },
            admins: { where: { activo: true }, include: { admin: { select: { nombre: true } } } },
            miembros: { where: { rol: 'PRESIDENTE', aprobado: true }, include: { usuario: { select: { nombre: true } } } },
          },
        },
      },
      orderBy: [{ periodo: 'desc' }, { estado: 'asc' }],
      take: 300,
    }),
    prisma.facturaApp.groupBy({
      by: ['estado'],
      _sum: { importe: true },
      _count: true,
    }),
    prisma.comunidad.count({ where: { activa: true } }),
    prisma.comunidad.findMany({
      where: { activa: true },
      select: {
        id: true, nombre: true, ciudad: true, provincia: true,
        _count: { select: { viviendas: true } },
        miembros: {
          where: { aprobado: true },
          select: { rol: true },
        },
        facturasApp: {
          where: { periodo: periodoSugerido },
          select: { id: true, estado: true },
        },
      },
      orderBy: [{ provincia: 'asc' }, { nombre: 'asc' }],
    }),
    prisma.facturaApp.findMany({
      distinct: ['periodo'],
      select: { periodo: true },
      orderBy: { periodo: 'desc' },
      take: 24,
    }),
  ]);

  const totales: Record<string, { count: number; importe: number }> = {
    PENDIENTE: { count: 0, importe: 0 },
    PAGADA: { count: 0, importe: 0 },
    VENCIDA: { count: 0, importe: 0 },
    ANULADA: { count: 0, importe: 0 },
  };
  for (const a of agregados) {
    if (totales[a.estado]) totales[a.estado] = { count: a._count, importe: a._sum.importe ?? 0 };
  }

  // Preview con propietarios y factura existente
  const previewRows = comunidadesPreview.map((c) => {
    const numPropietarios = c.miembros.filter((m) => m.rol === 'PROPIETARIO').length;
    const yaEmitida = c.facturasApp[0];
    return {
      id: c.id,
      nombre: c.nombre,
      ciudad: c.ciudad,
      provincia: c.provincia,
      viviendas: c._count.viviendas,
      propietarios: numPropietarios,
      yaEmitida,
    };
  });

  function tabClass(activo: boolean) {
    return `px-4 py-2 text-sm font-medium border-b-2 ${activo ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">💳 Facturación SaaS</h1>
        <p className="text-sm text-slate-500">Suscripciones de comunidades a la plataforma</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-slate-700">{comunidadesActivas}</p>
          <p className="text-[10px] text-slate-500 uppercase">Comunidades activas</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-emerald-600">{totales.PAGADA.importe.toFixed(2)} €</p>
          <p className="text-[10px] text-slate-500 uppercase">Cobrado ({totales.PAGADA.count})</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-amber-600">{totales.PENDIENTE.importe.toFixed(2)} €</p>
          <p className="text-[10px] text-slate-500 uppercase">Pendiente ({totales.PENDIENTE.count})</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-red-600">{totales.VENCIDA.importe.toFixed(2)} €</p>
          <p className="text-[10px] text-slate-500 uppercase">Vencido ({totales.VENCIDA.count})</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-slate-400">{totales.ANULADA.importe.toFixed(2)} €</p>
          <p className="text-[10px] text-slate-500 uppercase">Anulado ({totales.ANULADA.count})</p>
        </div>
      </div>

      {/* EMITIR FACTURACIÓN MENSUAL */}
      <div className="card p-0 overflow-hidden">
        <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-3">
          <h2 className="font-semibold text-slate-900">📤 Emitir facturación mensual</h2>
          <p className="text-xs text-slate-600 mt-1">
            Elige el modo de cálculo. Las comunidades con factura ya emitida en el periodo se omitirán automáticamente.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex border-b bg-white px-5">
          <Link href="?modo=POR_PROPIETARIO" className={tabClass(modo === 'POR_PROPIETARIO')}>
            👥 Por propietario
          </Link>
          <Link href="?modo=FIJO_GLOBAL" className={tabClass(modo === 'FIJO_GLOBAL')}>
            💶 Cantidad fija (todas)
          </Link>
          <Link href="?modo=FIJO_PERSONALIZADO" className={tabClass(modo === 'FIJO_PERSONALIZADO')}>
            🎯 Importe por comunidad
          </Link>
        </div>

        <div className="p-5">
          {modo === 'POR_PROPIETARIO' && (
            <form action={generarFacturasMensualAction} className="space-y-3">
              <input type="hidden" name="modo" value="POR_PROPIETARIO" />
              <p className="text-sm text-slate-600">
                Misma tarifa para todas las comunidades. Importe = nº propietarios × tarifa, sin mínimo.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="text-xs font-medium text-slate-600">Periodo</label>
                  <input name="periodo" defaultValue={periodoSugerido} pattern="\d{4}-\d{2}" className="input mt-1" required />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Tarifa €/propietario</label>
                  <input name="tarifa" type="number" step="0.01" min="0" defaultValue={tarifaActual} className="input mt-1" required />
                </div>
                <button type="submit" className="btn-primary">Emitir facturas del periodo</button>
              </div>

              <div className="rounded-lg border bg-slate-50 p-3 mt-3">
                <h3 className="text-xs font-semibold text-slate-700 mb-2">Vista previa para periodo {periodoSugerido}</h3>
                <table className="w-full text-xs">
                  <thead className="text-left text-slate-500 border-b">
                    <tr>
                      <th className="py-1">Comunidad</th>
                      <th className="text-right">Viviendas</th>
                      <th className="text-right">Propietarios</th>
                      <th className="text-right">Importe</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((r) => {
                      const importe = calcularImportePorPropietario(r.propietarios, tarifaActual);
                      return (
                        <tr key={r.id} className="border-b last:border-b-0">
                          <td className="py-1">{r.nombre} <span className="text-slate-400">({r.ciudad})</span></td>
                          <td className="text-right">{r.viviendas}</td>
                          <td className="text-right">{r.propietarios}</td>
                          <td className="text-right font-mono">{importe.toFixed(2)} €</td>
                          <td>
                            {r.yaEmitida
                              ? <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">Ya emitida</span>
                              : <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">Nueva</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t-2 font-semibold">
                    <tr>
                      <td className="py-1">Total a emitir</td>
                      <td></td>
                      <td></td>
                      <td className="text-right font-mono">
                        {previewRows
                          .filter((r) => !r.yaEmitida)
                          .reduce((s, r) => s + calcularImportePorPropietario(r.propietarios, tarifaActual), 0)
                          .toFixed(2)} €
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <p className="text-[10px] text-slate-500">
                💡 Cambia la tarifa y pulsa <Link href={`?modo=POR_PROPIETARIO&tarifa=${tarifaActual}`} className="underline">recalcular</Link> usando este enlace, o navega entre pestañas.
              </p>
            </form>
          )}

          {modo === 'FIJO_GLOBAL' && (
            <form action={generarFacturasMensualAction} className="space-y-3">
              <input type="hidden" name="modo" value="FIJO_GLOBAL" />
              <p className="text-sm text-slate-600">
                Misma cantidad fija aplicada a todas las comunidades activas.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="text-xs font-medium text-slate-600">Periodo</label>
                  <input name="periodo" defaultValue={periodoSugerido} pattern="\d{4}-\d{2}" className="input mt-1" required />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Importe fijo €</label>
                  <input name="importeFijo" type="number" step="0.01" min="0.01" defaultValue={importeFijoActual} className="input mt-1" required />
                </div>
                <button type="submit" className="btn-primary">Emitir facturas del periodo</button>
              </div>
              <p className="text-xs text-slate-500">
                Se generarán <b>{previewRows.filter((r) => !r.yaEmitida).length}</b> facturas nuevas
                (de {previewRows.length} comunidades activas, {previewRows.filter((r) => r.yaEmitida).length} ya emitidas en {periodoSugerido}).
              </p>
            </form>
          )}

          {modo === 'FIJO_PERSONALIZADO' && (
            <form action={generarFacturasMensualAction} className="space-y-3">
              <input type="hidden" name="modo" value="FIJO_PERSONALIZADO" />
              <p className="text-sm text-slate-600">
                Edita el importe de cada comunidad. Deja vacío para omitir esa comunidad.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="text-xs font-medium text-slate-600">Periodo</label>
                  <input name="periodo" defaultValue={periodoSugerido} pattern="\d{4}-\d{2}" className="input mt-1" required />
                </div>
                <button type="submit" className="btn-primary md:col-start-3">Emitir facturas del periodo</button>
              </div>

              <div className="rounded-lg border bg-slate-50 p-3 mt-3 max-h-[480px] overflow-auto">
                <table className="w-full text-xs">
                  <thead className="text-left text-slate-500 border-b sticky top-0 bg-slate-50">
                    <tr>
                      <th className="py-1">Comunidad</th>
                      <th className="text-right">Viv.</th>
                      <th className="text-right">Prop.</th>
                      <th>Sugerido</th>
                      <th className="text-right">Importe a emitir €</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((r) => {
                      const sugerido = calcularImportePorPropietario(r.propietarios, tarifaActual);
                      return (
                        <tr key={r.id} className={`border-b last:border-b-0 ${r.yaEmitida ? 'opacity-50' : ''}`}>
                          <td className="py-1">
                            {r.nombre} <span className="text-slate-400">({r.ciudad}, {r.provincia})</span>
                            {r.yaEmitida && (
                              <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">Ya emitida</span>
                            )}
                          </td>
                          <td className="text-right">{r.viviendas}</td>
                          <td className="text-right">{r.propietarios}</td>
                          <td className="text-slate-500 text-[10px]">{sugerido.toFixed(2)} €</td>
                          <td className="text-right">
                            <input
                              name={`importe_${r.id}`}
                              type="number"
                              step="0.01"
                              min="0"
                              defaultValue={r.yaEmitida ? '' : sugerido.toFixed(2)}
                              placeholder={r.yaEmitida ? 'omitida' : 'vacío = omitir'}
                              disabled={!!r.yaEmitida}
                              className="input text-xs w-28 ml-auto"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-slate-500">
                💡 El valor por defecto es el importe sugerido por número de propietarios (tarifa {tarifaActual} €/prop). Edítalo según convenga.
              </p>
            </form>
          )}
        </div>
      </div>

      {/* FILTROS */}
      <form method="GET" className="card p-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[150px]">
          <label className="text-xs font-medium text-slate-600">Periodo</label>
          <select name="periodo" defaultValue={periodoFiltro} className="input mt-1">
            <option value="">— Todos —</option>
            {periodos.map((p) => <option key={p.periodo} value={p.periodo}>{p.periodo}</option>)}
          </select>
        </div>
        <div className="min-w-[150px]">
          <label className="text-xs font-medium text-slate-600">Estado</label>
          <select name="estado" defaultValue={estadoFiltro} className="input mt-1">
            {ESTADOS.map((e) => <option key={e} value={e}>{e || '— Todos —'}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary">🔍 Filtrar</button>
        {(periodoFiltro || estadoFiltro) && (
          <Link href="/superadmin/facturacion" className="text-sm text-slate-600 hover:underline">Limpiar</Link>
        )}
      </form>

      {/* LISTADO */}
      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">Facturas ({facturas.length})</h2>
        {facturas.length === 0 ? (
          <p className="text-sm text-slate-500">Sin resultados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500 border-b">
                <tr>
                  <th className="py-2">Periodo</th>
                  <th>Comunidad</th>
                  <th>Pagador</th>
                  <th className="text-right">Importe</th>
                  <th>Vence</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {facturas.map((f) => {
                  const adminPagador = f.comunidad.admins[0]?.admin;
                  const presi = f.comunidad.miembros[0]?.usuario;
                  return (
                    <tr key={f.id} className="border-b last:border-b-0 align-top">
                      <td className="py-2 font-mono text-xs">{f.periodo}</td>
                      <td>
                        <div className="font-medium">{f.comunidad.nombre}</div>
                        <div className="text-xs text-slate-400">
                          {f.comunidad.ciudad} ({f.comunidad.provincia}) · {f.comunidad._count.viviendas} viv.
                        </div>
                      </td>
                      <td className="text-xs">
                        <span className={`inline-block px-1.5 py-0.5 rounded ${
                          f.pagadorTipo === 'ADMIN_FINCAS' ? 'bg-blue-100 text-blue-700' :
                          f.pagadorTipo === 'PRESIDENTE' ? 'bg-amber-100 text-amber-700' :
                          'bg-purple-100 text-purple-700'
                        }`}>{f.pagadorTipo}</span>
                        {f.pagadorTipo === 'ADMIN_FINCAS' && adminPagador && (
                          <div className="text-xs text-slate-500 mt-0.5">{adminPagador.nombre}</div>
                        )}
                        {f.pagadorTipo === 'PRESIDENTE' && presi && (
                          <div className="text-xs text-slate-500 mt-0.5">{presi.nombre}</div>
                        )}
                      </td>
                      <td className="text-right font-mono">{f.importe.toFixed(2)} €</td>
                      <td className="text-xs text-slate-500">
                        {new Date(f.fechaVencimiento).toLocaleDateString('es-ES')}
                      </td>
                      <td>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          f.estado === 'PAGADA' ? 'bg-emerald-100 text-emerald-700' :
                          f.estado === 'PENDIENTE' ? 'bg-amber-100 text-amber-700' :
                          f.estado === 'VENCIDA' ? 'bg-red-100 text-red-700' :
                          'bg-slate-200 text-slate-500'
                        }`}>{f.estado}</span>
                        {f.fechaPago && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Pagada {new Date(f.fechaPago).toLocaleDateString('es-ES')}
                          </div>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1 flex-wrap">
                          {(f.estado === 'PENDIENTE' || f.estado === 'VENCIDA') && (
                            <>
                              <form action={marcarFacturaPagadaAction}>
                                <input type="hidden" name="facturaId" value={f.id} />
                                <input type="hidden" name="metodo" value={f.pagadorTipo === 'ADMIN_FINCAS' ? 'CUENTA_COMUNIDAD' : 'TRANSFERENCIA'} />
                                <button type="submit" className="text-xs px-2 py-1 rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200">✅ Pagada</button>
                              </form>
                              <form action={anularFacturaAction}>
                                <input type="hidden" name="id" value={f.id} />
                                <button type="submit" className="text-xs px-2 py-1 rounded bg-slate-100 text-slate-600 hover:bg-slate-200">Anular</button>
                              </form>
                            </>
                          )}
                          <form action={eliminarFacturaAction}>
                            <input type="hidden" name="id" value={f.id} />
                            <button type="submit" className="text-xs px-2 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100">🗑️</button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
