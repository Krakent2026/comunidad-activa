'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isPresidenteOTesorero } from '@/lib/permissions';
import { notify, notifyComunidad } from '@/lib/notify';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

/** Envía recordatorios de pago a viviendas con cuotas vencidas. */
export async function recordarMorososAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isPresidenteOTesorero(m.rol)) throw new Error('Sin permisos');

  const vencidas = await prisma.cuota.findMany({
    where: {
      comunidadId: m.comunidadId,
      estado: { in: ['PENDIENTE', 'VENCIDA'] },
      fechaVencimiento: { lt: new Date() },
    },
    include: { vivienda: { include: { miembros: { include: { usuario: true } } } } },
  });

  // Marca como VENCIDA
  await prisma.cuota.updateMany({
    where: { id: { in: vencidas.map((c) => c.id) } },
    data: { estado: 'VENCIDA' },
  });

  // Notifica a propietarios de cada vivienda con cuotas vencidas
  const porVivienda = new Map<string, typeof vencidas>();
  for (const c of vencidas) {
    if (!porVivienda.has(c.viviendaId)) porVivienda.set(c.viviendaId, []);
    porVivienda.get(c.viviendaId)!.push(c);
  }
  for (const [, cuotas] of porVivienda) {
    const total = cuotas.reduce((s, c) => s + c.importe, 0);
    const propietarios = cuotas[0].vivienda.miembros.filter((mm) => mm.rol === 'PROPIETARIO' && mm.aprobado);
    for (const p of propietarios) {
      await notify(p.usuarioId, '⚠️ Recordatorio de pago',
        `Tienes ${cuotas.length} cuota(s) vencida(s) por un total de ${total.toFixed(2)}€. Por favor regulariza tu situación.`,
        '/finanzas');
    }
  }
  revalidatePath('/finanzas/morosidad');
}

/** Condona una cuota (solo presidente). */
const CondonarSchema = z.object({ cuotaId: z.string() });
export async function condonarCuotaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || m.rol !== 'PRESIDENTE') throw new Error('Solo el presidente puede condonar');
  const d = CondonarSchema.parse(Object.fromEntries(formData));
  const c = await prisma.cuota.findUnique({ where: { id: d.cuotaId } });
  if (!c || c.comunidadId !== m.comunidadId) throw new Error('No encontrada');
  await prisma.cuota.update({ where: { id: c.id }, data: { estado: 'CONDONADA' } });
  revalidatePath('/finanzas/morosidad');
}

// =================== Conexión bancaria PSD2 (mock) ===================

const ConectarBancoSchema = z.object({
  banco: z.string().min(2),
  iban: z.string().min(20),
});

export async function conectarBancoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isPresidenteOTesorero(m.rol)) throw new Error('Sin permisos');
  const d = ConectarBancoSchema.parse(Object.fromEntries(formData));
  const masked = d.iban.slice(0, 4) + ' **** **** ** **** **' + d.iban.slice(-2);
  await prisma.conexionBancaria.create({
    data: { comunidadId: m.comunidadId, banco: d.banco, ibanEnmascarado: masked, estado: 'ACTIVA', ultimaSync: new Date() },
  });
  revalidatePath('/finanzas/banca');
}

/** Sincroniza movimientos del banco (simulación: genera 3 movimientos demo) */
export async function sincronizarBancoAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isPresidenteOTesorero(m.rol)) throw new Error('Sin permisos');
  const conexionId = String(formData.get('conexionId'));
  const c = await prisma.conexionBancaria.findUnique({ where: { id: conexionId } });
  if (!c || c.comunidadId !== m.comunidadId) throw new Error('No encontrada');

  const cuenta = await prisma.cuentaComunidad.findUnique({ where: { comunidadId: m.comunidadId } });
  if (!cuenta) throw new Error('Sin cuenta de comunidad');

  // Simulación PSD2: importa 3 movimientos demo aleatorios
  const demo = [
    { tipo: 'INGRESO', concepto: '[Sync banco] Cuota 1ºA mayo', importe: 75 },
    { tipo: 'INGRESO', concepto: '[Sync banco] Cuota 1ºB mayo', importe: 75 },
    { tipo: 'GASTO', concepto: '[Sync banco] Recibo electricidad', importe: 142.50 },
  ];
  await prisma.movimiento.createMany({
    data: demo.map((d) => ({
      cuentaId: cuenta.id,
      registradoPorId: u.id,
      tipo: d.tipo,
      concepto: d.concepto,
      importe: d.importe,
      fecha: new Date(),
    })),
  });
  await prisma.conexionBancaria.update({
    where: { id: c.id },
    data: { ultimaSync: new Date() },
  });
  revalidatePath('/finanzas');
  revalidatePath('/finanzas/banca');
}

// =================== Reservas zonas comunes ===================

const ZonaSchema = z.object({
  nombre: z.string().min(2),
  descripcion: z.string().optional(),
  horaApertura: z.string().default('08:00'),
  horaCierre: z.string().default('22:00'),
  personasMin: z.coerce.number().int().min(1).default(1),
  personasMax: z.coerce.number().int().min(1).default(10),
});

export async function crearZonaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || m.rol !== 'PRESIDENTE') throw new Error('Solo el presidente');
  const d = ZonaSchema.parse(Object.fromEntries(formData));
  if (d.personasMax < d.personasMin) {
    throw new Error('El número máximo de personas debe ser ≥ al mínimo');
  }
  await prisma.zonaComun.create({
    data: { ...d, capacidad: 1, duracionMin: 60, comunidadId: m.comunidadId },
  });
  revalidatePath('/reservas');
}

const EditarZonaSchema = ZonaSchema.extend({ zonaId: z.string().min(1) });
export async function editarZonaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || m.rol !== 'PRESIDENTE') throw new Error('Solo el presidente');
  const d = EditarZonaSchema.parse(Object.fromEntries(formData));
  const z = await prisma.zonaComun.findUnique({ where: { id: d.zonaId } });
  if (!z || z.comunidadId !== m.comunidadId) throw new Error('Zona no encontrada');
  if (d.personasMax < d.personasMin) {
    throw new Error('El número máximo de personas debe ser ≥ al mínimo');
  }
  const { zonaId, ...rest } = d;
  await prisma.zonaComun.update({ where: { id: zonaId }, data: rest });
  revalidatePath('/reservas');
}

export async function eliminarZonaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || m.rol !== 'PRESIDENTE') throw new Error('Solo el presidente');
  const zonaId = String(formData.get('zonaId') ?? '');
  const z = await prisma.zonaComun.findUnique({ where: { id: zonaId } });
  if (!z || z.comunidadId !== m.comunidadId) throw new Error('Zona no encontrada');
  await prisma.zonaComun.delete({ where: { id: zonaId } });
  revalidatePath('/reservas');
}

const ReservarSchema = z.object({
  zonaId: z.string().min(1),
  inicio: z.string().min(1),
  fin: z.string().min(1),
  personas: z.coerce.number().int().min(1).default(1),
});

async function validarRangoReserva(opts: {
  zonaId: string;
  comunidadId: string;
  inicio: Date;
  fin: Date;
  personas: number;
  excluirReservaId?: string;
}): Promise<{ ok: true } | { ok: false; redirect: string }> {
  const zona = await prisma.zonaComun.findUnique({ where: { id: opts.zonaId } });
  if (!zona || zona.comunidadId !== opts.comunidadId || !zona.activa) {
    return { ok: false, redirect: '/reservas?error=zona-no-disponible' };
  }
  const { inicio: ini, fin } = opts;
  if (isNaN(ini.getTime()) || isNaN(fin.getTime()) || fin <= ini) {
    return { ok: false, redirect: `/reservas?error=rango-invalido&zonaId=${zona.id}` };
  }
  if (ini.getTime() < Date.now() - 60_000) {
    return { ok: false, redirect: `/reservas?error=pasado&zonaId=${zona.id}` };
  }
  const [oh, om] = zona.horaApertura.split(':').map(Number);
  const [ch, cm] = zona.horaCierre.split(':').map(Number);
  const iniMin = ini.getHours() * 60 + ini.getMinutes();
  const finMin = fin.getHours() * 60 + fin.getMinutes();
  const openMin = oh * 60 + om;
  const closeMin = ch * 60 + cm;
  if (iniMin < openMin || finMin > closeMin || ymd(ini) !== ymd(fin)) {
    return {
      ok: false,
      redirect: `/reservas?error=fuera-horario&zonaId=${zona.id}&apertura=${zona.horaApertura}&cierre=${zona.horaCierre}`,
    };
  }
  if (opts.personas < zona.personasMin || opts.personas > zona.personasMax) {
    return {
      ok: false,
      redirect: `/reservas?error=personas&zonaId=${zona.id}&min=${zona.personasMin}&max=${zona.personasMax}`,
    };
  }
  const solape = await prisma.reserva.count({
    where: {
      zonaId: zona.id,
      estado: 'CONFIRMADA',
      ...(opts.excluirReservaId ? { id: { not: opts.excluirReservaId } } : {}),
      OR: [{ inicio: { lt: fin }, fin: { gt: ini } }],
    },
  });
  if (solape > 0) {
    return { ok: false, redirect: `/reservas?error=ocupado&zonaId=${zona.id}` };
  }
  return { ok: true };
}

export async function reservarAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) redirect('/reservas?error=sin-comunidad');
  const d = ReservarSchema.parse(Object.fromEntries(formData));
  const ini = new Date(d.inicio);
  const fin = new Date(d.fin);
  const r = await validarRangoReserva({
    zonaId: d.zonaId,
    comunidadId: m.comunidadId,
    inicio: ini,
    fin,
    personas: d.personas,
  });
  if (!r.ok) redirect(r.redirect);
  await prisma.reserva.create({
    data: { zonaId: d.zonaId, usuarioId: u.id, inicio: ini, fin, personas: d.personas },
  });
  redirect(`/reservas?ok=1&zonaId=${d.zonaId}`);
}

const ModificarReservaSchema = z.object({
  reservaId: z.string().min(1),
  inicio: z.string().min(1),
  fin: z.string().min(1),
  personas: z.coerce.number().int().min(1).default(1),
});

export async function modificarReservaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) redirect('/reservas?error=sin-comunidad');
  const d = ModificarReservaSchema.parse(Object.fromEntries(formData));
  const r = await prisma.reserva.findUnique({ where: { id: d.reservaId }, include: { zona: true } });
  if (!r || r.zona.comunidadId !== m.comunidadId) redirect('/reservas?error=no-encontrada');
  if (r.usuarioId !== u.id && m.rol !== 'PRESIDENTE') {
    redirect('/reservas?error=sin-permisos');
  }
  const ini = new Date(d.inicio);
  const fin = new Date(d.fin);
  const v = await validarRangoReserva({
    zonaId: r.zonaId,
    comunidadId: m.comunidadId,
    inicio: ini,
    fin,
    personas: d.personas,
    excluirReservaId: r.id,
  });
  if (!v.ok) redirect(v.redirect);
  await prisma.reserva.update({
    where: { id: r.id },
    data: { inicio: ini, fin, personas: d.personas },
  });
  redirect(`/reservas?ok=mod&zonaId=${r.zonaId}`);
}

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const CancelarReservaSchema = z.object({
  reservaId: z.string(),
  motivo: z.string().optional(),
});
export async function cancelarReservaAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m) throw new Error('Sin comunidad');
  const d = CancelarReservaSchema.parse(Object.fromEntries(formData));
  const r = await prisma.reserva.findUnique({
    where: { id: d.reservaId },
    include: { zona: true, usuario: true },
  });
  if (!r || r.zona.comunidadId !== m.comunidadId) throw new Error('No encontrada');
  const esDueño = r.usuarioId === u.id;
  if (!esDueño && m.rol !== 'PRESIDENTE') throw new Error('Sin permisos');
  await prisma.reserva.update({ where: { id: r.id }, data: { estado: 'CANCELADA' } });

  // Si la cancela el presidente y NO es su propia reserva → avisar al usuario
  if (!esDueño && m.rol === 'PRESIDENTE') {
    const fecha = new Date(r.inicio).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
    const motivo = (d.motivo ?? '').trim();
    const mensajeChat =
      `Hola ${r.usuario.nombre}, el presidente ha cancelado tu reserva de "${r.zona.nombre}" del ${fecha}.` +
      (motivo ? `\nMotivo: ${motivo}` : '') +
      `\nDisculpa las molestias.`;

    // Notificación en la campana
    await notify(
      r.usuarioId,
      '🚫 Reserva cancelada por el presidente',
      `Tu reserva de "${r.zona.nombre}" del ${fecha} ha sido cancelada${motivo ? ' — ' + motivo : ''}.`,
      '/reservas',
    );

    // Buscar/crear conversación 1-a-1 entre presidente y usuario
    let conv = await prisma.conversacion.findFirst({
      where: {
        comunidadId: m.comunidadId,
        esGrupo: false,
        AND: [
          { participantes: { some: { usuarioId: u.id } } },
          { participantes: { some: { usuarioId: r.usuarioId } } },
        ],
      },
      include: { participantes: true },
    });
    if (!conv) {
      conv = await prisma.conversacion.create({
        data: {
          comunidadId: m.comunidadId,
          esGrupo: false,
          participantes: { create: [{ usuarioId: u.id }, { usuarioId: r.usuarioId }] },
        },
        include: { participantes: true },
      });
    }
    await prisma.mensaje.create({
      data: { conversacionId: conv.id, autorId: u.id, contenido: mensajeChat },
    });
  }

  revalidatePath('/reservas');
  revalidatePath('/chat');
}

/** Exporta movimientos a CSV (formato compatible ContaPlus / TPL) */
export async function exportarMovimientosCSV(comunidadId: string): Promise<string> {
  const cuenta = await prisma.cuentaComunidad.findUnique({
    where: { comunidadId },
    include: { movimientos: { orderBy: { fecha: 'desc' } } },
  });
  if (!cuenta) return '';
  const cabecera = 'Fecha;Tipo;Concepto;Importe\n';
  const filas = cuenta.movimientos.map((m) =>
    `${new Date(m.fecha).toISOString().slice(0, 10)};${m.tipo};${m.concepto.replace(/;/g, ',')};${m.tipo === 'GASTO' ? '-' : ''}${m.importe.toFixed(2)}`
  ).join('\n');
  return cabecera + filas;
}

export async function _placeholder() {} // mantener para evitar tree-shake si no usado
