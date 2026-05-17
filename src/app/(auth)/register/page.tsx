import Link from 'next/link';
import { registerAction } from '../actions';

export default function RegisterPage() {
  return (
    <div className="card shadow-elevated rounded-2xl">
      <h1 className="text-2xl font-bold tracking-tight mb-1">Crea tu cuenta</h1>
      <p className="text-sm text-slate-600 mb-6">Empieza a usar ComunidadActiva en menos de un minuto.</p>
      <form action={registerAction} className="space-y-4">
        <div>
          <label className="label">Nombre completo</label>
          <input className="input" name="nombre" required placeholder="María García" />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" name="email" type="email" required placeholder="tu@email.com" />
        </div>
        <div>
          <label className="label">Teléfono <span className="normal-case text-slate-400">(opcional)</span></label>
          <input className="input" name="telefono" placeholder="+34 600 000 000" />
        </div>
        <div>
          <label className="label">Contraseña</label>
          <input className="input" name="password" type="password" required minLength={8} placeholder="Mínimo 8 caracteres" />
        </div>
        <button className="btn-primary w-full py-2.5" type="submit">Crear cuenta gratis</button>
        <p className="text-[11px] text-slate-500 text-center">
          Al registrarte aceptas los términos del servicio y la política de privacidad.
        </p>
      </form>
      <div className="divider" />
      <p className="text-sm text-slate-600 text-center">
        ¿Ya tienes cuenta?{' '}
        <Link className="font-semibold text-brand-700 hover:text-brand-600" href="/login">Entrar</Link>
      </p>
    </div>
  );
}
