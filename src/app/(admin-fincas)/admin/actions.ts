'use server';

import { prisma } from '@/lib/prisma';
import { requireAdminUser, requireAdminComunidad } from '@/lib/admin-permissions';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { notify } from '@/lib/notify';
import { signOut } from '@/lib/auth';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set([
  'application/pdf', 'image/png', 'image/jpeg', 'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

// ─────────────────────────────────────────────────────────
// COMUNIDADES (CRUD)
// ─────────────────────────────────────────────────────────

const ComunidadSchema = z.object({
  nombre: z.string().min(2),
  cif: z.string().optional(),
  direccion: z.string().min(1),
  numero: z.string().optional(),
  ciudad: z.string().min(1),
  provincia: z.string().min(1),
  pais: z.string().min(1).default('España'),
  cp: z.string().min(1),
});

function parseComunidad(formData: FormData) {
  return ComunidadSchema.parse({
    nombre: formData.get('nombre'),
    cif: formData.get('cif') || undefined,
    direccion: formData.get('direccion'),
    numero: formData.get('numero') || undefined,
    ciudad: formData.get('ciudad'),
    provincia: formData.get('provincia'),
    pais: formData.get('pais') || 'España',
    cp: formData.get('cp'),
  });
}

export async function crearComunidadAction(formData: FormData) {
  const u = await requireAdminUser();
  const data = parseComunidad(formData);
  const com = await prisma.comunidad.create({
    data: { ...data, cuenta: { create: { saldoInicial: 0 } } },
  });
  await prisma.adminComunidad.create({
    data: { adminId: u.id, comunidadId: com.id, permisos: 'ALL', activo: true },
  });
  revalidatePath('/admin');
  revalidatePath('/admin/comunidades');
  redirect(`/admin/${com.id}`);
}

export async function actualizarComunidadAction(formData: FormData) {
  const id = String(formData.get('id'));
  await requireAdminComunidad(id);
  const data = parseComunidad(formData);
  await prisma.comunidad.update({ where: { id }, data });
  revalidatePath('/admin');
  revalidatePath(`/admin/${id}`);
  revalidatePath('/admin/comunidades');
}

export async function archivarComunidadAction(formData: FormData) {
  const id = String(formData.get('id'));
  await requireAdminComunidad(id);
  await prisma.comunidad.update({ where: { id }, data: { activa: false } });
  revalidatePath('/admin');
  revalidatePath('/admin/comunidades');
}

export async function reactivarComunidadAction(formData: FormData) {
  const id = String(formData.get('id'));
  await requireAdminComunidad(id);
  await prisma.comunidad.update({ where: { id }, data: { activa: true } });
  revalidatePath('/admin');
  revalidatePath('/admin/comunidades');
}

export async function desasignarComunidadAction(formData: FormData) {
  const u = await requireAdminUser();
  const comunidadId = String(formData.get('comunidadId'));
  await prisma.adminComunidad.updateMany({
    where: { adminId: u.id, comunidadId },
    data: { activo: false },
  });
  revalidatePath('/admin');
  revalidatePath('/admin/comunidades');
}

// ─────────────────────────────────────────────────────────
// PROVEEDORES (catálogo del admin, global)
// ─────────────────────────────────────────────────────────

const ProveedorSchema = z.object({
  nombre: z.string().min(1),
  nif: z.string().optional(),
  especialidad: z.string().min(1),
  telefono: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  direccion: z.string().optional(),
  notas: z.string().optional(),
});

export async function crearProveedorAction(formData: FormData) {
  const u = await requireAdminUser();
  const data = ProveedorSchema.parse({
    nombre: formData.get('nombre'),
    nif: formData.get('nif') || undefined,
    especialidad: formData.get('especialidad'),
    telefono: formData.get('telefono') || undefined,
    email: formData.get('email') || undefined,
    direccion: formData.get('direccion') || undefined,
    notas: formData.get('notas') || undefined,
  });
  await prisma.proveedor.create({
    data: {
      adminId: u.id,
      nombre: data.nombre,
      nif: data.nif,
      especialidad: data.especialidad,
      telefono: data.telefono,
      email: data.email || undefined,
      direccion: data.direccion,
      notas: data.notas,
    },
  });
  revalidatePath('/admin/proveedores');
}

export async function editarProveedorAction(formData: FormData) {
  const u = await requireAdminUser();
  const id = String(formData.get('id'));
  const prov = await prisma.proveedor.findUniqueOrThrow({ where: { id } });
  if (u.rolGlobal !== 'SUPERADMIN' && prov.adminId !== u.id) throw new Error('No autorizado');
  const data = ProveedorSchema.parse({
    nombre: formData.get('nombre'),
    nif: formData.get('nif') || undefined,
    especialidad: formData.get('especialidad'),
    telefono: formData.get('telefono') || undefined,
    email: formData.get('email') || undefined,
    direccion: formData.get('direccion') || undefined,
    notas: formData.get('notas') || undefined,
  });
  await prisma.proveedor.update({
    where: { id },
    data: { ...data, email: data.email || undefined },
  });
  revalidatePath('/admin/proveedores');
}

export async function eliminarProveedorAction(formData: FormData) {
  const u = await requireAdminUser();
  const id = String(formData.get('id') || formData.get('proveedorId'));
  const prov = await prisma.proveedor.findUniqueOrThrow({ where: { id } });
  if (u.rolGlobal !== 'SUPERADMIN' && prov.adminId !== u.id) throw new Error('No autorizado');
  await prisma.proveedor.delete({ where: { id } });
  revalidatePath('/admin/proveedores');
}

// ─────────────────────────────────────────────────────────
// INCIDENCIAS
// ─────────────────────────────────────────────────────────

export async function actualizarIncidenciaAction(formData: FormData) {
  const incidenciaId = String(formData.get('incidenciaId'));
  const estado = String(formData.get('estado'));
  const inc = await prisma.incidencia.findUniqueOrThrow({ where: { id: incidenciaId } });
  await requireAdminComunidad(inc.comunidadId);
  await prisma.incidencia.update({ where: { id: incidenciaId }, data: { estado } });
  await notify(inc.creadorId, `Incidencia actualizada`, `"${inc.titulo}" → ${estado}`, `/incidencias/${incidenciaId}`);
  revalidatePath(`/admin/${inc.comunidadId}/incidencias`);
}

export async function asignarProveedorIncidenciaAction(formData: FormData) {
  const incidenciaId = String(formData.get('incidenciaId'));
  const proveedorId = formData.get('proveedorId') ? String(formData.get('proveedorId')) : null;
  const inc = await prisma.incidencia.findUniqueOrThrow({ where: { id: incidenciaId } });
  await requireAdminComunidad(inc.comunidadId);
  await prisma.incidencia.update({
    where: { id: incidenciaId },
    data: { proveedorAsignadoId: proveedorId || null },
  });
  if (proveedorId) {
    const prov = await prisma.proveedor.findUnique({ where: { id: proveedorId } });
    await notify(inc.creadorId, `🔧 Proveedor asignado`, `Incidencia "${inc.titulo}" asignada a ${prov?.nombre ?? 'proveedor'}`, `/incidencias/${incidenciaId}`);
  }
  revalidatePath(`/admin/${inc.comunidadId}/incidencias`);
}

export async function editarIncidenciaAction(formData: FormData) {
  const id = String(formData.get('id'));
  const inc = await prisma.incidencia.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(inc.comunidadId);
  await prisma.incidencia.update({
    where: { id },
    data: {
      titulo: String(formData.get('titulo') || inc.titulo),
      descripcion: String(formData.get('descripcion') || inc.descripcion),
      categoria: String(formData.get('categoria') || inc.categoria),
      ubicacion: (formData.get('ubicacion') as string) || null,
    },
  });
  revalidatePath(`/admin/${inc.comunidadId}/incidencias`);
}

export async function eliminarIncidenciaAction(formData: FormData) {
  const id = String(formData.get('id'));
  const inc = await prisma.incidencia.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(inc.comunidadId);
  await prisma.incidencia.delete({ where: { id } });
  revalidatePath(`/admin/${inc.comunidadId}/incidencias`);
}

// ─────────────────────────────────────────────────────────
// MOROSIDAD / EXPEDIENTES
// ─────────────────────────────────────────────────────────

const ExpedienteSchema = z.object({
  comunidadId: z.string().min(1),
  viviendaId: z.string().min(1),
  fase: z.enum(['AVISO', 'REQUERIMIENTO', 'BUROFAX', 'JUDICIAL']),
  deudaTotal: z.coerce.number().min(0),
  notas: z.string().optional(),
});

export async function crearExpedienteAction(formData: FormData) {
  const data = ExpedienteSchema.parse({
    comunidadId: formData.get('comunidadId'),
    viviendaId: formData.get('viviendaId'),
    fase: formData.get('fase'),
    deudaTotal: formData.get('deudaTotal'),
    notas: formData.get('notas') || undefined,
  });
  await requireAdminComunidad(data.comunidadId);
  await prisma.expedienteMorosidad.create({ data });
  revalidatePath(`/admin/${data.comunidadId}/morosidad`);
}

export async function actualizarExpedienteAction(formData: FormData) {
  const expedienteId = String(formData.get('expedienteId'));
  const exp = await prisma.expedienteMorosidad.findUniqueOrThrow({ where: { id: expedienteId } });
  await requireAdminComunidad(exp.comunidadId);
  const fase = String(formData.get('fase'));
  const notas = String(formData.get('notas') || '');
  const cerrado = formData.get('cerrado') === 'true';
  await prisma.expedienteMorosidad.update({
    where: { id: expedienteId },
    data: { fase, notas, cerrado, ultimaAccion: new Date() },
  });
  revalidatePath(`/admin/${exp.comunidadId}/morosidad`);
}

export async function eliminarExpedienteAction(formData: FormData) {
  const id = String(formData.get('id'));
  const exp = await prisma.expedienteMorosidad.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(exp.comunidadId);
  await prisma.expedienteMorosidad.delete({ where: { id } });
  revalidatePath(`/admin/${exp.comunidadId}/morosidad`);
}

// ─────────────────────────────────────────────────────────
// CENSO / VIVIENDAS / MIEMBROS
// ─────────────────────────────────────────────────────────

const ViviendaSchema = z.object({
  comunidadId: z.string().min(1),
  identificador: z.string().min(1),
  portal: z.string().optional(),
  planta: z.string().optional(),
  coeficiente: z.coerce.number().min(0).max(100),
});

export async function crearViviendaAction(formData: FormData) {
  const data = ViviendaSchema.parse({
    comunidadId: formData.get('comunidadId'),
    identificador: formData.get('identificador'),
    portal: formData.get('portal') || undefined,
    planta: formData.get('planta') || undefined,
    coeficiente: formData.get('coeficiente'),
  });
  await requireAdminComunidad(data.comunidadId);
  await prisma.vivienda.create({ data });
  revalidatePath(`/admin/${data.comunidadId}/censo`);
}

export async function editarViviendaAction(formData: FormData) {
  const id = String(formData.get('id'));
  const v = await prisma.vivienda.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(v.comunidadId);
  await prisma.vivienda.update({
    where: { id },
    data: {
      identificador: String(formData.get('identificador') || v.identificador),
      portal: (formData.get('portal') as string) || null,
      planta: (formData.get('planta') as string) || null,
      coeficiente: Number(formData.get('coeficiente') ?? v.coeficiente),
    },
  });
  revalidatePath(`/admin/${v.comunidadId}/censo`);
}

export async function eliminarViviendaAction(formData: FormData) {
  const id = String(formData.get('id'));
  const v = await prisma.vivienda.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(v.comunidadId);
  await prisma.vivienda.delete({ where: { id } });
  revalidatePath(`/admin/${v.comunidadId}/censo`);
}

export async function aprobarMiembroAction(formData: FormData) {
  const id = String(formData.get('id'));
  const m = await prisma.miembroComunidad.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(m.comunidadId);
  await prisma.miembroComunidad.update({ where: { id }, data: { aprobado: true } });
  await notify(m.usuarioId, '✅ Acceso aprobado', 'El administrador ha aprobado tu acceso a la comunidad', '/dashboard');
  revalidatePath(`/admin/${m.comunidadId}/censo`);
}

export async function rechazarMiembroAction(formData: FormData) {
  const id = String(formData.get('id'));
  const m = await prisma.miembroComunidad.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(m.comunidadId);
  await prisma.miembroComunidad.delete({ where: { id } });
  revalidatePath(`/admin/${m.comunidadId}/censo`);
}

// ─────────────────────────────────────────────────────────
// COMUNICACIONES — circulares en tablón
// ─────────────────────────────────────────────────────────

export async function enviarCircularAction(formData: FormData) {
  const comunidadId = String(formData.get('comunidadId'));
  const titulo = String(formData.get('titulo'));
  const contenido = String(formData.get('contenido'));
  const importante = formData.get('importante') === 'true' || formData.get('importante') === 'on';
  if (!titulo.trim() || !contenido.trim()) throw new Error('Faltan campos');
  const u = await requireAdminComunidad(comunidadId);
  await prisma.tablonAviso.create({
    data: { comunidadId, autorId: u.id, titulo, contenido, importante },
  });
  const miembros = await prisma.miembroComunidad.findMany({
    where: { comunidadId, aprobado: true },
    select: { usuarioId: true },
  });
  for (const m of miembros) {
    await notify(m.usuarioId, `📢 ${titulo}`, contenido.slice(0, 120), '/tablon');
  }
  revalidatePath(`/admin/${comunidadId}/comunicaciones`);
}

export async function editarAvisoAction(formData: FormData) {
  const id = String(formData.get('id'));
  const aviso = await prisma.tablonAviso.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(aviso.comunidadId);
  await prisma.tablonAviso.update({
    where: { id },
    data: {
      titulo: String(formData.get('titulo') || aviso.titulo),
      contenido: String(formData.get('contenido') || aviso.contenido),
      importante: formData.get('importante') === 'true' || formData.get('importante') === 'on',
    },
  });
  revalidatePath(`/admin/${aviso.comunidadId}/comunicaciones`);
}

export async function eliminarAvisoAction(formData: FormData) {
  const id = String(formData.get('id'));
  const aviso = await prisma.tablonAviso.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(aviso.comunidadId);
  await prisma.tablonAviso.delete({ where: { id } });
  revalidatePath(`/admin/${aviso.comunidadId}/comunicaciones`);
}

// ─────────────────────────────────────────────────────────
// MENSAJES DIRECTOS admin <-> presidente / vecino
// ─────────────────────────────────────────────────────────

export async function enviarMensajeAdminAction(formData: FormData) {
  const comunidadId = String(formData.get('comunidadId'));
  const usuarioId = String(formData.get('usuarioId'));
  const asunto = (formData.get('asunto') as string) || null;
  const contenido = String(formData.get('contenido'));
  if (!contenido.trim()) throw new Error('Mensaje vacío');
  const u = await requireAdminComunidad(comunidadId);
  const miembro = await prisma.miembroComunidad.findFirst({
    where: { comunidadId, usuarioId, aprobado: true },
  });
  if (!miembro) throw new Error('Usuario no pertenece a la comunidad');
  await prisma.mensajeAdmin.create({
    data: { comunidadId, adminId: u.id, usuarioId, remitente: 'ADMIN', asunto, contenido },
  });
  await notify(usuarioId, '✉️ Mensaje del administrador', asunto || contenido.slice(0, 80), '/mensajes-admin');
  revalidatePath(`/admin/mensajes`);
  revalidatePath(`/admin/mensajes/${comunidadId}/${usuarioId}`);
}

export async function enviarMensajeBroadcastPresidentesAction(formData: FormData) {
  const u = await requireAdminUser();
  const asunto = (formData.get('asunto') as string) || null;
  const contenido = String(formData.get('contenido'));
  if (!contenido.trim()) throw new Error('Mensaje vacío');
  const asignaciones = await prisma.adminComunidad.findMany({
    where: { adminId: u.id, activo: true },
    select: { comunidadId: true },
  });
  const comIds = asignaciones.map((a) => a.comunidadId);
  const presidentes = await prisma.miembroComunidad.findMany({
    where: { comunidadId: { in: comIds }, rol: 'PRESIDENTE', aprobado: true },
    select: { usuarioId: true, comunidadId: true },
  });
  for (const p of presidentes) {
    await prisma.mensajeAdmin.create({
      data: { comunidadId: p.comunidadId, adminId: u.id, usuarioId: p.usuarioId, remitente: 'ADMIN', asunto, contenido },
    });
    await notify(p.usuarioId, `✉️ ${asunto || 'Mensaje del administrador'}`, contenido.slice(0, 100), '/mensajes-admin');
  }
  revalidatePath('/admin/mensajes');
}

export async function marcarMensajeLeidoAction(formData: FormData) {
  const id = String(formData.get('id'));
  const u = await requireAdminUser();
  const msg = await prisma.mensajeAdmin.findUniqueOrThrow({ where: { id } });
  if (msg.adminId !== u.id && u.rolGlobal !== 'SUPERADMIN') throw new Error('No autorizado');
  await prisma.mensajeAdmin.update({ where: { id }, data: { leido: true } });
  revalidatePath('/admin/mensajes');
}

// ─────────────────────────────────────────────────────────
// FINANZAS — movimientos y cuotas
// ─────────────────────────────────────────────────────────

const MovimientoSchema = z.object({
  comunidadId: z.string().min(1),
  tipo: z.enum(['INGRESO', 'GASTO']),
  concepto: z.string().min(1),
  importe: z.coerce.number().positive(),
  fecha: z.coerce.date(),
});

export async function registrarMovimientoAction(formData: FormData) {
  const data = MovimientoSchema.parse({
    comunidadId: formData.get('comunidadId'),
    tipo: formData.get('tipo'),
    concepto: formData.get('concepto'),
    importe: formData.get('importe'),
    fecha: formData.get('fecha'),
  });
  const u = await requireAdminComunidad(data.comunidadId);
  let cuenta = await prisma.cuentaComunidad.findUnique({ where: { comunidadId: data.comunidadId } });
  if (!cuenta) {
    cuenta = await prisma.cuentaComunidad.create({
      data: { comunidadId: data.comunidadId, saldoInicial: 0 },
    });
  }
  await prisma.movimiento.create({
    data: {
      cuentaId: cuenta.id,
      registradoPorId: u.id,
      tipo: data.tipo,
      concepto: data.concepto,
      importe: data.importe,
      fecha: data.fecha,
    },
  });
  revalidatePath(`/admin/${data.comunidadId}/finanzas`);
}

export async function editarMovimientoAction(formData: FormData) {
  const id = String(formData.get('id'));
  const mov = await prisma.movimiento.findUniqueOrThrow({
    where: { id },
    include: { cuenta: true },
  });
  await requireAdminComunidad(mov.cuenta.comunidadId);
  await prisma.movimiento.update({
    where: { id },
    data: {
      tipo: String(formData.get('tipo') || mov.tipo),
      concepto: String(formData.get('concepto') || mov.concepto),
      importe: Number(formData.get('importe') ?? mov.importe),
      fecha: formData.get('fecha') ? new Date(String(formData.get('fecha'))) : mov.fecha,
    },
  });
  revalidatePath(`/admin/${mov.cuenta.comunidadId}/finanzas`);
}

export async function eliminarMovimientoAction(formData: FormData) {
  const id = String(formData.get('id'));
  const mov = await prisma.movimiento.findUniqueOrThrow({
    where: { id },
    include: { cuenta: true },
  });
  await requireAdminComunidad(mov.cuenta.comunidadId);
  await prisma.movimiento.delete({ where: { id } });
  revalidatePath(`/admin/${mov.cuenta.comunidadId}/finanzas`);
}

export async function marcarCuotaPagadaAction(formData: FormData) {
  const cuotaId = String(formData.get('cuotaId'));
  const cuota = await prisma.cuota.findUniqueOrThrow({ where: { id: cuotaId } });
  await requireAdminComunidad(cuota.comunidadId);
  await prisma.cuota.update({
    where: { id: cuotaId },
    data: { estado: 'PAGADA', pagadaAt: new Date() },
  });
  revalidatePath(`/admin/${cuota.comunidadId}/finanzas`);
}

export async function condonarCuotaAction(formData: FormData) {
  const cuotaId = String(formData.get('cuotaId'));
  const cuota = await prisma.cuota.findUniqueOrThrow({ where: { id: cuotaId } });
  await requireAdminComunidad(cuota.comunidadId);
  await prisma.cuota.update({ where: { id: cuotaId }, data: { estado: 'CONDONADA' } });
  revalidatePath(`/admin/${cuota.comunidadId}/finanzas`);
}

// ─────────────────────────────────────────────────────────
// JUNTAS / REUNIONES
// ─────────────────────────────────────────────────────────

export async function convocarJuntaAction(formData: FormData) {
  const comunidadId = String(formData.get('comunidadId'));
  const titulo = String(formData.get('titulo'));
  const tipo = String(formData.get('tipo') || 'ORDINARIA');
  const fechaInicio = new Date(String(formData.get('fechaInicio')));
  const fechaFin = new Date(String(formData.get('fechaFin')));
  const lugar = String(formData.get('lugar'));
  const ordenDelDia = String(formData.get('ordenDelDia'));

  if (!titulo || !lugar || !ordenDelDia || isNaN(fechaInicio.getTime()) || isNaN(fechaFin.getTime())) {
    throw new Error('Faltan campos obligatorios');
  }

  await requireAdminComunidad(comunidadId);

  await prisma.reunion.create({
    data: {
      comunidadId, titulo, tipo, fechaInicio, fechaFin, lugar, ordenDelDia,
      convocada: true, convocadaAt: new Date(),
    },
  });

  const miembros = await prisma.miembroComunidad.findMany({
    where: { comunidadId, aprobado: true },
    select: { usuarioId: true },
  });
  for (const m of miembros) {
    await notify(m.usuarioId, `🏛️ Convocatoria: ${titulo}`, `${fechaInicio.toLocaleDateString('es-ES')} en ${lugar}`, '/calendario');
  }

  revalidatePath(`/admin/${comunidadId}/juntas`);
}

export async function editarReunionAction(formData: FormData) {
  const id = String(formData.get('id'));
  const r = await prisma.reunion.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(r.comunidadId);
  await prisma.reunion.update({
    where: { id },
    data: {
      titulo: String(formData.get('titulo') || r.titulo),
      tipo: String(formData.get('tipo') || r.tipo),
      fechaInicio: formData.get('fechaInicio') ? new Date(String(formData.get('fechaInicio'))) : r.fechaInicio,
      fechaFin: formData.get('fechaFin') ? new Date(String(formData.get('fechaFin'))) : r.fechaFin,
      lugar: String(formData.get('lugar') || r.lugar),
      ordenDelDia: String(formData.get('ordenDelDia') || r.ordenDelDia),
    },
  });
  const miembros = await prisma.miembroComunidad.findMany({
    where: { comunidadId: r.comunidadId, aprobado: true },
    select: { usuarioId: true },
  });
  for (const m of miembros) {
    await notify(m.usuarioId, `📝 Reunión modificada`, `Cambios en "${r.titulo}"`, '/calendario');
  }
  revalidatePath(`/admin/${r.comunidadId}/juntas`);
}

export async function cancelarReunionAction(formData: FormData) {
  const id = String(formData.get('id'));
  const motivo = (formData.get('motivo') as string) || null;
  const r = await prisma.reunion.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(r.comunidadId);
  await prisma.reunion.update({
    where: { id },
    data: { cancelada: true, motivoCancelacion: motivo },
  });
  const miembros = await prisma.miembroComunidad.findMany({
    where: { comunidadId: r.comunidadId, aprobado: true },
    select: { usuarioId: true },
  });
  for (const m of miembros) {
    await notify(m.usuarioId, `❌ Reunión cancelada`, `"${r.titulo}" — ${motivo || 'sin motivo indicado'}`, '/calendario');
  }
  revalidatePath(`/admin/${r.comunidadId}/juntas`);
}

export async function eliminarReunionAction(formData: FormData) {
  const id = String(formData.get('id'));
  const r = await prisma.reunion.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(r.comunidadId);
  await prisma.reunion.delete({ where: { id } });
  revalidatePath(`/admin/${r.comunidadId}/juntas`);
}

// ─────────────────────────────────────────────────────────
// DOCUMENTOS — subida desde admin
// ─────────────────────────────────────────────────────────

export async function subirDocumentoAdminAction(formData: FormData) {
  const comunidadId = String(formData.get('comunidadId'));
  const titulo = String(formData.get('titulo'));
  const categoria = String(formData.get('categoria') || 'OTROS');
  if (!['ACTA', 'ESTATUTOS', 'CONTRATO', 'SEGURO', 'OTROS'].includes(categoria)) {
    throw new Error('Categoría inválida');
  }
  const file = formData.get('archivo');
  if (!(file instanceof File) || file.size === 0) throw new Error('Archivo requerido');
  if (file.size > MAX_BYTES) throw new Error('Archivo demasiado grande (máx. 10 MB)');
  if (!ALLOWED.has(file.type)) throw new Error(`Tipo no permitido: ${file.type}`);

  const u = await requireAdminComunidad(comunidadId);

  const ext = path.extname(file.name).toLowerCase().replace(/[^.\w-]/g, '') || '';
  const safeName = crypto.randomBytes(12).toString('hex') + ext;
  const dir = path.join(process.cwd(), 'public', 'uploads', comunidadId);
  await fs.mkdir(dir, { recursive: true });
  const fullPath = path.join(dir, safeName);
  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, buf);

  await prisma.documento.create({
    data: {
      comunidadId,
      subidoPorId: u.id,
      titulo,
      categoria,
      filename: file.name,
      mimeType: file.type,
      size: file.size,
      storedPath: `/uploads/${comunidadId}/${safeName}`,
    },
  });
  revalidatePath(`/admin/${comunidadId}/documentos`);
}

export async function eliminarDocumentoAdminAction(formData: FormData) {
  const id = String(formData.get('id'));
  const doc = await prisma.documento.findUniqueOrThrow({ where: { id } });
  await requireAdminComunidad(doc.comunidadId);
  await prisma.documento.delete({ where: { id } });
  try {
    await fs.unlink(path.join(process.cwd(), 'public', doc.storedPath));
  } catch { /* ignorar */ }
  revalidatePath(`/admin/${doc.comunidadId}/documentos`);
}

// ─────────────────────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────────────────────

export async function logoutAction() {
  await signOut({ redirectTo: '/' });
}
