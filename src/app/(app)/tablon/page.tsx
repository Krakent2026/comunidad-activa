import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { marcarLeidoAction, publicarAvisoAction } from './actions';

export default async function TablonPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const junta = isJunta(m.rol);

  const avisos = await prisma.tablonAviso.findMany({
    where: { comunidadId: m.comunidadId },
    orderBy: [{ importante: 'desc' }, { createdAt: 'desc' }],
    include: {
      autor: true,
      lecturas: { select: { usuarioId: true } },
      _count: { select: { lecturas: true } },
    },
    take: 50,
  });

  const totalMiembros = await prisma.miembroComunidad.count({
    where: { comunidadId: m.comunidadId, aprobado: true },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Tablón oficial</h1>

      {junta && (
        <details className="card">
          <summary className="cursor-pointer font-medium">+ Publicar nuevo aviso</summary>
          <form action={publicarAvisoAction} className="space-y-3 mt-4">
            <div><label className="label">Título</label><input className="input" name="titulo" required /></div>
            <div><label className="label">Contenido</label><textarea className="input min-h-24" name="contenido" required /></div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="importante" />
              Marcar como importante
            </label>
            <button className="btn-primary">Publicar</button>
          </form>
        </details>
      )}

      {avisos.length === 0 ? (
        <p className="text-slate-500 text-sm">No hay avisos publicados.</p>
      ) : (
        <ul className="space-y-2">
          {avisos.map((a) => {
            const yoLei = a.lecturas.some((l) => l.usuarioId === u.id);
            return (
              <li key={a.id} className={`card ${a.importante ? 'border-amber-300 bg-amber-50/40' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {a.importante && '🚨 '}{a.titulo}
                    </p>
                    <p className="text-xs text-slate-500 mb-2">
                      {a.autor.nombre} · {new Date(a.createdAt).toLocaleString('es-ES')}
                    </p>
                    <p className="text-sm whitespace-pre-wrap">{a.contenido}</p>
                  </div>
                  <span className="text-xs text-slate-500 shrink-0">
                    👁️ {a._count.lecturas}/{totalMiembros}
                  </span>
                </div>
                {!yoLei && (
                  <form action={marcarLeidoAction} className="mt-3">
                    <input type="hidden" name="avisoId" value={a.id} />
                    <button className="btn-secondary text-xs">Acuse de recibo</button>
                  </form>
                )}
                {yoLei && <p className="text-xs text-emerald-700 mt-2">✓ Has marcado este aviso como leído</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
