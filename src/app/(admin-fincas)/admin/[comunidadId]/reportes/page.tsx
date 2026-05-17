import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function AdminReportes({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const [totalViviendas, totalMiembros] = await Promise.all([
    prisma.vivienda.count({ where: { comunidadId } }),
    prisma.miembroComunidad.count({ where: { comunidadId, aprobado: true } }),
  ]);

  const cuenta = await prisma.cuentaComunidad.findUnique({ where: { comunidadId } });
  let saldo = cuenta?.saldoInicial ?? 0;
  let totalIngresos = 0;
  let totalGastos = 0;

  if (cuenta) {
    const movs = await prisma.movimiento.findMany({ where: { cuentaId: cuenta.id } });
    for (const m of movs) {
      if (m.tipo === 'INGRESO') { totalIngresos += m.importe; saldo += m.importe; }
      else { totalGastos += m.importe; saldo -= m.importe; }
    }
  }

  const cuotasStats = await prisma.cuota.groupBy({
    by: ['estado'],
    where: { comunidadId },
    _count: true,
    _sum: { importe: true },
  });

  const incidenciasStats = await prisma.incidencia.groupBy({
    by: ['estado'],
    where: { comunidadId },
    _count: true,
  });

  const incidenciasCat = await prisma.incidencia.groupBy({
    by: ['categoria'],
    where: { comunidadId },
    _count: true,
  });

  const totalCuotas = cuotasStats.reduce((s, c) => s + c._count, 0);
  const cobradas = cuotasStats.find((c) => c.estado === 'PAGADA');
  const vencidas = cuotasStats.find((c) => c.estado === 'VENCIDA');
  const pendientes = cuotasStats.find((c) => c.estado === 'PENDIENTE');
  const porcentajeCobro = totalCuotas > 0 ? ((cobradas?._count ?? 0) / totalCuotas * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">📈 Reportes</h1>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">💰 Informe Económico</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-3 rounded-lg bg-emerald-50 text-center">
            <p className="text-xl font-bold text-emerald-600">{saldo.toFixed(2)} €</p>
            <p className="text-xs text-slate-500">Saldo</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 text-center">
            <p className="text-xl font-bold text-blue-600">{totalIngresos.toFixed(2)} €</p>
            <p className="text-xs text-slate-500">Ingresos</p>
          </div>
          <div className="p-3 rounded-lg bg-red-50 text-center">
            <p className="text-xl font-bold text-red-600">{totalGastos.toFixed(2)} €</p>
            <p className="text-xs text-slate-500">Gastos</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 text-center">
            <p className="text-xl font-bold text-slate-700">{(totalIngresos - totalGastos).toFixed(2)} €</p>
            <p className="text-xs text-slate-500">Resultado</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">⚠️ Informe de Morosidad</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Total cuotas</span>
              <span className="font-semibold">{totalCuotas}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-emerald-600">✅ Cobradas</span>
              <span className="font-semibold">{cobradas?._count ?? 0} ({(cobradas?._sum.importe ?? 0).toFixed(2)} €)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-amber-600">⏳ Pendientes</span>
              <span className="font-semibold">{pendientes?._count ?? 0} ({(pendientes?._sum.importe ?? 0).toFixed(2)} €)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-red-600">🔴 Vencidas</span>
              <span className="font-semibold">{vencidas?._count ?? 0} ({(vencidas?._sum.importe ?? 0).toFixed(2)} €)</span>
            </div>
            <div className="pt-3 border-t">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Porcentaje cobro</span>
                <span className="text-lg font-bold text-emerald-600">{porcentajeCobro}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${porcentajeCobro}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">🔧 Informe de Incidencias</h2>
          <div className="space-y-3">
            <p className="text-sm text-slate-500 mb-2">Por estado:</p>
            {incidenciasStats.length === 0 ? <p className="text-sm text-slate-400">Sin incidencias</p> : incidenciasStats.map((e) => (
              <div key={e.estado} className="flex items-center justify-between text-sm">
                <span>{e.estado}</span>
                <span className="font-semibold">{e._count}</span>
              </div>
            ))}

            {incidenciasCat.length > 0 && (
              <>
                <p className="text-sm text-slate-500 mt-4 mb-2">Por categoría:</p>
                {incidenciasCat.map((c) => (
                  <div key={c.categoria} className="flex items-center justify-between text-sm">
                    <span>{c.categoria}</span>
                    <span className="font-semibold">{c._count}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">📋 Resumen para Junta</h2>
        <div className="text-sm text-slate-700 space-y-1">
          <p><strong>Comunidad:</strong> {comunidad.nombre} ({comunidad.cif ?? 'Sin CIF'})</p>
          <p><strong>Dirección:</strong> {comunidad.direccion}, {comunidad.ciudad} {comunidad.cp}</p>
          <p><strong>Viviendas:</strong> {totalViviendas} | <strong>Vecinos:</strong> {totalMiembros}</p>
          <p><strong>Saldo actual:</strong> {saldo.toFixed(2)} €</p>
          <p><strong>Morosidad:</strong> {vencidas?._count ?? 0} cuotas vencidas por {(vencidas?._sum.importe ?? 0).toFixed(2)} €</p>
          <p><strong>Incidencias abiertas:</strong> {incidenciasStats.filter((e) => ['PENDIENTE', 'APROBADA', 'EN_CURSO'].includes(e.estado)).reduce((s, e) => s + e._count, 0)}</p>
        </div>
      </div>
    </div>
  );
}
