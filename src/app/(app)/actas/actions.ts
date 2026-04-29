'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta, isPresidente } from '@/lib/permissions';
import { notifyComunidad } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import crypto from 'crypto';

/** Crea o actualiza el acta vinculada a una reunión */
const ActaSchema = z.object({
  reunionId: z.string().min(1),
  contenido: z.string().min(10),
});

export async function guardarActaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Sin permisos');
  const d = ActaSchema.parse(Object.fromEntries(formData));
  const r = await prisma.reunion.findUnique({ where: { id: d.reunionId } });
  if (!r || r.comunidadId !== m.comunidadId) throw new Error('Reunión no encontrada');

  // Genera resumen IA simulado: extrae las primeras 3 líneas significativas
  const lineas = d.contenido.split('\n').filter((l) => l.trim().length > 20).slice(0, 3);
  const resumenIA = '🤖 Resumen automático:\n• ' + lineas.join('\n• ');

  await prisma.acta.upsert({
    where: { reunionId: d.reunionId },
    update: { contenido: d.contenido, resumenIA },
    create: {
      comunidadId: m.comunidadId,
      reunionId: d.reunionId,
      contenido: d.contenido,
      resumenIA,
    },
  });
  revalidatePath(`/calendario/${d.reunionId}`);
}

const FirmarSchema = z.object({
  actaId: z.string().min(1),
  rolFirma: z.enum(['PRESIDENTE', 'SECRETARIO', 'VOCAL']),
});

export async function firmarActaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Sin permisos');
  const d = FirmarSchema.parse(Object.fromEntries(formData));
  const acta = await prisma.acta.findUnique({ where: { id: d.actaId } });
  if (!acta || acta.comunidadId !== m.comunidadId) throw new Error('Acta no encontrada');

  const hashFirma = crypto
    .createHash('sha256')
    .update(`${u.id}:${d.actaId}:${d.rolFirma}:${Date.now()}`)
    .digest('hex');

  await prisma.firmaActa.upsert({
    where: { actaId_usuarioId: { actaId: d.actaId, usuarioId: u.id } },
    update: { rolFirma: d.rolFirma, hashFirma },
    create: {
      actaId: d.actaId,
      usuarioId: u.id,
      rolFirma: d.rolFirma,
      hashFirma,
    },
  });
  revalidatePath(`/calendario/${acta.reunionId}`);
}

const CerrarActaSchema = z.object({ actaId: z.string() });

export async function cerrarActaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isPresidente(m.rol)) throw new Error('Solo el presidente puede cerrar');
  const d = CerrarActaSchema.parse(Object.fromEntries(formData));
  const acta = await prisma.acta.findUnique({ where: { id: d.actaId } });
  if (!acta || acta.comunidadId !== m.comunidadId) throw new Error('Acta no encontrada');

  const hashContenido = crypto.createHash('sha256').update(acta.contenido).digest('hex');
  await prisma.acta.update({
    where: { id: acta.id },
    data: { cerrada: true, hashContenido },
  });
  await notifyComunidad(m.comunidadId,
    `📜 Acta cerrada y firmada`,
    `Se ha publicado el acta de la junta. Hash de integridad: ${hashContenido.slice(0, 16)}…`,
    `/calendario/${acta.reunionId}`);
  revalidatePath(`/calendario/${acta.reunionId}`);
}
