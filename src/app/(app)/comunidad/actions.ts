'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta, isPresidente } from '@/lib/permissions';
import { notify } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

async function ensureJunta() {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta puede realizar esta acción');
  return { u, m };
}

const ViviendaSchema = z.object({
  identificador: z.string().min(1),
  portal: z.string().optional(),
  planta: z.string().optional(),
  coeficiente: z.coerce.number().min(0).max(100).default(1),
});

export async function crearViviendaAction(formData: FormData) {
  const { m } = await ensureJunta();
  const data = ViviendaSchema.parse(Object.fromEntries(formData));
  await prisma.vivienda.create({
    data: { ...data, comunidadId: m.comunidadId },
  });
  revalidatePath('/comunidad');
}

export async function aprobarMiembroAction(formData: FormData) {
  const { m } = await ensureJunta();
  if (!isPresidente(m.rol)) throw new Error('Solo el presidente puede aprobar');
  const id = String(formData.get('id'));
  const aprobar = formData.get('aprobar') === '1';
  const miembro = await prisma.miembroComunidad.findUnique({ where: { id } });
  if (!miembro || miembro.comunidadId !== m.comunidadId) throw new Error('No encontrado');
  if (aprobar) {
    await prisma.miembroComunidad.update({ where: { id }, data: { aprobado: true } });
    await notify(miembro.usuarioId, 'Acceso aprobado',
      'Tu acceso a la comunidad ha sido aprobado. ¡Bienvenido!', '/dashboard');
  } else {
    await prisma.miembroComunidad.delete({ where: { id } });
    await notify(miembro.usuarioId, 'Acceso rechazado',
      'Tu solicitud de acceso a la comunidad ha sido rechazada.', '/onboarding');
  }
  revalidatePath('/comunidad');
}

const RolSchema = z.enum([
  'PRESIDENTE', 'VICEPRESIDENTE', 'SECRETARIO', 'TESORERO', 'PROPIETARIO', 'INQUILINO', 'INVITADO',
]);

export async function cambiarRolAction(formData: FormData) {
  const { m } = await ensureJunta();
  if (!isPresidente(m.rol)) throw new Error('Solo el presidente puede cambiar roles');
  const id = String(formData.get('id'));
  const rol = RolSchema.parse(formData.get('rol'));
  const miembro = await prisma.miembroComunidad.findUnique({ where: { id } });
  if (!miembro || miembro.comunidadId !== m.comunidadId) throw new Error('No encontrado');

  // Si se asigna PRESIDENTE a otro, degradar al anterior a PROPIETARIO
  if (rol === 'PRESIDENTE') {
    await prisma.miembroComunidad.updateMany({
      where: { comunidadId: m.comunidadId, rol: 'PRESIDENTE', NOT: { id } },
      data: { rol: 'PROPIETARIO' },
    });
  }
  await prisma.miembroComunidad.update({ where: { id }, data: { rol } });
  await notify(miembro.usuarioId, 'Cambio de rol', `Tu rol en la comunidad es ahora: ${rol}`, '/comunidad');
  revalidatePath('/comunidad');
}
