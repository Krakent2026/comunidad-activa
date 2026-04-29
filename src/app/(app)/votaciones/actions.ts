'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { notifyComunidad } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import crypto from 'crypto';

// Plazos legales LPH (orientativos):
// - Convocatoria ordinaria: 6 días naturales mínimo
// - Convocatoria extraordinaria: 6 días naturales (puede ser urgente)

const ConvocarSchema = z.object({
  reunionId: z.string().min(1),
});

export async function convocarReunionAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Sin permisos');
  const d = ConvocarSchema.parse(Object.fromEntries(formData));

  const r = await prisma.reunion.findUnique({ where: { id: d.reunionId } });
  if (!r || r.comunidadId !== m.comunidadId) throw new Error('No encontrada');

  const now = new Date();
  const inicio = new Date(r.fechaInicio);
  const diff = (inicio.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (r.tipo === 'ORDINARIA' && diff < 6) {
    throw new Error('Las juntas ordinarias requieren al menos 6 días de antelación (LPH art. 16)');
  }

  // Primera convocatoria a la hora prevista, segunda 30 minutos después
  const seg = new Date(inicio.getTime() + 30 * 60 * 1000);
  await prisma.reunion.update({
    where: { id: r.id },
    data: {
      convocada: true,
      convocadaAt: now,
      primeraConvocatoria: inicio,
      segundaConvocatoria: seg,
      cuorum1: 'Mayoría de coeficientes representada',
      cuorum2: 'Cualquiera que sea la asistencia',
    },
  });
  await notifyComunidad(m.comunidadId,
    `📜 Convocatoria oficial: ${r.titulo}`,
    `Junta ${r.tipo.toLowerCase()} el ${inicio.toLocaleString('es-ES')} en 1ª conv. y ${seg.toLocaleString('es-ES')} en 2ª.`,
    `/calendario/${r.id}`);
  revalidatePath(`/calendario/${r.id}`);
}

const VotacionSchema = z.object({
  reunionId: z.string().optional(),
  titulo: z.string().min(3),
  descripcion: z.string().optional(),
  mayoria: z.enum(['SIMPLE', 'TRES_QUINTOS', 'UNANIMIDAD', 'DOBLE_MAYORIA']),
  cierraAt: z.string().min(1),
});

export async function crearVotacionAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Sin permisos');
  const d = VotacionSchema.parse(Object.fromEntries(formData));
  const v = await prisma.votacion.create({
    data: {
      comunidadId: m.comunidadId,
      reunionId: d.reunionId || null,
      titulo: d.titulo,
      descripcion: d.descripcion,
      mayoria: d.mayoria,
      cierraAt: new Date(d.cierraAt),
    },
  });
  await notifyComunidad(m.comunidadId,
    `🗳️ Nueva votación: ${d.titulo}`,
    `Cierra el ${new Date(d.cierraAt).toLocaleString('es-ES')}. Mayoría ${d.mayoria}.`,
    `/votaciones/${v.id}`);
  redirect(`/votaciones/${v.id}`);
}

const VotarSchema = z.object({
  votacionId: z.string().min(1),
  opcion: z.enum(['A_FAVOR', 'EN_CONTRA', 'ABSTENCION']),
});

export async function votarAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await prisma.miembroComunidad.findFirst({
    where: { usuarioId: u.id, aprobado: true },
    include: { vivienda: true },
  });
  if (!m) throw new Error('Sin comunidad');
  const d = VotarSchema.parse(Object.fromEntries(formData));

  const v = await prisma.votacion.findUnique({ where: { id: d.votacionId } });
  if (!v || v.comunidadId !== m.comunidadId) throw new Error('No encontrada');
  if (v.cerrada || new Date() > v.cierraAt) throw new Error('Votación cerrada');

  const peso = m.vivienda?.coeficiente ?? 0;
  const hashFirma = crypto
    .createHash('sha256')
    .update(`${u.id}:${d.votacionId}:${d.opcion}:${Date.now()}`)
    .digest('hex');

  await prisma.voto.upsert({
    where: { votacionId_usuarioId: { votacionId: v.id, usuarioId: u.id } },
    create: {
      votacionId: v.id,
      usuarioId: u.id,
      opcion: d.opcion,
      pesoCoef: peso,
      hashFirma,
    },
    update: { opcion: d.opcion, hashFirma, pesoCoef: peso },
  });
  revalidatePath(`/votaciones/${v.id}`);
}

const CerrarSchema = z.object({ votacionId: z.string() });

export async function cerrarVotacionAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Sin permisos');
  const d = CerrarSchema.parse(Object.fromEntries(formData));
  const v = await prisma.votacion.findUnique({
    where: { id: d.votacionId },
    include: { votos: true },
  });
  if (!v || v.comunidadId !== m.comunidadId) throw new Error('No encontrada');

  const aFavor = v.votos.filter((x) => x.opcion === 'A_FAVOR').reduce((s, x) => s + x.pesoCoef, 0);
  const enContra = v.votos.filter((x) => x.opcion === 'EN_CONTRA').reduce((s, x) => s + x.pesoCoef, 0);
  const abst = v.votos.filter((x) => x.opcion === 'ABSTENCION').reduce((s, x) => s + x.pesoCoef, 0);
  const total = aFavor + enContra + abst;

  let resultado = 'EMPATE';
  if (v.mayoria === 'SIMPLE') {
    resultado = aFavor > enContra ? 'APROBADA' : aFavor < enContra ? 'RECHAZADA' : 'EMPATE';
  } else if (v.mayoria === 'TRES_QUINTOS') {
    resultado = aFavor >= 60 ? 'APROBADA' : 'RECHAZADA';
  } else if (v.mayoria === 'UNANIMIDAD') {
    resultado = enContra === 0 && aFavor > 0 ? 'APROBADA' : 'RECHAZADA';
  } else if (v.mayoria === 'DOBLE_MAYORIA') {
    // Mayoría de propietarios y mayoría de coeficientes
    const numFavor = v.votos.filter((x) => x.opcion === 'A_FAVOR').length;
    const numContra = v.votos.filter((x) => x.opcion === 'EN_CONTRA').length;
    resultado = aFavor > 50 && numFavor > numContra ? 'APROBADA' : 'RECHAZADA';
  }

  await prisma.votacion.update({
    where: { id: v.id },
    data: { cerrada: true, resultado },
  });
  await notifyComunidad(m.comunidadId,
    `🗳️ Resultado: ${v.titulo}`,
    `${resultado}. A favor ${aFavor.toFixed(1)}% · En contra ${enContra.toFixed(1)}% · Abstención ${abst.toFixed(1)}% (Total ${total.toFixed(1)}%)`,
    `/votaciones/${v.id}`);
  revalidatePath(`/votaciones/${v.id}`);
}
