import Link from 'next/link';
import { solicitarResetPasswordAction } from '../password-actions';

export default async function ForgotPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="card shadow-elevated rounded-2xl">
      <h1 className="text-2xl font-bold tracking-tight mb-1">Recuperar contraseña</h1>
      <p className="text-sm text-slate-600 mb-6">
        Introduce el email asociado a tu cuenta y te enviaremos un enlace para restablecer tu contraseña.
      </p>
      <form action={solicitarResetPasswordAction} className="space-y-4">
        <div>
          <label className="label">Email</label>
          <input className="input" name="email" type="email" required autoComplete="email" placeholder="tu@email.com" />
        </div>
        {sp.error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {sp.error}
          </div>
        )}
        {sp.ok && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
            ✉️ {sp.ok}
          </div>
        )}
        <button className="btn-primary w-full py-2.5" type="submit">Enviar enlace</button>
      </form>
      <div className="divider" />
      <p className="text-sm text-slate-600 text-center">
        <Link className="font-semibold text-brand-700 hover:text-brand-600" href="/login">
          ← Volver al login
        </Link>
      </p>
    </div>
  );
}
