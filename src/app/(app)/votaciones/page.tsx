import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { crearVotacionAction } from './actions';

export default async function VotacionesPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const junta = isJunta(m.rol);

  const votaciones = await prisma.votacion.findMany({
    where: { comunidadId: m.comunidadId },
    include: { votos: true },
    orderBy: [{ cerrada: 'asc' }, { cierraAt: 'desc' }],
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🗳️ Votaciones telemáticas</h1>
      <p className="text-sm text-slate-600">
        El voto se firma electrónicamente con timestamp y hash SHA-256. Los pesos se aplican según el coeficiente de cada vivienda.
      </p>

      {junta && (
        <details className="card">
          <summary className="cursor-pointer font-semibold">+ Crear nueva votación</summary>
          <form action={crearVotacionAction} className="mt-4 space-y-3">
            <div><label className="label">Título</label><input className="input" name="titulo" required /></div>
            <div><label className="label">Descripción / acuerdo</label><textarea className="input min-h-24" name="descripcion" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Mayoría requerida</label>
                <select className="input" name="mayoria" required defaultValue="SIMPLE">
                  <option value="SIMPLE">Simple (más a favor que en contra)</option>
                  <option value="TRES_QUINTOS">3/5 (60% coef.) — servicios comunes</option>
                  <option value="UNANIMIDAD">Unanimidad — afecta título</option>
                  <option value="DOBLE_MAYORIA">Doble mayoría (propietarios + coef.)</option>
                </select>
              </div>
              <div>
                <label className="label">Cierra el</label>
                <input className="input" name="cierraAt" type="datetime-local" required />
              </div>
            </div>
            <button className="btn-primary">Convocar votación</button>
          </form>
        </details>
      )}

      <ul className="space-y-2">
        {votaciones.length === 0 && <p className="text-slate-500 text-sm">Aún no hay votaciones.</p>}
        {votaciones.map((v) => {
          const aFavor = v.votos.filter((x) => x.opcion === 'A_FAVOR').reduce((s, x) => s + x.pesoCoef, 0);
          const enContra = v.votos.filter((x) => x.opcion === 'EN_CONTRA').reduce((s, x) => s + x.pesoCoef, 0);
          const cierra = new Date(v.cierraAt);
          const abierta = !v.cerrada && cierra > new Date();
          return (
            <li key={v.id}>
              <Link href={`/votaciones/${v.id}`} className="card block hover:bg-slate-50">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-semibold">{v.titulo}</p>
                    <p className="text-xs text-slate-500">
                      Mayoría {v.mayoria} · {abierta ? `cierra ${cierra.toLocaleString('es-ES')}` : v.resultado ?? 'cerrada'}
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <span className="badge bg-emerald-100 text-emerald-800">A favor {aFavor.toFixed(0)}%</span>{' '}
                    <span className="badge bg-red-100 text-red-800">En contra {enContra.toFixed(0)}%</span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
