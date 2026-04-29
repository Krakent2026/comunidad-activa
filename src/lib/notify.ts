import { prisma } from './prisma';

export async function notify(usuarioId: string, titulo: string, mensaje: string, url?: string) {
  await prisma.notificacion.create({ data: { usuarioId, titulo, mensaje, url } });
}

export async function notifyMany(usuarioIds: string[], titulo: string, mensaje: string, url?: string) {
  if (!usuarioIds.length) return;
  await prisma.notificacion.createMany({
    data: usuarioIds.map((usuarioId) => ({ usuarioId, titulo, mensaje, url })),
  });
}

export async function notifyJunta(comunidadId: string, titulo: string, mensaje: string, url?: string) {
  const miembros = await prisma.miembroComunidad.findMany({
    where: {
      comunidadId,
      aprobado: true,
      rol: { in: ['PRESIDENTE', 'VICEPRESIDENTE', 'SECRETARIO', 'TESORERO'] },
    },
    select: { usuarioId: true },
  });
  await notifyMany(miembros.map((m) => m.usuarioId), titulo, mensaje, url);
}

export async function notifyComunidad(comunidadId: string, titulo: string, mensaje: string, url?: string) {
  const miembros = await prisma.miembroComunidad.findMany({
    where: { comunidadId, aprobado: true },
    select: { usuarioId: true },
  });
  await notifyMany(miembros.map((m) => m.usuarioId), titulo, mensaje, url);
}
