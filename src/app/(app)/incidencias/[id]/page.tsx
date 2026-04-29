import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { cambiarEstadoAction } from '../actions';
import { notFound } from 'next/navigation';

const SIGUIENTES: Record<string, string[]> = {
  PENDIENTE: ['APROBADA', 'RECHAZADA'],
  APROBADA: ['EN_CURSO', 'CERRADA'],
  EN_CURSO: ['RESUELTA', 'CERRADA'],
  RESUELTA: ['CERRADA'],
  RECHAZADA: [],
  CERRADA: [],
};

export default async function IncidenciaDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const inc = await prisma.incidencia.findUnique({
    where: { id },
    include: { creador: true },
  });
  if (!inc || inc.comunidadId !== m.comunidadId) notFound();

  const puedeAccionar = isJunta(m.rol);
  const acciones = SIGUIENTES[inc.estado] ?? [];

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">{inc.titulo}</h1>
      <div className="card space-y-2">
        <p className="text-sm text-slate-600">
          <b>Categoría:</b> {inc.categoria} · <b>Estado:</b> {inc.estado}
        </p>
        {inc.ubicacion && <p className="text-sm"><b>Ubicación:</b> {inc.ubicacion}</p>}
        <p className="text-sm whitespace-pre-wrap">{inc.descripcion}</p>
        <p className="text-xs text-slate-500 mt-2">
          Creada por {inc.creador.nombre} · {new Date(inc.createdAt).toLocaleString('es-ES')}
        </p>
        {inc.motivoRechazo && (
          <p className="text-sm text-red-700"><b>Motivo de rechazo:</b> {inc.motivoRechazo}</p>
        )}
      </div>

      {puedeAccionar && acciones.length > 0 && (
        <div className="card">
          <h2 className="font-semibold mb-3">Acciones de junta</h2>
          <div className="flex flex-wrap gap-3">
            {acciones.map((estado) => (
              <form key={estado} action={cambiarEstadoAction} className="flex items-center gap-2">
                <input type="hidden" name="id" value={inc.id} />
                <input type="hidden" name="estado" value={estado} />
                {estado === 'RECHAZADA' && (
                  <input className="input text-xs py-1" name="motivo" placeholder="Motivo" required />
                )}
                <button className={estado === 'RECHAZADA' ? 'btn-danger text-xs' : 'btn-primary text-xs'}>
                  {estado}
                </button>
              </form>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
