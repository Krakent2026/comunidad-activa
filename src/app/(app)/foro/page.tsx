import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { crearHiloAction } from './actions';

const CATS: Array<[string, string, string]> = [
  ['ANUNCIO', 'Anuncio', 'bg-amber-100 text-amber-800'],
  ['MERCADILLO', 'Mercadillo', 'bg-emerald-100 text-emerald-800'],
  ['PERDIDOS', 'Perdidos', 'bg-pink-100 text-pink-800'],
  ['SUGERENCIA', 'Sugerencia', 'bg-blue-100 text-blue-800'],
  ['GENERAL', 'General', 'bg-slate-100 text-slate-700'],
];

export default async function ForoPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const junta = isJunta(m.rol);
  const hilos = await prisma.foroHilo.findMany({
    where: { comunidadId: m.comunidadId },
    orderBy: [{ fijado: 'desc' }, { createdAt: 'desc' }],
    include: { autor: true, _count: { select: { respuestas: true } } },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Foro de la comunidad</h1>

      <details className="card">
        <summary className="cursor-pointer font-medium">+ Nuevo hilo</summary>
        <form action={crearHiloAction} className="space-y-3 mt-4">
          <div>
            <label className="label">Título</label>
            <input className="input" name="titulo" required />
          </div>
          <div>
            <label className="label">Categoría</label>
            <select className="input" name="categoria" required defaultValue="GENERAL">
              {CATS.map(([v, l]) => (
                <option key={v} value={v} disabled={v === 'ANUNCIO' && !junta}>
                  {l}{v === 'ANUNCIO' && !junta ? ' (solo junta)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Contenido</label>
            <textarea className="input min-h-32" name="contenido" required />
          </div>
          <button className="btn-primary">Publicar</button>
        </form>
      </details>

      {hilos.length === 0 ? (
        <p className="text-slate-500 text-sm">Aún no hay hilos. ¡Sé el primero en publicar!</p>
      ) : (
        <ul className="space-y-2">
          {hilos.map((h) => {
            const cat = CATS.find((c) => c[0] === h.categoria);
            return (
              <li key={h.id}>
                <Link href={`/foro/${h.id}`} className="card block hover:bg-slate-50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {h.fijado && <span title="Fijado" className="mr-1">📌</span>}
                        {h.cerrado && <span title="Cerrado" className="mr-1">🔒</span>}
                        {h.titulo}
                      </p>
                      <p className="text-xs text-slate-500">
                        {h.autor.nombre} · {new Date(h.createdAt).toLocaleString('es-ES')} · {h._count.respuestas} respuestas
                      </p>
                    </div>
                    <span className={`badge ${cat?.[2] ?? 'bg-slate-100'}`}>{cat?.[1] ?? h.categoria}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
