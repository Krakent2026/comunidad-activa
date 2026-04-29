import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { buildICS } from '@/lib/ics';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) return new Response('Forbidden', { status: 403 });
  const r = await prisma.reunion.findUnique({ where: { id } });
  if (!r || r.comunidadId !== m.comunidadId) return new Response('Not found', { status: 404 });
  const ics = buildICS({
    uid: r.id,
    title: `Junta ${r.tipo}: ${r.titulo}`,
    description: `Orden del día:\n${r.ordenDelDia}`,
    location: r.lugar,
    start: r.fechaInicio,
    end: r.fechaFin,
  });
  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="reunion-${r.id}.ics"`,
    },
  });
}
