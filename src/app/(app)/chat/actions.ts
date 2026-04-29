'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { notify } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

/** Crea o reutiliza una conversación 1-a-1 entre el usuario actual y otro de la misma comunidad */
export async function abrirChat1a1Action(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const otroId = String(formData.get('usuarioId'));
  if (otroId === u.id) throw new Error('No puedes hablar contigo mismo');

  // El "otro" debe ser miembro aprobado de la misma comunidad
  const otroM = await prisma.miembroComunidad.findUnique({
    where: { usuarioId_comunidadId: { usuarioId: otroId, comunidadId: m.comunidadId } },
  });
  if (!otroM || !otroM.aprobado) throw new Error('Usuario no es miembro de la comunidad');

  // Buscar conversación 1-a-1 existente entre estos dos
  const existente = await prisma.conversacion.findFirst({
    where: {
      comunidadId: m.comunidadId,
      esGrupo: false,
      AND: [
        { participantes: { some: { usuarioId: u.id } } },
        { participantes: { some: { usuarioId: otroId } } },
      ],
    },
  });

  if (existente) redirect(`/chat/${existente.id}`);

  const nueva = await prisma.conversacion.create({
    data: {
      comunidadId: m.comunidadId,
      esGrupo: false,
      participantes: {
        create: [
          { usuarioId: u.id },
          { usuarioId: otroId },
        ],
      },
    },
  });
  redirect(`/chat/${nueva.id}`);
}

const GrupoSchema = z.object({
  titulo: z.string().min(2),
  participantes: z.string().optional(), // CSV de userIds
});

export async function crearGrupoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = GrupoSchema.parse(Object.fromEntries(formData));
  const ids = (d.participantes ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  // Validar que todos son miembros aprobados de la comunidad
  if (ids.length) {
    const valid = await prisma.miembroComunidad.findMany({
      where: { comunidadId: m.comunidadId, aprobado: true, usuarioId: { in: ids } },
      select: { usuarioId: true },
    });
    const validSet = new Set(valid.map((v) => v.usuarioId));
    for (const id of ids) if (!validSet.has(id)) throw new Error('Participante inválido');
  }
  const conv = await prisma.conversacion.create({
    data: {
      comunidadId: m.comunidadId,
      titulo: d.titulo,
      esGrupo: true,
      participantes: {
        create: [u.id, ...ids.filter((i) => i !== u.id)].map((usuarioId) => ({ usuarioId })),
      },
    },
  });
  redirect(`/chat/${conv.id}`);
}

export async function enviarMensajeAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const conversacionId = String(formData.get('conversacionId'));
  const contenido = String(formData.get('contenido') ?? '').trim();
  if (!contenido) return;
  const conv = await prisma.conversacion.findUnique({
    where: { id: conversacionId },
    include: { participantes: true },
  });
  if (!conv || conv.comunidadId !== m.comunidadId) throw new Error('No encontrada');
  const yo = conv.participantes.find((p) => p.usuarioId === u.id);
  if (!yo) throw new Error('No participas en esta conversación');

  await prisma.$transaction([
    prisma.mensaje.create({
      data: { conversacionId, autorId: u.id, contenido },
    }),
    prisma.conversacionParticipante.update({
      where: { id: yo.id },
      data: { ultimaLecturaAt: new Date() },
    }),
  ]);

  // Notificar al resto
  const otros = conv.participantes.filter((p) => p.usuarioId !== u.id);
  for (const p of otros) {
    await notify(p.usuarioId, '💬 Nuevo mensaje',
      `${u.name ?? u.email}: ${contenido.slice(0, 80)}`,
      `/chat/${conversacionId}`);
  }
  revalidatePath(`/chat/${conversacionId}`);
}

export async function marcarLeidoChatAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const conversacionId = String(formData.get('conversacionId'));
  const part = await prisma.conversacionParticipante.findUnique({
    where: { conversacionId_usuarioId: { conversacionId, usuarioId: u.id } },
  });
  if (!part) return;
  await prisma.conversacionParticipante.update({
    where: { id: part.id },
    data: { ultimaLecturaAt: new Date() },
  });
}
