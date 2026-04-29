'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { notifyComunidad } from '@/lib/notify';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const ReunionSchema = z.object({
  titulo: z.string().min(3),
  tipo: z.enum(['ORDINARIA', 'EXTRAORDINARIA']).default('ORDINARIA'),
  fechaInicio: z.string().min(1),
  fechaFin: z.string().min(1),
  lugar: z.string().min(1),
  ordenDelDia: z.string().min(1),
});

export async function crearReunionAction(formData: FormData) {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta puede convocar reuniones');
  const d = ReunionSchema.parse(Object.fromEntries(formData));
  const r = await prisma.reunion.create({
    data: {
      comunidadId: m.comunidadId,
      titulo: d.titulo,
      tipo: d.tipo,
      fechaInicio: new Date(d.fechaInicio),
      fechaFin: new Date(d.fechaFin),
      lugar: d.lugar,
      ordenDelDia: d.ordenDelDia,
    },
  });
  await notifyComunidad(m.comunidadId, '📅 Nueva reunión convocada',
    `${d.titulo} — ${new Date(d.fechaInicio).toLocaleString('es-ES')}`,
    `/calendario/${r.id}`);
  redirect(`/calendario/${r.id}`);
}
