import { prisma } from './prisma';
import { requireUser } from './permissions';

/**
 * Verifica que el usuario actual sea ADMIN_FINCAS o SUPERADMIN.
 * Usar en layout/pages del panel admin.
 */
export async function requireAdminUser() {
  const u = await requireUser();
  if (u.rolGlobal !== 'ADMIN_FINCAS' && u.rolGlobal !== 'SUPERADMIN') {
    throw new Error('No autorizado: se requiere rol ADMIN_FINCAS');
  }
  return u;
}

/**
 * Verifica que el admin actual tenga acceso a una comunidad concreta.
 * Devuelve el usuario si todo OK, lanza error si no.
 */
export async function requireAdminComunidad(comunidadId: string) {
  const u = await requireAdminUser();
  // SUPERADMIN tiene acceso a todo sin necesitar AdminComunidad
  if (u.rolGlobal === 'SUPERADMIN') return u;
  const asign = await prisma.adminComunidad.findUnique({
    where: { adminId_comunidadId: { adminId: u.id, comunidadId } },
  });
  if (!asign?.activo) throw new Error('No tienes acceso a esta comunidad');
  return u;
}

/** Lista las comunidades que el admin gestiona */
export async function getComunidadesAdmin(adminId: string) {
  const asignaciones = await prisma.adminComunidad.findMany({
    where: { adminId, activo: true },
    include: { comunidad: { select: { id: true, nombre: true, ciudad: true, provincia: true, pais: true, numero: true, direccion: true, cif: true, cp: true } } },
    orderBy: { comunidad: { nombre: 'asc' } },
  });
  return asignaciones.map((a) => a.comunidad);
}

/** Verifica que el usuario actual sea SUPERADMIN. */
export async function requireSuperAdmin() {
  const u = await requireUser();
  if (u.rolGlobal !== 'SUPERADMIN') {
    throw new Error('No autorizado: se requiere rol SUPERADMIN');
  }
  return u;
}
