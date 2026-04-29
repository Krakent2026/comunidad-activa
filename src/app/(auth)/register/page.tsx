import Link from 'next/link';
import { registerAction } from '../actions';

export default function RegisterPage() {
  return (
    <div className="card">
      <h1 className="text-2xl font-bold mb-1">Crear cuenta</h1>
      <p className="text-sm text-slate-600 mb-6">Empieza a usar ComunidadActiva.</p>
      <form action={registerAction} className="space-y-4">
        <div>
          <label className="label">Nombre completo</label>
          <input className="input" name="nombre" required />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" name="email" type="email" required />
        </div>
        <div>
          <label className="label">Teléfono <span className="text-slate-400">(opcional)</span></label>
          <input className="input" name="telefono" />
        </div>
        <div>
          <label className="label">Contraseña</label>
          <input className="input" name="password" type="password" required minLength={8} />
        </div>
        <button className="btn-primary w-full" type="submit">Crear cuenta</button>
      </form>
      <p className="text-sm text-slate-600 mt-6 text-center">
        ¿Ya tienes cuenta? <Link className="text-brand-600 underline" href="/login">Entrar</Link>
      </p>
    </div>
  );
}
