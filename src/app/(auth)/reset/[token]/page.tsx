import Link from 'next/link';
import { aplicarResetPasswordAction } from '../../password-actions';
import { prisma } from '@/lib/prisma';
import crypto from 'node:crypto';

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;

  // Validar token antes de mostrar formulario
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  const valido = record && !record.usado && record.expiraEn >= new Date();

  if (!valido) {
    return (
      <div className="card shadow-elevated rounded-2xl">
        <h1 className="text-2xl font-bold tracking-tight mb-1">Enlace no válido</h1>
        <p className="text-sm text-slate-600 mb-6">
          Este enlace de recuperación es inválido, ya se ha usado o ha caducado.
          Solicita uno nuevo desde la página de recuperación.
        </p>
        <Link href="/forgot" className="btn-primary w-full inline-block text-center py-2.5">
          Solicitar nuevo enlace
        </Link>
      </div>
    );
  }

  return (
    <div className="card shadow-elevated rounded-2xl">
      <h1 className="text-2xl font-bold tracking-tight mb-1">Nueva contraseña</h1>
      <p className="text-sm text-slate-600 mb-6">
        Define la contraseña con la que accederás a tu cuenta a partir de ahora.
      </p>
      <form action={aplicarResetPasswordAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <div>
          <label className="label">Nueva contraseña</label>
          <input
            className="input"
            name="nueva"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
          />
        </div>
        <div>
          <label className="label">Confirmar contraseña</label>
          <input
            className="input"
            name="confirmar"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="Repite la contraseña"
          />
        </div>
        {sp.error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {sp.error}
          </div>
        )}
        <button className="btn-primary w-full py-2.5" type="submit">Restablecer contraseña</button>
      </form>
    </div>
  );
}
