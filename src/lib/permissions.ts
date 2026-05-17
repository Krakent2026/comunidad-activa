import { prisma } from './prisma';
import { auth } from './auth';

export type RolJunta = 'PRESIDENTE' | 'VICEPRESIDENTE' | 'SECRETARIO' | 'TESORERO';
const JUNTA: RolJunta[] = ['PRESIDENTE', 'VICEPRESIDENTE', 'SECRETARIO', 'TESORERO'];

// Cache en memoria para throttle de ultimaActividad (no escribir en BD en cada request)
const lastTouch = new Map<string, number>();
const TOUCH_INTERVAL_MS = 60_000; // 1 minuto

async function touchUltimaActividad(userId: string) {
  const now = Date.now();
  const last = lastTouch.get(userId) ?? 0;
  if (now - last < TOUCH_INTERVAL_MS) return;
  lastTouch.set(userId, now);
  try {
    await prisma.usuario.update({
      where: { id: userId },
      data: { ultimaActividad: new Date(now) },
    });
  } catch {
    // si el usuario fue eliminado o falla, ignoramos
  }
}

export async function getSessionUser() {
  const s = await auth();
  if (!s?.user?.id) return null;
  // marca presencia (no bloquea — fire-and-forget)
  void touchUltimaActividad(s.user.id);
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
