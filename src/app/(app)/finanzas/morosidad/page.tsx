import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isPresidenteOTesorero } from '@/lib/permissions';
import { recordarMorososAction, condonarCuotaAction } from '../actions-fase4';

export default async function MorosidadPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  if (!isPresidenteOTesorero(m.rol)) {
    return <p className="card text-sm">Esta sección está reservada al presidente y al tesorero.</p>;
  }

  const vencidas = await prisma.cuota.findMany({
    where: {
      comunidadId: m.comunidadId,
      estado: { in: ['PENDIENTE', 'VENCIDA'] },
      fechaVencimiento: { lt: new Date() },
    },
    include: { vivienda: true },
    orderBy: { fechaVencimiento: 'asc' },
  });

  const porVivienda = new Map<string, { vivienda: typeof vencidas[number]['vivienda']; cuotas: typeof vencidas; total: number; diasMax: number }>();
  for (const c of vencidas) {
    const k = c.viviendaId;
    if (!porVivienda.has(k)) porVivienda.set(k, { vivienda: c.vivienda, cuotas: [], total: 0, diasMax: 0 });
    const e = porVivienda.get(k)!;
    e.cuotas.push(c);
    e.total += c.importe;
    const dias = Math.floor((Date.now() - c.fechaVencimiento.getTime()) / (1000 * 60 * 60 * 24));
    if (dias > e.diasMax) e.diasMax = dias;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">⚠️ Control de morosidad</h1>

      <div className="card flex items-center justify-between">
        <p className="text-sm">{vencidas.length} cuota(s) vencida(s) en {porVivienda.size} vivienda(s)</p>
        <form action={recordarMorososAction}>
          <button className="btn-primary text-sm">📨 Enviar recordatorio masivo</button>
        </form>
      </div>

      <table className="w-full card text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-500">
            <th className="pb-2">Vivienda</th>
            <th className="pb-2">Nº cuotas</th>
            <th className="pb-2">Importe total</th>
            <th className="pb-2">Días retraso</th>
            <th className="pb-2"></th>
          </tr>
        </thead>
        <tbody>
          {[...porVivienda.values()].map((e) => (
            <tr key={e.vivienda.id} className="border-t">
              <td className="py-2"><b>{e.vivienda.identificador}</b></td>
              <td>{e.cuotas.length}</td>
              <td className="text-red-700">{e.total.toFixed(2)} €</td>
              <td>
                <span className={`badge ${e.diasMax > 90 ? 'bg-red-100 text-red-800' : e.diasMax > 30 ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-800'}`}>
                  {e.diasMax} días
                </span>
              </td>
              <td>
                <details>
                  <summary className="cursor-pointer text-xs text-brand-700">Detalle</summary>
                  <ul className="mt-1 text-xs space-y-1">
                    {e.cuotas.map((c) => (
                      <li key={c.id} className="flex justify-between gap-2">
                        <span>{c.concepto} ({new Date(c.fechaVencimiento).toLocaleDateString('es-ES')})</span>
                        <form action={condonarCuotaAction}>
                          <input type="hidden" name="cuotaId" value={c.id} />
                          <button className="text-xs text-slate-500 underline" title="Solo presidente">condonar</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </details>
              </td>
            </tr>
          ))}
          {porVivienda.size === 0 && (
            <tr><td colSpan={5} className="py-4 text-center text-emerald-700">✅ Sin morosidad</td></tr>
          )}
        </tbody>
      </table>

      <Link href="/finanzas" className="text-sm text-brand-700 underline">← Volver a finanzas</Link>
    </div>
  );
}
