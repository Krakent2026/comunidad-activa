import { prisma } from '@/lib/prisma';
import Link from 'next/link';

/**
 * Tarjeta que muestra el estado de las facturas SaaS de la comunidad.
 * Visible para admin de fincas y para presidente/tesorero.
 */
export async function SuscripcionAppCard({ comunidadId }: { comunidadId: string }) {
  const facturas = await prisma.facturaApp.findMany({
    where: { comunidadId },
    orderBy: { periodo: 'desc' },
    take: 6,
  });

  const pendientes = facturas.filter((f) => f.estado === 'PENDIENTE' || f.estado === 'VENCIDA');
  const totalPend = pendientes.reduce((s, f) => s + f.importe, 0);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-slate-900">💳 Suscripción ComunidadActiva</h2>
        {pendientes.length > 0 && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
            {pendientes.length} factura(s) pendiente(s) — {totalPend.toFixed(2)} €
          </span>
        )}
      </div>

      {facturas.length === 0 ? (
        <p className="text-sm text-slate-500">Aún no se han emitido facturas para esta comunidad.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b">
            <tr>
              <th className="py-1">Periodo</th>
              <th>Estado</th>
              <th>Pagador</th>
              <th>Vence</th>
              <th className="text-right">Importe</th>
            </tr>
          </thead>
          <tbody>
            {facturas.map((f) => (
              <tr key={f.id} className="border-b last:border-b-0">
                <td className="py-1 font-mono text-xs">{f.periodo}</td>
                <td>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    f.estado === 'PAGADA' ? 'bg-emerald-100 text-emerald-700' :
                    f.estado === 'PENDIENTE' ? 'bg-amber-100 text-amber-700' :
                    f.estado === 'VENCIDA' ? 'bg-red-100 text-red-700' :
                    'bg-slate-200 text-slate-500'
                  }`}>{f.estado}</span>
                </td>
                <td className="text-xs text-slate-500">{f.pagadorTipo ?? '—'}</td>
                <td className="text-xs text-slate-500">{new Date(f.fechaVencimiento).toLocaleDateString('es-ES')}</td>
                <td className="text-right font-mono">{f.importe.toFixed(2)} €</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="text-xs text-slate-400 mt-3">
        ℹ️ La suscripción la abona el administrador de fincas con cargo a la cuenta de la comunidad.
        Si no hay administrador, lo asume el presidente. En última instancia se reparte entre propietarios.
      </p>
    </div>
  );
}
