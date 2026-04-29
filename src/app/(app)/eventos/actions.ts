'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { notifyComunidad } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const EventoSchema = z.object({
  titulo: z.string().min(3),
  descripcion: z.string().min(3),
  lugar: z.string().min(2),
  fechaInicio: z.string().min(1),
  fechaFin: z.string().min(1),
  capacidad: z.string().optional(),
});

export async function crearEventoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = EventoSchema.parse(Object.fromEntries(formData));
  const cap = d.capacidad && d.capacidad !== '' ? Number(d.capacidad) : null;
  const ev = await prisma.evento.create({
    data: {
      comunidadId: m.comunidadId,
      organizadorId: u.id,
      titulo: d.titulo,
      descripcion: d.descripcion,
      lugar: d.lugar,
      fechaInicio: new Date(d.fechaInicio),
      fechaFin: new Date(d.fechaFin),
      capacidad: cap,
    },
  });
  await notifyComunidad(m.comunidadId, '🎉 Nuevo evento',
    `${d.titulo} — ${new Date(d.fechaInicio).toLocaleString('es-ES')}`,
    `/eventos/${ev.id}`);
  redirect(`/eventos/${ev.id}`);
}

const RSVPSchema = z.object({
  eventoId: z.string(),
  estado: z.enum(['CONFIRMADO', 'NO_ASISTE']),
  numAcomp: z.coerce.number().int().min(0).max(10).default(0),
});

export async function rsvpAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = RSVPSchema.parse(Object.fromEntries(formData));
  const ev = await prisma.evento.findUnique({
    where: { id: d.eventoId },
    include: { rsvps: true },
  });
  if (!ev || ev.comunidadId !== m.comunidadId) throw new Error('Evento no encontrado');

  let estado: 'CONFIRMADO' | 'LISTA_ESPERA' | 'NO_ASISTE' = d.estado;

  if (d.estado === 'CONFIRMADO' && ev.capacidad != null) {
    const ocupados = ev.rsvps
      .filter((r) => r.usuarioId !== u.id && r.estado === 'CONFIRMADO')
      .reduce((acc, r) => acc + 1 + r.numAcomp, 0);
    const necesarios = 1 + d.numAcomp;
    if (ocupados + necesarios > ev.capacidad) estado = 'LISTA_ESPERA';
  }

  await prisma.eventoRSVP.upsert({
    where: { eventoId_usuarioId: { eventoId: d.eventoId, usuarioId: u.id } },
    update: { estado, numAcomp: d.numAcomp },
    create: { eventoId: d.eventoId, usuarioId: u.id, estado, numAcomp: d.numAcomp },
  });
  revalidatePath(`/eventos/${d.eventoId}`);
}

const AportSchema = z.object({
  eventoId: z.string(),
  descripcion: z.string().min(2),
});

export async function aportarAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = AportSchema.parse(Object.fromEntries(formData));
  const ev = await prisma.evento.findUnique({ where: { id: d.eventoId } });
  if (!ev || ev.comunidadId !== m.comunidadId) throw new Error('Evento no encontrado');
  await prisma.eventoAportacion.create({
    data: { eventoId: d.eventoId, usuarioId: u.id, descripcion: d.descripcion },
  });
  revalidatePath(`/eventos/${d.eventoId}`);
}
