'use server';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/permissions';
import { notifyJunta } from '@/lib/notify';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const CrearComunidadSchema = z.object({
  nombre: z.string().min(2),
  cif: z.string().optional(),
  direccion: z.string().min(3),
  numero: z.string().optional(),
  ciudad: z.string().min(2),
  provincia: z.string().min(2),
  pais: z.string().min(2).default('España'),
  cp: z.string().min(4).max(10),
  vivienda: z.string().min(1),
  coeficiente: z.coerce.number().min(0).max(100).default(1),
});

export async function crearComunidadAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const parsed = CrearComunidadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    redirect('/onboarding?error=' + encodeURIComponent(parsed.error.errors[0].message));
  }
  const d = parsed.data;
  const com = await prisma.comunidad.create({
    data: {
      nombre: d.nombre,
      cif: d.cif,
      direccion: d.direccion,
      numero: d.numero,
      ciudad: d.ciudad,
      provincia: d.provincia,
      pais: d.pais,
      cp: d.cp,
      cuenta: { create: { saldoInicial: 0 } },
      viviendas: {
        create: {
          identificador: d.vivienda,
          coeficiente: d.coeficiente,
        },
      },
    },
    include: { viviendas: true },
  });
  await prisma.miembroComunidad.create({
    data: {
      usuarioId: u.id,
      comunidadId: com.id,
      viviendaId: com.viviendas[0].id,
      rol: 'PRESIDENTE', // quien crea la comunidad arranca como presidente
      aprobado: true,
    },
  });
  redirect('/dashboard');
}

const UnirseSchema = z.object({
  comunidadId: z.string().min(1),
  vivienda: z.string().min(1),
  rol: z.enum(['PROPIETARIO', 'INQUILINO']).default('PROPIETARIO'),
});

export async function solicitarUnionAction(formData: FormData): Promise<void> {
  const u = await requireUser();
  const parsed = UnirseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    redirect('/onboarding?error=' + encodeURIComponent(parsed.error.errors[0].message));
  }
  const { comunidadId, vivienda, rol } = parsed.data;

  const com = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!com) redirect('/onboarding?error=Comunidad+no+encontrada');

  // Crear o reusar vivienda
  let viv = await prisma.vivienda.findUnique({
    where: { comunidadId_identificador: { comunidadId, identificador: vivienda } },
  });
  if (!viv) {
    viv = await prisma.vivienda.create({
      data: { comunidadId, identificador: vivienda, coeficiente: 1 },
    });
  }

  const exists = await prisma.miembroComunidad.findUnique({
    where: { usuarioId_comunidadId: { usuarioId: u.id, comunidadId } },
  });
  if (exists) redirect('/onboarding?error=' + encodeURIComponent('Ya tienes una solicitud o membresía en esta comunidad'));

  await prisma.miembroComunidad.create({
    data: { usuarioId: u.id, comunidadId, viviendaId: viv.id, rol, aprobado: false },
  });
  await notifyJunta(
    comunidadId,
    'Nueva solicitud de acceso',
    `${u.name ?? u.email} solicita acceso a la vivienda ${vivienda}`,
    '/comunidad'
  );
  revalidatePath('/onboarding');
  redirect('/onboarding/pendiente');
}
