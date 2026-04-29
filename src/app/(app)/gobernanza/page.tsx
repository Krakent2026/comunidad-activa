import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isPresidente } from '@/lib/permissions';
import { rotarPresidenciaAction, calcularSugerenciaRotacion } from './actions';

export default async function GobernanzaPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const presi = isPresidente(m.rol);

  const [historico, sugerencia] = await Promise.all([
    prisma.rotacionPresidencia.findMany({
      where: { comunidadId: m.comunidadId },
      include: { usuario: true },
      orderBy: { desde: 'desc' },
    }),
    calcularSugerenciaRotacion(m.comunidadId),
  ]);

  const actualPresi = sugerencia.find((s) => s.rol === 'PRESIDENTE');
  const candidatos = sugerencia.filter((s) => s.rol !== 'PRESIDENTE');

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">👑 Gobernanza y rotación</h1>
      <p className="text-sm text-slate-600">
        La rotación equitativa permite que la responsabilidad de presidir se reparta entre todos los propietarios. El algoritmo prioriza a quienes aún no han ejercido.
      </p>

      <section className="card">
        <h2 className="font-semibold mb-2">Presidente actual</h2>
        {actualPresi ? (
          <p className="text-sm">
            <b>{actualPresi.usuario.nombre}</b> · desde{' '}
            {historico.find((h) => h.usuarioId === actualPresi.usuarioId && !h.hasta)?.desde
              ? new Date(historico.find((h) => h.usuarioId === actualPresi.usuarioId && !h.hasta)!.desde).toLocaleDateString('es-ES')
              : '—'}
          </p>
        ) : (
          <p className="text-sm text-slate-500">No hay presidente asignado.</p>
        )}
      </section>

      {presi && (
        <section className="card">
          <h2 className="font-semibold mb-2">Iniciar rotación</h2>
          <p className="text-xs text-slate-500 mb-3">
            Selecciona el siguiente propietario. Los priorizados llevan menos veces el cargo.
          </p>
          <form action={rotarPresidenciaAction} className="space-y-2">
            <select className="input" name="nuevoPresidenteId" required>
              <option value="">— elige —</option>
              {candidatos.map((c) => (
                <option key={c.usuarioId} value={c.usuarioId}>
                  {c.usuario.nombre} (ha sido presidente {c.vecesPresidente} veces)
                </option>
              ))}
            </select>
            <select className="input" name="motivoFin" defaultValue="FIN_PERIODO">
              <option value="FIN_PERIODO">Fin de periodo (rotación normal)</option>
              <option value="DIMISION">Dimisión voluntaria</option>
              <option value="REVOCACION">Revocación por acuerdo</option>
            </select>
            <button className="btn-primary">Confirmar rotación</button>
          </form>
        </section>
      )}

      <section className="card">
        <h2 className="font-semibold mb-2">📜 Historial de presidentes</h2>
        {historico.length === 0 ? (
          <p className="text-sm text-slate-500">Sin registros aún.</p>
        ) : (
          <ul className="text-sm divide-y">
            {historico.map((h) => (
              <li key={h.id} className="py-2 flex justify-between">
                <span><b>{h.usuario.nombre}</b></span>
                <span className="text-xs text-slate-500">
                  {new Date(h.desde).toLocaleDateString('es-ES')} → {h.hasta ? new Date(h.hasta).toLocaleDateString('es-ES') : 'actual'}
                  {h.motivoFin && ` · ${h.motivoFin}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="font-semibold mb-2">🎯 Próximos en la cola sugerida</h2>
        <ol className="text-sm list-decimal list-inside space-y-1">
          {candidatos.slice(0, 5).map((c) => (
            <li key={c.usuarioId}>
              {c.usuario.nombre}{' '}
              <span className="text-xs text-slate-500">({c.vecesPresidente} mandatos previos)</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
