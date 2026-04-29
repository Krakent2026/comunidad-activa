'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { notify, notifyJunta } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const NuevaSchema = z.object({
  titulo: z.string().min(3),
  descripcion: z.string().min(5),
  categoria: z.enum([
    'FONTANERIA','ELECTRICIDAD','ASCENSOR','LIMPIEZA','JARDINERIA','RUIDOS','SEGURIDAD','OTROS',
  ]),
  ubicacion: z.string().optional(),
});

export async function crearIncidenciaAction(formData: FormData) {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad activa');
  const data = NuevaSchema.parse(Object.fromEntries(formData));
  const inc = await prisma.incidencia.create({
    data: { ...data, comunidadId: m.comunidadId, creadorId: u.id },
  });
  await notifyJunta(m.comunidadId, 'Nueva incidencia',
    `${u.name ?? u.email}: ${data.titulo}`, `/incidencias/${inc.id}`);
  redirect(`/incidencias/${inc.id}`);
}

const TransicionSchema = z.object({
  id: z.string(),
  estado: z.enum(['APROBADA','RECHAZADA','EN_CURSO','RESUELTA','CERRADA']),
  motivo: z.string().optional(),
});

export async function cambiarEstadoAction(formData: FormData) {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta puede cambiar el estado');
  const { id, estado, motivo } = TransicionSchema.parse(Object.fromEntries(formData));
  const inc = await prisma.incidencia.findUnique({ where: { id } });
  if (!inc || inc.comunidadId !== m.comunidadId) throw new Error('No encontrada');

  await prisma.incidencia.update({
    where: { id },
    data: { estado, motivoRechazo: estado === 'RECHAZADA' ? (motivo ?? null) : null },
  });
  await notify(inc.creadorId,
    `Incidencia: ${estado.toLowerCase()}`,
    `Tu incidencia "${inc.titulo}" ahora está ${estado}`,
    `/incidencias/${inc.id}`);
  revalidatePath(`/incidencias/${id}`);
  revalidatePath('/incidencias');
}
