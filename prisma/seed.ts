import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding...');

  const hash = await bcrypt.hash('demo1234', 10);
  const presi = await prisma.usuario.upsert({
    where: { email: 'presi@demo.com' },
    update: {},
    create: { email: 'presi@demo.com', nombre: 'Ana Presidenta', telefono: '600000001', passwordHash: hash },
  });
  const tesorero = await prisma.usuario.upsert({
    where: { email: 'tesorero@demo.com' },
    update: {},
    create: { email: 'tesorero@demo.com', nombre: 'Luis Tesorero', telefono: '600000002', passwordHash: hash },
  });
  const vecina = await prisma.usuario.upsert({
    where: { email: 'vecina@demo.com' },
    update: {},
    create: { email: 'vecina@demo.com', nombre: 'María Vecina', telefono: '600000003', passwordHash: hash },
  });

  let com = await prisma.comunidad.findFirst({ where: { nombre: 'Residencial El Roble' } });
  if (!com) {
    com = await prisma.comunidad.create({
      data: {
        nombre: 'Residencial El Roble',
        cif: 'H12345678',
        direccion: 'C/ del Roble',
        numero: '12',
        ciudad: 'Madrid',
        provincia: 'Madrid',
        pais: 'España',
        cp: '28001',
        cuenta: { create: { saldoInicial: 5000 } },
        viviendas: {
          create: [
            { identificador: '1ºA', portal: 'A', planta: '1', coeficiente: 25 },
            { identificador: '1ºB', portal: 'A', planta: '1', coeficiente: 25 },
            { identificador: '2ºA', portal: 'A', planta: '2', coeficiente: 25 },
            { identificador: '2ºB', portal: 'A', planta: '2', coeficiente: 25 },
          ],
        },
        contactos: {
          create: [
            { nombre: 'Administración Pérez SL', rol: 'ADMINISTRADOR', telefono: '910000000', email: 'admin@perez.com' },
            { nombre: 'Ascensores Otis (24h)', rol: 'EMERGENCIA', telefono: '900100200' },
            { nombre: 'Conserje Pepe', rol: 'CONSERJE', telefono: '600999000' },
          ],
        },
      },
      include: { viviendas: true },
    });
  }
  const viviendas = await prisma.vivienda.findMany({ where: { comunidadId: com.id }, orderBy: { identificador: 'asc' } });

  await prisma.miembroComunidad.upsert({
    where: { usuarioId_comunidadId: { usuarioId: presi.id, comunidadId: com.id } },
    update: { rol: 'PRESIDENTE', aprobado: true, viviendaId: viviendas[0].id },
    create: { usuarioId: presi.id, comunidadId: com.id, viviendaId: viviendas[0].id, rol: 'PRESIDENTE', aprobado: true },
  });
  await prisma.miembroComunidad.upsert({
    where: { usuarioId_comunidadId: { usuarioId: tesorero.id, comunidadId: com.id } },
    update: { rol: 'TESORERO', aprobado: true, viviendaId: viviendas[1].id },
    create: { usuarioId: tesorero.id, comunidadId: com.id, viviendaId: viviendas[1].id, rol: 'TESORERO', aprobado: true },
  });
  await prisma.miembroComunidad.upsert({
    where: { usuarioId_comunidadId: { usuarioId: vecina.id, comunidadId: com.id } },
    update: { rol: 'PROPIETARIO', aprobado: true, viviendaId: viviendas[2].id },
    create: { usuarioId: vecina.id, comunidadId: com.id, viviendaId: viviendas[2].id, rol: 'PROPIETARIO', aprobado: true },
  });

  // Algunas incidencias y reuniones de muestra
  const yaIncs = await prisma.incidencia.count({ where: { comunidadId: com.id } });
  if (yaIncs === 0) {
    await prisma.incidencia.createMany({
      data: [
        { comunidadId: com.id, creadorId: vecina.id, categoria: 'ASCENSOR', titulo: 'Ascensor con ruido', descripcion: 'Hace un ruido extraño al subir.', estado: 'PENDIENTE' },
        { comunidadId: com.id, creadorId: vecina.id, categoria: 'JARDINERIA', titulo: 'Setos sin podar', descripcion: 'Los setos del portal A llevan meses sin podarse.', estado: 'APROBADA' },
      ],
    });
  }
  const yaReuniones = await prisma.reunion.count({ where: { comunidadId: com.id } });
  if (yaReuniones === 0) {
    const en7 = new Date(); en7.setDate(en7.getDate() + 7);
    const en7End = new Date(en7); en7End.setHours(en7.getHours() + 2);
    await prisma.reunion.create({
      data: {
        comunidadId: com.id,
        titulo: 'Junta ordinaria de mayo',
        tipo: 'ORDINARIA',
        fechaInicio: en7, fechaFin: en7End,
        lugar: 'Sala social',
        ordenDelDia: '1. Lectura del acta anterior\n2. Aprobación de cuentas\n3. Presupuesto pintura fachada\n4. Ruegos y preguntas',
      },
    });
  }

  // Algunas cuotas de muestra
  const yaCuotas = await prisma.cuota.count({ where: { comunidadId: com.id } });
  if (yaCuotas === 0) {
    const cuenta = await prisma.cuentaComunidad.findUniqueOrThrow({ where: { comunidadId: com.id } });
    const totalCoef = viviendas.reduce((a, v) => a + v.coeficiente, 0);
    const totalCuota = 400; // a repartir
    const ahora = new Date();
    const venc = new Date(ahora); venc.setDate(venc.getDate() + 15);
    for (const v of viviendas) {
      const importe = Math.round((totalCuota * (v.coeficiente / totalCoef)) * 100) / 100;
      await prisma.cuota.create({
        data: {
          comunidadId: com.id,
          viviendaId: v.id,
          origen: 'ORDINARIA',
          concepto: 'Cuota mensual',
          importe,
          fechaEmision: ahora,
          fechaVencimiento: venc,
          estado: 'PENDIENTE',
        },
      });
    }
    // Movimiento ejemplo: pago de mantenimiento
    await prisma.movimiento.create({
      data: {
        cuentaId: cuenta.id,
        registradoPorId: tesorero.id,
        tipo: 'GASTO',
        concepto: 'Mantenimiento mensual ascensor',
        importe: 120,
        fecha: new Date(),
      },
    });
  }

  // ============ FASE II — Vida vecinal ============
  // Tablón de avisos
  const avisoExistente = await prisma.tablonAviso.findFirst({ where: { comunidadId: com.id } });
  if (!avisoExistente) {
    await prisma.tablonAviso.create({
      data: {
        comunidadId: com.id,
        autorId: presi.id,
        titulo: '🚿 Corte de agua programado',
        contenido: 'El próximo martes habrá corte de agua de 9:00 a 13:00 por revisión de tuberías. Disculpen las molestias.',
        importante: true,
      },
    });
  }

  // Foro
  const hiloExistente = await prisma.foroHilo.findFirst({ where: { comunidadId: com.id } });
  if (!hiloExistente) {
    const hilo = await prisma.foroHilo.create({
      data: {
        comunidadId: com.id,
        autorId: vecina.id,
        categoria: 'MERCADILLO',
        titulo: 'Regalo silla de oficina en buen estado',
        contenido: 'Tengo una silla de oficina ergonómica que ya no uso. Quien la quiera, que me escriba. ¡Gratis!',
      },
    });
    await prisma.foroRespuesta.create({
      data: { hiloId: hilo.id, autorId: tesorero.id, contenido: '¡Me interesa! ¿Cuándo podría pasarme?' },
    });
    await prisma.foroHilo.create({
      data: {
        comunidadId: com.id,
        autorId: presi.id,
        categoria: 'ANUNCIO',
        titulo: 'Recordatorio: junta ordinaria el día 15',
        contenido: 'Recordad que tenemos junta el día 15 a las 19:00 en el portal A.',
        fijado: true,
      },
    });
  }

  // Evento social
  const eventoExistente = await prisma.evento.findFirst({ where: { comunidadId: com.id } });
  if (!eventoExistente) {
    const ev = await prisma.evento.create({
      data: {
        comunidadId: com.id,
        organizadorId: presi.id,
        titulo: 'Barbacoa de bienvenida al verano 🌭',
        descripcion: 'Quedada en la zona común. Cada uno trae algo. ¡Animaos!',
        lugar: 'Patio comunitario',
        fechaInicio: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        fechaFin: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        capacidad: 20,
      },
    });
    await prisma.eventoRSVP.createMany({
      data: [
        { eventoId: ev.id, usuarioId: presi.id, estado: 'CONFIRMADO' },
        { eventoId: ev.id, usuarioId: tesorero.id, estado: 'CONFIRMADO' },
        { eventoId: ev.id, usuarioId: vecina.id, estado: 'TENTATIVO' },
      ],
    });
    await prisma.eventoAportacion.create({
      data: { eventoId: ev.id, usuarioId: tesorero.id, descripcion: 'Bebidas (6 packs)' },
    });
  }

  // Petición de ayuda
  const peticionExistente = await prisma.ayudaPeticion.findFirst({ where: { comunidadId: com.id } });
  if (!peticionExistente) {
    const pet = await prisma.ayudaPeticion.create({
      data: {
        comunidadId: com.id,
        solicitanteId: vecina.id,
        categoria: 'PASEAR_MASCOTA',
        titulo: 'Necesito que paseen a mi perro mañana tarde',
        descripcion: 'Tengo cita médica entre 17:00 y 19:00 y no llego. Es un labrador muy tranquilo.',
        estado: 'ABIERTA',
      },
    });
    await prisma.ayudaOfrecimiento.create({
      data: { peticionId: pet.id, voluntarioId: tesorero.id, mensaje: 'Yo puedo, paso a las 17:30' },
    });
  }

  // ============ ADMINISTRADOR DE FINCAS ============
  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@fincas.com' },
    update: { rolGlobal: 'ADMIN_FINCAS' },
    create: {
      email: 'admin@fincas.com',
      nombre: 'Carlos Administrador',
      telefono: '600000099',
      passwordHash: hash,
      rolGlobal: 'ADMIN_FINCAS',
    },
  });

  let com2 = await prisma.comunidad.findFirst({ where: { nombre: 'Jardines del Parque' } });
  if (!com2) {
    com2 = await prisma.comunidad.create({
      data: {
        nombre: 'Jardines del Parque',
        cif: 'H87654321',
        direccion: 'Av. del Parque',
        numero: '45',
        ciudad: 'Madrid',
        provincia: 'Madrid',
        pais: 'España',
        cp: '28005',
        cuenta: { create: { saldoInicial: 8000 } },
        viviendas: {
          create: [
            { identificador: 'Bajo A', portal: 'Único', planta: 'Bajo', coeficiente: 20 },
            { identificador: 'Bajo B', portal: 'Único', planta: 'Bajo', coeficiente: 20 },
            { identificador: '1ºA', portal: 'Único', planta: '1', coeficiente: 20 },
            { identificador: '1ºB', portal: 'Único', planta: '1', coeficiente: 20 },
            { identificador: '2ºA', portal: 'Único', planta: '2', coeficiente: 20 },
          ],
        },
      },
    });
    const v2 = await prisma.vivienda.findMany({ where: { comunidadId: com2.id } });
    const venc = new Date(); venc.setDate(venc.getDate() - 30);
    await prisma.cuota.create({
      data: {
        comunidadId: com2.id,
        viviendaId: v2[0].id,
        origen: 'ORDINARIA',
        concepto: 'Cuota mensual atrasada',
        importe: 80,
        fechaEmision: new Date(venc.getTime() - 15 * 86400000),
        fechaVencimiento: venc,
        estado: 'VENCIDA',
      },
    });
    await prisma.incidencia.create({
      data: {
        comunidadId: com2.id,
        creadorId: admin.id,
        categoria: 'JARDINERIA',
        titulo: 'Riego automático averiado',
        descripcion: 'El sistema de riego no se activa.',
        estado: 'PENDIENTE',
      },
    });
  }

  await prisma.adminComunidad.upsert({
    where: { adminId_comunidadId: { adminId: admin.id, comunidadId: com.id } },
    update: { activo: true },
    create: { adminId: admin.id, comunidadId: com.id, activo: true, permisos: 'ALL' },
  });
  await prisma.adminComunidad.upsert({
    where: { adminId_comunidadId: { adminId: admin.id, comunidadId: com2.id } },
    update: { activo: true },
    create: { adminId: admin.id, comunidadId: com2.id, activo: true, permisos: 'ALL' },
  });

  // ============ SUPERADMIN ============
  await prisma.usuario.upsert({
    where: { email: 'superadmin@app.com' },
    update: { rolGlobal: 'SUPERADMIN', esSuperAdmin: true },
    create: {
      email: 'superadmin@app.com',
      nombre: 'Super Admin',
      telefono: '600000001',
      passwordHash: hash,
      rolGlobal: 'SUPERADMIN',
      esSuperAdmin: true,
    },
  });

  console.log('✅ Seed completo. Usuarios demo:');
  console.log('   presi@demo.com / demo1234     (Presidente)');
  console.log('   tesorero@demo.com / demo1234  (Tesorero)');
  console.log('   vecina@demo.com / demo1234    (Propietaria)');
  console.log('   admin@fincas.com / demo1234   (Administrador de Fincas)');
  console.log('   superadmin@app.com / demo1234 (SuperAdmin)');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
