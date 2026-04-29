'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { notifyComunidad } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const Schema = z.object({
  titulo: z.string().min(3),
  contenido: z.string().min(3),
  importante: z.preprocess((v) => v === 'on' || v === 'true' || v === true, z.boolean()).default(false),
});

export async function publicarAvisoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta');
  const d = Schema.parse(Object.fromEntries(formData));
  const aviso = await prisma.tablonAviso.create({
    data: { ...d, comunidadId: m.comunidadId, autorId: u.id },
  });
  await notifyComunidad(m.comunidadId,
    (d.importante ? '🚨 ' : '📢 ') + 'Tablón: ' + d.titulo,
    d.contenido.slice(0, 140),
    `/tablon`);
  revalidatePath('/tablon');
}

export async function marcarLeidoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const avisoId = String(formData.get('avisoId'));
  const aviso = await prisma.tablonAviso.findUnique({ where: { id: avisoId } });
  if (!aviso || aviso.comunidadId !== m.comunidadId) throw new Error('No encontrado');
  await prisma.tablonLectura.upsert({
    where: { avisoId_usuarioId: { avisoId, usuarioId: u.id } },
    update: {},
    create: { avisoId, usuarioId: u.id },
  });
  revalidatePath('/tablon');
}
