import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { notFound } from 'next/navigation';
import { votarAction, cerrarVotacionAction } from '../actions';

export default async function VotacionDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const junta = isJunta(m.rol);

  const v = await prisma.votacion.findUnique({
    where: { id },
    include: {
      votos: { include: { usuario: true } },
      reunion: true,
    },
  });
  if (!v || v.comunidadId !== m.comunidadId) notFound();

  const miVoto = v.votos.find((x) => x.usuarioId === u.id);
  const aFavor = v.votos.filter((x) => x.opcion === 'A_FAVOR').reduce((s, x) => s + x.pesoCoef, 0);
  const enContra = v.votos.filter((x) => x.opcion === 'EN_CONTRA').reduce((s, x) => s + x.pesoCoef, 0);
  const abst = v.votos.filter((x) => x.opcion === 'ABSTENCION').reduce((s, x) => s + x.pesoCoef, 0);
  const total = aFavor + enContra + abst;
  const cierra = new Date(v.cierraAt);
  const abierta = !v.cerrada && cierra > new Date();

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">🗳️ {v.titulo}</h1>
      <p className="text-sm text-slate-600">
        Mayoría requerida: <b>{v.mayoria}</b> · {abierta ? `Cierra ${cierra.toLocaleString('es-ES')}` : `Cerrada — ${v.resultado ?? 'sin resultado'}`}
      </p>
      {v.descripcion && <article className="card whitespace-pre-wrap text-sm">{v.descripcion}</article>}
      {v.reunion && <p className="text-xs text-slate-500">Vinculada a junta: {v.reunion.titulo}</p>}

      <section className="card">
        <h2 className="font-semibold mb-2">Resultado parcial (por coeficiente)</h2>
        <div className="space-y-2 text-sm">
          <Bar label="A favor" pct={aFavor} color="bg-emerald-500" />
          <Bar label="En contra" pct={enContra} color="bg-red-500" />
          <Bar label="Abstención" pct={abst} color="bg-slate-400" />
          <p className="text-xs text-slate-500">Participación: {total.toFixed(1)}% · Votos: {v.votos.length}</p>
        </div>
      </section>

      {abierta && (
        <section className="card">
          <h2 className="font-semibold mb-2">{miVoto ? 'Modifica tu voto' : 'Emite tu voto'}</h2>
          <p className="text-xs text-slate-500 mb-3">Tu voto se firma con SHA-256. Puedes cambiarlo hasta el cierre.</p>
          <form action={votarAction} className="flex gap-2 flex-wrap">
            <input type="hidden" name="votacionId" value={v.id} />
            <button name="opcion" value="A_FAVOR" className={`btn ${miVoto?.opcion === 'A_FAVOR' ? 'bg-emerald-600 text-white' : 'btn-secondary'}`}>✅ A favor</button>
            <button name="opcion" value="EN_CONTRA" className={`btn ${miVoto?.opcion === 'EN_CONTRA' ? 'bg-red-600 text-white' : 'btn-secondary'}`}>❌ En contra</button>
            <button name="opcion" value="ABSTENCION" className={`btn ${miVoto?.opcion === 'ABSTENCION' ? 'bg-slate-600 text-white' : 'btn-secondary'}`}>➖ Abstención</button>
          </form>
          {miVoto && <p className="text-xs text-emerald-700 mt-2">✓ Voto registrado. Hash: {miVoto.hashFirma.slice(0, 16)}…</p>}
        </section>
      )}

      {junta && !v.cerrada && (
        <form action={cerrarVotacionAction}>
          <input type="hidden" name="votacionId" value={v.id} />
          <button className="btn-secondary text-sm">Cerrar votación ahora</button>
        </form>
      )}

      {junta && (
        <details className="card">
          <summary className="cursor-pointer text-sm font-semibold">Ver votos individuales (junta)</summary>
          <ul className="mt-3 space-y-1 text-xs">
            {v.votos.map((x) => (
              <li key={x.id} className="flex justify-between border-b py-1">
                <span>{x.usuario.nombre}</span>
                <span>{x.opcion} ({x.pesoCoef.toFixed(2)}%)</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Bar({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1"><span>{label}</span><span>{pct.toFixed(1)}%</span></div>
      <div className="h-2 bg-slate-100 rounded overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}
