'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import { notify, notifyComunidad } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const PetSchema = z.object({
  categoria: z.enum(['COMPRA','MASCOTA','REPARACION','COMPANIA','PAQUETE','OTROS']),
  titulo: z.string().min(3),
  descripcion: z.string().min(3),
});

export async function crearPeticionAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = PetSchema.parse(Object.fromEntries(formData));
  const p = await prisma.ayudaPeticion.create({
    data: { ...d, comunidadId: m.comunidadId, solicitanteId: u.id },
  });
  await notifyComunidad(m.comunidadId, '🤝 Nueva petición de ayuda',
    `${u.name ?? u.email}: ${d.titulo}`,
    `/ayuda/${p.id}`);
  redirect(`/ayuda/${p.id}`);
}

export async function ofrecerAyudaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const peticionId = String(formData.get('peticionId'));
  const mensaje = String(formData.get('mensaje') ?? '').trim();
  const p = await prisma.ayudaPeticion.findUnique({ where: { id: peticionId } });
  if (!p || p.comunidadId !== m.comunidadId) throw new Error('No encontrada');
  if (p.solicitanteId === u.id) throw new Error('No puedes ofrecerte para tu propia petición');
  await prisma.ayudaOfrecimiento.upsert({
    where: { peticionId_voluntarioId: { peticionId, voluntarioId: u.id } },
    update: { mensaje: mensaje || null },
    create: { peticionId, voluntarioId: u.id, mensaje: mensaje || null },
  });
  await notify(p.solicitanteId, '🙌 Alguien se ofrece a ayudarte',
    `${u.name ?? u.email} se ha ofrecido para "${p.titulo}"`,
    `/ayuda/${peticionId}`);
  revalidatePath(`/ayuda/${peticionId}`);
}

export async function aceptarOfrecimientoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const ofId = String(formData.get('ofrecimientoId'));
  const of = await prisma.ayudaOfrecimiento.findUnique({
    where: { id: ofId },
    include: { peticion: true },
  });
  if (!of || of.peticion.comunidadId !== m.comunidadId) throw new Error('No encontrado');
  if (of.peticion.solicitanteId !== u.id) throw new Error('Solo el solicitante puede aceptar');
  await prisma.$transaction([
    prisma.ayudaOfrecimiento.update({ where: { id: ofId }, data: { aceptado: true } }),
    prisma.ayudaPeticion.update({ where: { id: of.peticionId }, data: { estado: 'EN_CURSO' } }),
  ]);
  await notify(of.voluntarioId, '✅ Tu ofrecimiento fue aceptado',
    `Para "${of.peticion.titulo}"`, `/ayuda/${of.peticionId}`);
  revalidatePath(`/ayuda/${of.peticionId}`);
}

export async function cerrarPeticionAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const peticionId = String(formData.get('peticionId'));
  const p = await prisma.ayudaPeticion.findUnique({ where: { id: peticionId } });
  if (!p || p.comunidadId !== m.comunidadId) throw new Error('No encontrada');
  if (p.solicitanteId !== u.id) throw new Error('Solo el solicitante puede cerrar');
  await prisma.ayudaPeticion.update({ where: { id: peticionId }, data: { estado: 'CERRADA' } });
  revalidatePath(`/ayuda/${peticionId}`);
  revalidatePath('/ayuda');
}

const AgrSchema = z.object({
  paraUsuarioId: z.string(),
  motivo: z.string().min(3),
});

export async function agradecerAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = AgrSchema.parse(Object.fromEntries(formData));
  if (d.paraUsuarioId === u.id) throw new Error('No puedes agradecerte a ti mismo');
  await prisma.agradecimiento.create({
    data: {
      comunidadId: m.comunidadId,
      deUsuarioId: u.id,
      paraUsuarioId: d.paraUsuarioId,
      motivo: d.motivo,
    },
  });
  await notify(d.paraUsuarioId, '⭐ Has recibido un agradecimiento',
    `${u.name ?? u.email}: ${d.motivo}`, '/ayuda');
  revalidatePath('/ayuda');
}
