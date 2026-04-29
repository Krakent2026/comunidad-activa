'use server';

import { prisma } from '@/lib/prisma';
import {
  requireUser, getActiveMembership, isJunta, isPresidenteOTesorero,
} from '@/lib/permissions';
import { notifyComunidad, notifyMany } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

async function ensureFinanzas() {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  if (!isPresidenteOTesorero(m.rol)) throw new Error('Solo presidente o tesorero');
  return { u, m };
}

// ---- Movimientos de cuenta ----
const MovSchema = z.object({
  tipo: z.enum(['INGRESO', 'GASTO']),
  concepto: z.string().min(2),
  importe: z.coerce.number().positive(),
  fecha: z.string().min(1),
});

export async function registrarMovimientoAction(formData: FormData) {
  const { u, m } = await ensureFinanzas();
  const d = MovSchema.parse(Object.fromEntries(formData));
  const cuenta = await prisma.cuentaComunidad.findUnique({ where: { comunidadId: m.comunidadId } });
  if (!cuenta) throw new Error('Cuenta no inicializada');
  await prisma.movimiento.create({
    data: {
      cuentaId: cuenta.id,
      registradoPorId: u.id,
      tipo: d.tipo,
      concepto: d.concepto,
      importe: d.importe,
      fecha: new Date(d.fecha),
    },
  });
  revalidatePath('/finanzas');
}

const SaldoInicialSchema = z.object({ saldoInicial: z.coerce.number() });

export async function setSaldoInicialAction(formData: FormData) {
  const { m } = await ensureFinanzas();
  const { saldoInicial } = SaldoInicialSchema.parse(Object.fromEntries(formData));
  await prisma.cuentaComunidad.update({
    where: { comunidadId: m.comunidadId },
    data: { saldoInicial },
  });
  revalidatePath('/finanzas');
}

// ---- Cuotas ordinarias (emisión por vivienda según coeficiente) ----
const CuotaOrdSchema = z.object({
  concepto: z.string().min(2),
  importeBase: z.coerce.number().positive(), // total a repartir
  fechaEmision: z.string().min(1),
  fechaVencimiento: z.string().min(1),
  modo: z.enum(['POR_COEFICIENTE', 'POR_PARTES_IGUALES']).default('POR_COEFICIENTE'),
});

export async function emitirCuotaOrdinariaAction(formData: FormData) {
  const { m } = await ensureFinanzas();
  const d = CuotaOrdSchema.parse(Object.fromEntries(formData));
  const viviendas = await prisma.vivienda.findMany({ where: { comunidadId: m.comunidadId } });
  if (viviendas.length === 0) throw new Error('No hay viviendas');
  const totalCoef = viviendas.reduce((a, v) => a + v.coeficiente, 0) || 1;
  const fechaEmision = new Date(d.fechaEmision);
  const fechaVencimiento = new Date(d.fechaVencimiento);

  const data = viviendas.map((v) => {
    const importe = d.modo === 'POR_COEFICIENTE'
      ? Math.round((d.importeBase * (v.coeficiente / totalCoef)) * 100) / 100
      : Math.round((d.importeBase / viviendas.length) * 100) / 100;
    return {
      comunidadId: m.comunidadId,
      viviendaId: v.id,
      origen: 'ORDINARIA',
      concepto: d.concepto,
      importe,
      fechaEmision,
      fechaVencimiento,
      estado: 'PENDIENTE',
    };
  });
  await prisma.cuota.createMany({ data });

  // Notificar a propietarios afectados
  const miembros = await prisma.miembroComunidad.findMany({
    where: {
      comunidadId: m.comunidadId,
      aprobado: true,
      viviendaId: { in: viviendas.map((v) => v.id) },
    },
    select: { usuarioId: true },
  });
  await notifyMany(miembros.map((mm) => mm.usuarioId),
    '💶 Nueva cuota emitida', `${d.concepto} — vence ${fechaVencimiento.toLocaleDateString('es-ES')}`,
    '/finanzas');
  revalidatePath('/finanzas');
}

// ---- Derramas extraordinarias ----
const DerramaSchema = z.object({
  titulo: z.string().min(2),
  descripcion: z.string().optional(),
  importeTotal: z.coerce.number().positive(),
  numPagos: z.coerce.number().int().min(1).max(36).default(1),
  primerVencimiento: z.string().min(1),
  aprobadaEnActa: z.string().optional(),
});

export async function crearDerramaAction(formData: FormData) {
  const { m } = await ensureFinanzas();
  const d = DerramaSchema.parse(Object.fromEntries(formData));
  const viviendas = await prisma.vivienda.findMany({ where: { comunidadId: m.comunidadId } });
  if (viviendas.length === 0) throw new Error('No hay viviendas');
  const totalCoef = viviendas.reduce((a, v) => a + v.coeficiente, 0) || 1;
  const primer = new Date(d.primerVencimiento);

  const derrama = await prisma.derrama.create({
    data: {
      comunidadId: m.comunidadId,
      titulo: d.titulo,
      descripcion: d.descripcion,
      importeTotal: d.importeTotal,
      numPagos: d.numPagos,
      primerVencimiento: primer,
      aprobadaEnActa: d.aprobadaEnActa,
    },
  });

  // Generar cuotas: por vivienda × numPagos
  const cuotaPorPago = (importeViv: number) =>
    Math.round((importeViv / d.numPagos) * 100) / 100;

  const cuotasData: Array<Parameters<typeof prisma.cuota.create>[0]['data']> = [];
  for (const v of viviendas) {
    const importeViv = d.importeTotal * (v.coeficiente / totalCoef);
    const importePago = cuotaPorPago(importeViv);
    for (let i = 0; i < d.numPagos; i++) {
      const venc = new Date(primer);
      venc.setMonth(venc.getMonth() + i);
      cuotasData.push({
        comunidadId: m.comunidadId,
        viviendaId: v.id,
        derramaId: derrama.id,
        origen: 'DERRAMA',
        concepto: `${d.titulo} (${i + 1}/${d.numPagos})`,
        importe: importePago,
        fechaEmision: new Date(),
        fechaVencimiento: venc,
        estado: 'PENDIENTE',
      });
    }
  }
  // createMany no acepta el shape directamente con tipos así; usar create en lote:
  await prisma.$transaction(cuotasData.map((c) => prisma.cuota.create({ data: c })));

  await notifyComunidad(m.comunidadId, '🏗️ Nueva derrama aprobada',
    `${d.titulo}: ${d.importeTotal.toFixed(2)}€ en ${d.numPagos} pago(s).`,
    '/finanzas');
  revalidatePath('/finanzas');
}

// ---- Marcar cuota como pagada (genera movimiento de ingreso) ----
export async function marcarCuotaPagadaAction(formData: FormData) {
  const { u, m } = await ensureFinanzas();
  const id = String(formData.get('id'));
  const c = await prisma.cuota.findUnique({ where: { id } });
  if (!c || c.comunidadId !== m.comunidadId) throw new Error('No encontrada');
  if (c.estado === 'PAGADA') return;

  const cuenta = await prisma.cuentaComunidad.findUnique({ where: { comunidadId: m.comunidadId } });
  if (!cuenta) throw new Error('Cuenta no inicializada');

  await prisma.$transaction([
    prisma.cuota.update({ where: { id }, data: { estado: 'PAGADA', pagadaAt: new Date() } }),
    prisma.movimiento.create({
      data: {
        cuentaId: cuenta.id,
        registradoPorId: u.id,
        tipo: 'INGRESO',
        concepto: `Cuota: ${c.concepto}`,
        importe: c.importe,
        fecha: new Date(),
        cuotaId: c.id,
      },
    }),
  ]);
  revalidatePath('/finanzas');
}
