'use server';

import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-permissions';
import { signOut } from '@/lib/auth';
import { calcularImporteMensual, calcularImportePorPropietario, periodoActual, decidirPagador } from '@/lib/billing';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import bcrypt from 'bcryptjs';

const adminCreateSchema = z.object({
  nombre: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  telefono: z.string().optional(),
  empresa: z.string().optional(),
});

export async function crearAdminFincasAction(formData: FormData) {
  await requireSuperAdmin();
  const data = adminCreateSchema.parse({
    nombre: formData.get('nombre'),
    email: String(formData.get('email') ?? '').toLowerCase().trim(),
    password: formData.get('password'),
    telefono: formData.get('telefono') || undefined,
    empresa: formData.get('empresa') || undefined,
  });
  const exists = await prisma.usuario.findUnique({ where: { email: data.email } });
  if (exists) throw new Error('Ya existe un usuario con ese email');
  const passwordHash = await bcrypt.hash(data.password, 10);
  await prisma.usuario.create({
    data: {
      nombre: data.nombre,
      email: data.email,
      passwordHash,
      telefono: data.telefono,
      empresa: data.empresa,
      rolGlobal: 'ADMIN_FINCAS',
      activo: true,
    },
  });
  revalidatePath('/superadmin/admins');
}

export async function actualizarAdminFincasAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  const nombre = String(formData.get('nombre') ?? '').trim();
  const telefono = String(formData.get('telefono') ?? '').trim();
  const empresa = String(formData.get('empresa') ?? '').trim();
  if (!id || !nombre) throw new Error('Datos incompletos');
  const target = await prisma.usuario.findUnique({ where: { id } });
  if (!target || target.rolGlobal !== 'ADMIN_FINCAS') throw new Error('Admin no encontrado');
  await prisma.usuario.update({
    where: { id },
    data: { nombre, telefono: telefono || null, empresa: empresa || null },
  });
  revalidatePath('/superadmin/admins');
}

export async function cambiarPasswordAdminAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  const password = String(formData.get('password') ?? '');
  if (!id || password.length < 6) throw new Error('Contraseña mínima 6 caracteres');
  const target = await prisma.usuario.findUnique({ where: { id } });
  if (!target || target.rolGlobal !== 'ADMIN_FINCAS') throw new Error('Admin no encontrado');
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.usuario.update({ where: { id }, data: { passwordHash } });
  revalidatePath('/superadmin/admins');
}

export async function activarAdminAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  const activo = String(formData.get('activo') ?? 'true') === 'true';
  const target = await prisma.usuario.findUnique({ where: { id } });
  if (!target || target.rolGlobal !== 'ADMIN_FINCAS') throw new Error('Admin no encontrado');
  await prisma.usuario.update({ where: { id }, data: { activo } });
  revalidatePath('/superadmin/admins');
}

export async function eliminarAdminAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  const target = await prisma.usuario.findUnique({ where: { id } });
  if (!target || target.rolGlobal !== 'ADMIN_FINCAS') throw new Error('Admin no encontrado');
  // Comprobamos comunidades asignadas
  const asignadas = await prisma.adminComunidad.count({ where: { adminId: id, activo: true } });
  if (asignadas > 0) throw new Error(`No se puede eliminar: tiene ${asignadas} comunidad(es) asignada(s). Reasigna o desactívalo.`);
  await prisma.usuario.delete({ where: { id } });
  revalidatePath('/superadmin/admins');
}

export async function asignarAdminAComunidadAction(formData: FormData) {
  await requireSuperAdmin();
  const adminId = String(formData.get('adminId') ?? '');
  const comunidadId = String(formData.get('comunidadId') ?? '');
  if (!adminId || !comunidadId) throw new Error('Datos incompletos');
  await prisma.adminComunidad.upsert({
    where: { adminId_comunidadId: { adminId, comunidadId } },
    create: { adminId, comunidadId, activo: true },
    update: { activo: true },
  });
  revalidatePath('/superadmin/comunidades');
  revalidatePath('/superadmin/admins');
}

export async function desasignarAdminDeComunidadAction(formData: FormData) {
  await requireSuperAdmin();
  const adminId = String(formData.get('adminId') ?? '');
  const comunidadId = String(formData.get('comunidadId') ?? '');
  if (!adminId || !comunidadId) throw new Error('Datos incompletos');
  await prisma.adminComunidad.update({
    where: { adminId_comunidadId: { adminId, comunidadId } },
    data: { activo: false },
  });
  revalidatePath('/superadmin/comunidades');
  revalidatePath('/superadmin/admins');
}

export async function eliminarComunidadGlobalAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  if (!id) throw new Error('id requerido');
  // Cascade delete via Prisma relations
  await prisma.comunidad.delete({ where: { id } });
  revalidatePath('/superadmin/comunidades');
}

export async function logoutAction() {
  await signOut({ redirectTo: '/login' });
}

// ============================================================
// FACTURACIÓN SaaS
// ============================================================

/**
 * Genera facturas para todas las comunidades activas para el periodo dado (o el actual).
 * No duplica si ya existen.
 */
/**
 * Genera facturas para todas las comunidades activas para el periodo dado (o el actual).
 * No duplica si ya existen.
 *
 * Modos:
 *  - POR_PROPIETARIO: misma tarifa para todas las comunidades, importe = nºPropietarios × tarifa.
 *  - FIJO_GLOBAL: aplica una misma cantidad fija a todas las comunidades.
 *  - FIJO_PERSONALIZADO: usa el importe específico enviado por comunidad
 *    (campo `importe_<comunidadId>`); si no hay valor, omite esa comunidad.
 */
export async function generarFacturasMensualAction(formData: FormData): Promise<void> {
  await requireSuperAdmin();
  const periodo = (String(formData.get('periodo') ?? '').trim() || periodoActual());
  if (!/^\d{4}-\d{2}$/.test(periodo)) throw new Error('Periodo inválido (YYYY-MM)');

  const modo = String(formData.get('modo') ?? 'POR_PROPIETARIO');
  const tarifaPorProp = Number(formData.get('tarifa') ?? 0);
  const importeFijoGlobal = Number(formData.get('importeFijo') ?? 0);

  const comunidades = await prisma.comunidad.findMany({
    where: { activa: true },
    include: {
      _count: { select: { viviendas: true } },
      admins: { where: { activo: true }, select: { adminId: true } },
      miembros: {
        where: { aprobado: true },
        select: { rol: true, usuarioId: true },
      },
    },
  });

  const [year, month] = periodo.split('-').map(Number);
  const venc = new Date(year, month, 10); // día 10 del mes siguiente

  for (const c of comunidades) {
    const ya = await prisma.facturaApp.findUnique({
      where: { comunidadId_periodo: { comunidadId: c.id, periodo } },
    });
    if (ya) continue;

    let importe: number;
    if (modo === 'POR_PROPIETARIO') {
      if (!Number.isFinite(tarifaPorProp) || tarifaPorProp < 0) {
        throw new Error('Tarifa por propietario inválida');
      }
      const numProp = c.miembros.filter((m) => m.rol === 'PROPIETARIO').length;
      importe = calcularImportePorPropietario(numProp, tarifaPorProp);
    } else if (modo === 'FIJO_GLOBAL') {
      if (!Number.isFinite(importeFijoGlobal) || importeFijoGlobal <= 0) {
        throw new Error('Importe fijo inválido');
      }
      importe = importeFijoGlobal;
    } else if (modo === 'FIJO_PERSONALIZADO') {
      const raw = formData.get(`importe_${c.id}`);
      if (raw == null || String(raw).trim() === '') continue;
      const v = Number(raw);
      if (!Number.isFinite(v) || v <= 0) continue;
      importe = v;
    } else {
      // Compatibilidad con modo histórico
      importe = calcularImporteMensual(c._count.viviendas);
    }

    const tienePresidente = c.miembros.some((m) => m.rol === 'PRESIDENTE');
    const tipo = decidirPagador({
      tieneAdminFincas: c.admins.length > 0,
      tienePresidente,
    });

    await prisma.facturaApp.create({
      data: {
        comunidadId: c.id,
        periodo,
        importe,
        estado: 'PENDIENTE',
        pagadorTipo: tipo,
        fechaVencimiento: venc,
      },
    });
  }
  revalidatePath('/superadmin/facturacion');
}

const MarcarPagadaSchema = z.object({
  facturaId: z.string().min(1),
  metodo: z.string().optional(),
  notas: z.string().optional(),
});

/**
 * Marca como PAGADA una factura.
 * Si pagadorTipo = ADMIN_FINCAS y la comunidad tiene cuenta, registra GASTO automático.
 */
export async function marcarFacturaPagadaAction(formData: FormData) {
  const sa = await requireSuperAdmin();
  const d = MarcarPagadaSchema.parse(Object.fromEntries(formData));
  const f = await prisma.facturaApp.findUnique({ where: { id: d.facturaId } });
  if (!f) throw new Error('Factura no encontrada');
  if (f.estado === 'PAGADA') return;

  let movimientoId: string | null = null;
  if (f.pagadorTipo === 'ADMIN_FINCAS' || (d.metodo === 'CUENTA_COMUNIDAD')) {
    const cuenta = await prisma.cuentaComunidad.findUnique({ where: { comunidadId: f.comunidadId } });
    if (cuenta) {
      const mov = await prisma.movimiento.create({
        data: {
          cuentaId: cuenta.id,
          registradoPorId: sa.id,
          tipo: 'GASTO',
          concepto: `Suscripción ComunidadActiva ${f.periodo}`,
          importe: f.importe,
          fecha: new Date(),
        },
      });
      movimientoId = mov.id;
    }
  }

  await prisma.facturaApp.update({
    where: { id: f.id },
    data: {
      estado: 'PAGADA',
      fechaPago: new Date(),
      metodo: d.metodo ?? f.metodo ?? 'TRANSFERENCIA',
      notas: d.notas ?? f.notas,
      movimientoId,
    },
  });
  revalidatePath('/superadmin/facturacion');
  revalidatePath(`/admin/${f.comunidadId}`);
}

export async function anularFacturaAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  await prisma.facturaApp.update({ where: { id }, data: { estado: 'ANULADA' } });
  revalidatePath('/superadmin/facturacion');
}

export async function eliminarFacturaAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  await prisma.facturaApp.delete({ where: { id } });
  revalidatePath('/superadmin/facturacion');
}

// ============================================================
// USUARIOS (gestión global)
// ============================================================

const ToggleUsuarioSchema = z.object({ id: z.string(), activo: z.string() });
export async function toggleUsuarioActivoAction(formData: FormData) {
  await requireSuperAdmin();
  const d = ToggleUsuarioSchema.parse(Object.fromEntries(formData));
  await prisma.usuario.update({
    where: { id: d.id },
    data: { activo: d.activo === 'true' },
  });
  revalidatePath('/superadmin/usuarios');
}

export async function eliminarUsuarioAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get('id') ?? '');
  const target = await prisma.usuario.findUnique({ where: { id } });
  if (!target) throw new Error('No encontrado');
  if (target.rolGlobal === 'SUPERADMIN') throw new Error('No se puede eliminar a un superadmin');
  await prisma.usuario.delete({ where: { id } });
  revalidatePath('/superadmin/usuarios');
}
