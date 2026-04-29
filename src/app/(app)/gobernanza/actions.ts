'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isPresidente } from '@/lib/permissions';
import { notifyComunidad } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const RotarSchema = z.object({
  nuevoPresidenteId: z.string().min(1),
  motivoFin: z.enum(['FIN_PERIODO', 'DIMISION', 'REVOCACION']).default('FIN_PERIODO'),
});

/**
 * Rota la presidencia: el presidente actual cede, y un nuevo miembro asume.
 * Cierra el registro RotacionPresidencia anterior y abre uno nuevo.
 */
export async function rotarPresidenciaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isPresidente(m.rol)) throw new Error('Solo el presidente actual puede iniciar la rotación');

  const d = RotarSchema.parse(Object.fromEntries(formData));
  const nuevo = await prisma.miembroComunidad.findUnique({
    where: { usuarioId_comunidadId: { usuarioId: d.nuevoPresidenteId, comunidadId: m.comunidadId } },
    include: { usuario: true },
  });
  if (!nuevo || !nuevo.aprobado) throw new Error('Nuevo presidente no es miembro válido');
  if (nuevo.rol === 'INQUILINO' || nuevo.rol === 'INVITADO') {
    throw new Error('Solo propietarios pueden ejercer la presidencia');
  }

  const ahora = new Date();
  await prisma.$transaction([
    // Cerrar el periodo actual
    prisma.rotacionPresidencia.updateMany({
      where: { comunidadId: m.comunidadId, hasta: null },
      data: { hasta: ahora, motivoFin: d.motivoFin },
    }),
    // Cambio de roles
    prisma.miembroComunidad.update({
      where: { id: m.id },
      data: { rol: 'PROPIETARIO' },
    }),
    prisma.miembroComunidad.update({
      where: { id: nuevo.id },
      data: { rol: 'PRESIDENTE' },
    }),
    // Registrar nuevo periodo
    prisma.rotacionPresidencia.create({
      data: {
        comunidadId: m.comunidadId,
        usuarioId: nuevo.usuarioId,
        desde: ahora,
      },
    }),
  ]);

  await notifyComunidad(m.comunidadId,
    '👑 Cambio de presidencia',
    `${nuevo.usuario.nombre} es desde hoy el nuevo presidente/a de la comunidad. Motivo: ${d.motivoFin.toLowerCase().replace('_', ' ')}.`,
    '/comunidad');
  revalidatePath('/comunidad');
  revalidatePath('/gobernanza');
}

/**
 * Sugerencia algorítmica de próximo presidente: rotación por orden alfabético
 * entre propietarios que aún no han ocupado el cargo (turno menor primero).
 */
export async function calcularSugerenciaRotacion(comunidadId: string) {
  const propietarios = await prisma.miembroComunidad.findMany({
    where: {
      comunidadId,
      aprobado: true,
      rol: { in: ['PROPIETARIO', 'VICEPRESIDENTE', 'SECRETARIO', 'TESORERO'] },
    },
    include: { usuario: true },
    orderBy: { usuario: { nombre: 'asc' } },
  });

  const ocupaciones = await prisma.rotacionPresidencia.groupBy({
    by: ['usuarioId'],
    where: { comunidadId },
    _count: { usuarioId: true },
  });
  const cuentaPorUsuario = new Map(ocupaciones.map((x) => [x.usuarioId, x._count.usuarioId]));

  // Ordena por (menos veces presidente, luego alfabético)
  return propietarios
    .map((p) => ({
      ...p,
      vecesPresidente: cuentaPorUsuario.get(p.usuarioId) ?? 0,
    }))
    .sort((a, b) => a.vecesPresidente - b.vecesPresidente || a.usuario.nombre.localeCompare(b.usuario.nombre));
}
