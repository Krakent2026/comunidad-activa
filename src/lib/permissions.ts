import { prisma } from './prisma';
import { auth } from './auth';

export type RolJunta = 'PRESIDENTE' | 'VICEPRESIDENTE' | 'SECRETARIO' | 'TESORERO';
const JUNTA: RolJunta[] = ['PRESIDENTE', 'VICEPRESIDENTE', 'SECRETARIO', 'TESORERO'];

export async function getSessionUser() {
  const s = await auth();
  if (!s?.user?.id) return null;
  return s.user;
}

export async function requireUser() {
  const u = await getSessionUser();
  if (!u) throw new Error('No autenticado');
  return u;
}

/** Devuelve la primera comunidad aprobada del usuario, o null. */
export async function getActiveMembership(usuarioId: string) {
  return prisma.miembroComunidad.findFirst({
    where: { usuarioId, aprobado: true },
    include: { comunidad: true, vivienda: true },
    orderBy: { createdAt: 'asc' },
  });
}

export async function getMembership(usuarioId: string, comunidadId: string) {
  return prisma.miembroComunidad.findUnique({
    where: { usuarioId_comunidadId: { usuarioId, comunidadId } },
  });
}

export function isJunta(rol: string | undefined | null) {
  return !!rol && JUNTA.includes(rol as RolJunta);
}
export function isPresidente(rol: string | undefined | null) {
  return rol === 'PRESIDENTE';
}
export function isPresidenteOTesorero(rol: string | undefined | null) {
  return rol === 'PRESIDENTE' || rol === 'TESORERO';
}
