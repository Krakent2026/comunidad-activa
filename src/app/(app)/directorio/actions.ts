'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const Schema = z.object({
  nombre: z.string().min(2),
  rol: z.enum(['PRESIDENTE','ADMINISTRADOR','CONSERJE','EMERGENCIA','PROVEEDOR','OTRO']),
  telefono: z.string().optional(),
  email: z.string().email().optional().or(z.literal('').transform(() => undefined)),
  notas: z.string().optional(),
});

export async function crearContactoAction(formData: FormData) {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta');
  const data = Schema.parse(Object.fromEntries(formData));
  await prisma.contacto.create({ data: { ...data, comunidadId: m.comunidadId } });
  revalidatePath('/directorio');
}

export async function eliminarContactoAction(formData: FormData) {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta');
  const id = String(formData.get('id'));
  const c = await prisma.contacto.findUnique({ where: { id } });
  if (!c || c.comunidadId !== m.comunidadId) throw new Error('No encontrado');
  await prisma.contacto.delete({ where: { id } });
  revalidatePath('/directorio');
}
