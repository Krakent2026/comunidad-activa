import { requireUser, getActiveMembership, isPresidenteOTesorero } from '@/lib/permissions';
import { exportarMovimientosCSV } from '../actions-fase4';

export async function GET() {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isPresidenteOTesorero(m.rol)) {
    return new Response('No autorizado', { status: 403 });
  }
  const csv = await exportarMovimientosCSV(m.comunidadId);
  return new Response('\ufeff' + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="movimientos-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
