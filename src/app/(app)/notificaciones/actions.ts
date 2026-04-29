'use server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/permissions';
import { revalidatePath } from 'next/cache';

export async function marcarLeidasAction() {
  const u = await requireUser();
  await prisma.notificacion.updateMany({
    where: { usuarioId: u.id, leida: false },
    data: { leida: true },
  });
  revalidatePath('/notificaciones');
  revalidatePath('/dashboard');
}
