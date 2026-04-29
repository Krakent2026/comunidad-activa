'use server';

import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { signIn } from '@/lib/auth';
import { redirect } from 'next/navigation';

const RegisterSchema = z.object({
  nombre: z.string().min(2),
  email: z.string().email(),
  telefono: z.string().optional(),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
});

export async function registerAction(formData: FormData): Promise<void> {
  const parsed = RegisterSchema.safeParse({
    nombre: formData.get('nombre'),
    email: String(formData.get('email') ?? '').toLowerCase().trim(),
    telefono: formData.get('telefono') || undefined,
    password: formData.get('password'),
  });
  if (!parsed.success) {
    redirect('/register?error=' + encodeURIComponent(parsed.error.errors[0].message));
  }
  const { nombre, email, telefono, password } = parsed.data;
  const existing = await prisma.usuario.findUnique({ where: { email } });
  if (existing) {
    redirect('/register?error=' + encodeURIComponent('Ya existe una cuenta con ese email'));
  }
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.usuario.create({ data: { nombre, email, telefono, passwordHash } });
  await signIn('credentials', { email, password, redirect: false });
  redirect('/onboarding');
}

export async function loginAction(formData: FormData): Promise<void> {
  const email = String(formData.get('email') ?? '').toLowerCase().trim();
  const password = String(formData.get('password') ?? '');
  const callbackUrl = String(formData.get('callbackUrl') ?? '/dashboard');
  try {
    await signIn('credentials', { email, password, redirectTo: callbackUrl });
  } catch (e) {
    const msg = (e as Error).message ?? '';
    if (msg.includes('NEXT_REDIRECT')) throw e;
    redirect('/login?error=' + encodeURIComponent('Credenciales inválidas'));
  }
}
