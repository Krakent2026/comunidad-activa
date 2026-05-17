import Link from 'next/link';
import { loginAction } from '../actions';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string; info?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="card shadow-elevated rounded-2xl">
      <h1 className="text-2xl font-bold tracking-tight mb-1">Bienvenido de nuevo</h1>
      <p className="text-sm text-slate-600 mb-6">Accede a tu comunidad para continuar.</p>
      <form action={loginAction} className="space-y-4">
        <input type="hidden" name="callbackUrl" value={sp.callbackUrl ?? '/dashboard'} />
        <div>
          <label className="label">Email</label>
          <input className="input" name="email" type="email" required autoComplete="email" placeholder="tu@email.com" />
        </div>
        <div>
          <label className="label">Contraseña</label>
          <input className="input" name="password" type="password" required autoComplete="current-password" placeholder="••••••••" />
        </div>
        {sp.error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {sp.error}
          </div>
        )}
        {sp.info && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
            {sp.info}
          </div>
        )}
        <button className="btn-primary w-full py-2.5" type="submit">Entrar</button>
        <div className="text-center">
          <Link href="/forgot" className="text-xs text-brand-700 hover:text-brand-600 hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
      </form>
      <div className="divider" />
      <p className="text-sm text-slate-600 text-center">
        ¿Aún no tienes cuenta?{' '}
        <Link className="font-semibold text-brand-700 hover:text-brand-600" href="/register">
          Crear cuenta
        </Link>
      </p>
    </div>
  );
}
