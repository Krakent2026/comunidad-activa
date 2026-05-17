'use server';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/permissions';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { redirect } from 'next/navigation';
import { signOut } from '@/lib/auth';
import { z } from 'zod';

const PasswordSchema = z.string().min(8, 'Mínimo 8 caracteres');

/**
 * Cambio de contraseña por el propio usuario.
 * Requiere contraseña actual + nueva (con confirmación).
 * Tras cambiarla cierra la sesión por seguridad.
 */
export async function cambiarMiPasswordAction(formData: FormData) {
  const u = await requireUser();
  const actual = String(formData.get('actual') ?? '');
  const nueva = String(formData.get('nueva') ?? '');
  const confirmar = String(formData.get('confirmar') ?? '');

  const dbUser = await prisma.usuario.findUnique({ where: { id: u.id } });
  if (!dbUser) redirect('/preferencias?error=' + encodeURIComponent('Usuario no encontrado'));

  const ok = await bcrypt.compare(actual, dbUser!.passwordHash);
  if (!ok) redirect('/preferencias?error=' + encodeURIComponent('La contraseña actual no es correcta'));

  if (nueva !== confirmar) {
    redirect('/preferencias?error=' + encodeURIComponent('La nueva contraseña y la confirmación no coinciden'));
  }
  const parsed = PasswordSchema.safeParse(nueva);
  if (!parsed.success) {
    redirect('/preferencias?error=' + encodeURIComponent(parsed.error.errors[0].message));
  }
  if (await bcrypt.compare(nueva, dbUser!.passwordHash)) {
    redirect('/preferencias?error=' + encodeURIComponent('La nueva contraseña debe ser distinta de la actual'));
  }

  const passwordHash = await bcrypt.hash(nueva, 10);
  await prisma.usuario.update({ where: { id: u.id }, data: { passwordHash } });
  // Cerrar sesión por seguridad
  await signOut({ redirectTo: '/login?info=' + encodeURIComponent('Contraseña actualizada. Inicia sesión de nuevo.') });
}

/**
 * Editar datos personales del propio usuario (nombre, teléfono, idioma).
 */
export async function actualizarMiPerfilAction(formData: FormData) {
  const u = await requireUser();
  const nombre = String(formData.get('nombre') ?? '').trim();
  const telefono = String(formData.get('telefono') ?? '').trim();
  const idioma = String(formData.get('idioma') ?? 'es');
  if (nombre.length < 2) {
    redirect('/preferencias?error=' + encodeURIComponent('Nombre demasiado corto'));
  }
  await prisma.usuario.update({
    where: { id: u.id },
    data: { nombre, telefono: telefono || null, idioma },
  });
  redirect('/preferencias?ok=' + encodeURIComponent('Perfil actualizado'));
}

/**
 * Solicitar reseteo de contraseña por email.
 * Genera token aleatorio, lo guarda hasheado en BD, lo envía al email del usuario.
 * En producción: integrar con servicio de email (Resend, SendGrid, etc.).
 * En demo: log en consola del servidor.
 */
export async function solicitarResetPasswordAction(formData: FormData) {
  const email = String(formData.get('email') ?? '').toLowerCase().trim();
  if (!email) redirect('/forgot?error=' + encodeURIComponent('Introduce tu email'));

  const usuario = await prisma.usuario.findUnique({ where: { email } });

  // Por seguridad, respondemos siempre "ok" (no revelamos si existe)
  if (usuario) {
    // Token aleatorio (32 bytes = 64 hex)
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiraEn = new Date(Date.now() + 60 * 60 * 1000); // 1 hora

    // Invalidar tokens anteriores del usuario
    await prisma.passwordResetToken.updateMany({
      where: { usuarioId: usuario.id, usado: false },
      data: { usado: true },
    });

    await prisma.passwordResetToken.create({
      data: { usuarioId: usuario.id, tokenHash, expiraEn },
    });

    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3001';
    const resetUrl = `${baseUrl}/reset/${token}`;

    // TODO en producción: enviar email real con Resend/SendGrid/etc.
    // Por ahora se loguea para que el usuario lo copie.
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔐 RESETEO DE CONTRASEÑA');
    console.log(`Para: ${email}`);
    console.log(`Enlace (válido 1h): ${resetUrl}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  }

  redirect('/forgot?ok=' + encodeURIComponent('Si el email existe, recibirás un enlace en breve. Revisa tu bandeja.'));
}

/**
 * Aplicar nueva contraseña con un token de reset válido.
 */
export async function aplicarResetPasswordAction(formData: FormData) {
  const token = String(formData.get('token') ?? '');
  const nueva = String(formData.get('nueva') ?? '');
  const confirmar = String(formData.get('confirmar') ?? '');

  if (!token) redirect('/login?error=' + encodeURIComponent('Token inválido'));
  if (nueva !== confirmar) {
    redirect(`/reset/${token}?error=${encodeURIComponent('La nueva contraseña y la confirmación no coinciden')}`);
  }
  const parsed = PasswordSchema.safeParse(nueva);
  if (!parsed.success) {
    redirect(`/reset/${token}?error=${encodeURIComponent(parsed.error.errors[0].message)}`);
  }

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });

  if (!record || record.usado || record.expiraEn < new Date()) {
    redirect('/forgot?error=' + encodeURIComponent('Enlace inválido o caducado. Solicita uno nuevo.'));
  }

  const passwordHash = await bcrypt.hash(nueva, 10);
  await prisma.$transaction([
    prisma.usuario.update({ where: { id: record!.usuarioId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record!.id }, data: { usado: true } }),
  ]);

  redirect('/login?info=' + encodeURIComponent('Contraseña restablecida. Inicia sesión.'));
}
