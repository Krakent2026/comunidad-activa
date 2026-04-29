'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const HiloSchema = z.object({
  titulo: z.string().min(3).max(140),
  categoria: z.enum(['ANUNCIO', 'MERCADILLO', 'PERDIDOS', 'SUGERENCIA', 'GENERAL']),
  contenido: z.string().min(3),
});

export async function crearHiloAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = HiloSchema.parse(Object.fromEntries(formData));
  // Solo la junta puede crear ANUNCIO
  if (d.categoria === 'ANUNCIO' && !isJunta(m.rol)) {
    redirect('/foro?error=' + encodeURIComponent('Solo la junta puede crear anuncios'));
  }
  const h = await prisma.foroHilo.create({
    data: { ...d, comunidadId: m.comunidadId, autorId: u.id },
  });
  redirect(`/foro/${h.id}`);
}

const RespSchema = z.object({
  hiloId: z.string(),
  contenido: z.string().min(1),
});

export async function responderAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = RespSchema.parse(Object.fromEntries(formData));
  const h = await prisma.foroHilo.findUnique({ where: { id: d.hiloId } });
  if (!h || h.comunidadId !== m.comunidadId) throw new Error('Hilo no encontrado');
  if (h.cerrado) throw new Error('Hilo cerrado');
  await prisma.foroRespuesta.create({
    data: { hiloId: d.hiloId, autorId: u.id, contenido: d.contenido },
  });
  revalidatePath(`/foro/${d.hiloId}`);
}

export async function toggleFijadoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta');
  const id = String(formData.get('id'));
  const h = await prisma.foroHilo.findUnique({ where: { id } });
  if (!h || h.comunidadId !== m.comunidadId) throw new Error('No encontrado');
  await prisma.foroHilo.update({ where: { id }, data: { fijado: !h.fijado } });
  revalidatePath('/foro');
}

export async function toggleCerradoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta');
  const id = String(formData.get('id'));
  const h = await prisma.foroHilo.findUnique({ where: { id } });
  if (!h || h.comunidadId !== m.comunidadId) throw new Error('No encontrado');
  await prisma.foroHilo.update({ where: { id }, data: { cerrado: !h.cerrado } });
  revalidatePath(`/foro/${id}`);
}
