import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export default async function ReunionDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const r = await prisma.reunion.findUnique({ where: { id } });
  if (!r || r.comunidadId !== m.comunidadId) notFound();

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">{r.titulo}</h1>
      <div className="card space-y-2">
        <p className="text-sm">
          <b>Tipo:</b> {r.tipo} ·{' '}
          <b>Inicio:</b> {new Date(r.fechaInicio).toLocaleString('es-ES')} ·{' '}
          <b>Fin:</b> {new Date(r.fechaFin).toLocaleString('es-ES')}
        </p>
        <p className="text-sm"><b>Lugar:</b> {r.lugar}</p>
        <div>
          <p className="font-medium mt-3 mb-1 text-sm">Orden del día</p>
          <pre className="text-sm whitespace-pre-wrap font-sans">{r.ordenDelDia}</pre>
        </div>
        <Link href={`/calendario/${r.id}/ics`} className="btn-secondary mt-3">
          📅 Descargar .ics (Google / Apple / Outlook)
        </Link>
      </div>
    </div>
  );
}
