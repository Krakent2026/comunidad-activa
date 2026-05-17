import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function MensajesComunidadPage({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const miembros = await prisma.miembroComunidad.findMany({
    where: { comunidadId, aprobado: true },
    include: {
      usuario: { select: { id: true, nombre: true, email: true } },
      vivienda: { select: { identificador: true } },
    },
    orderBy: { rol: 'asc' },
  });

  const presidentes = miembros.filter((m) => m.rol === 'PRESIDENTE');
  const otros = miembros.filter((m) => m.rol !== 'PRESIDENTE');

  const renderItem = (m: typeof miembros[number]) => (
    <Link
      key={m.id}
      href={`/admin/mensajes/${comunidadId}/${m.usuario.id}`}
      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 hover:bg-emerald-50 border"
    >
      <div>
        <div className="flex items-center gap-2">
          <span className="font-medium">{m.usuario.nombre}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded ${m.rol === 'PRESIDENTE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{m.rol}</span>
        </div>
        <p className="text-xs text-slate-500">{m.usuario.email} {m.vivienda?.identificador && `· 🏠 ${m.vivienda.identificador}`}</p>
      </div>
      <span className="text-xs text-emerald-600">Escribir →</span>
    </Link>
  );

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Link href="/admin/mensajes" className="text-sm text-emerald-600 hover:underline">← Mensajes</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">✉️ {comunidad.nombre}</h1>
        <p className="text-sm text-slate-500">Selecciona destinatario</p>
      </div>

      {presidentes.length > 0 && (
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">Presidente / Junta</h2>
          <div className="space-y-2">{presidentes.map(renderItem)}</div>
        </div>
      )}

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Vecinos ({otros.length})</h2>
        {otros.length === 0 ? (
          <p className="text-sm text-slate-500">No hay vecinos aprobados.</p>
        ) : (
          <div className="space-y-2">{otros.map(renderItem)}</div>
        )}
      </div>
    </div>
  );
}
