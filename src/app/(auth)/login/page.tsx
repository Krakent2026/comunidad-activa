import Link from 'next/link';
import { loginAction } from '../actions';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="card">
      <h1 className="text-2xl font-bold mb-1">Entrar</h1>
      <p className="text-sm text-slate-600 mb-6">Accede a tu comunidad.</p>
      <form action={loginAction} className="space-y-4">
        <input type="hidden" name="callbackUrl" value={sp.callbackUrl ?? '/dashboard'} />
        <div>
          <label className="label">Email</label>
          <input className="input" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label className="label">Contraseña</label>
          <input className="input" name="password" type="password" required autoComplete="current-password" />
        </div>
        {sp.error && <p className="text-sm text-red-600">{sp.error}</p>}
        <button className="btn-primary w-full" type="submit">Entrar</button>
      </form>
      <p className="text-sm text-slate-600 mt-6 text-center">
        ¿Aún no tienes cuenta? <Link className="text-brand-600 underline" href="/register">Crear cuenta</Link>
      </p>
    </div>
  );
}
