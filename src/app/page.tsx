import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-brand-700">🏢 ComunidadActiva</h1>
          <nav className="flex gap-3">
            <Link className="btn-secondary" href="/login">Entrar</Link>
            <Link className="btn-primary" href="/register">Crear cuenta</Link>
          </nav>
        </div>
      </header>
      <section className="flex-1 grid place-items-center px-6 py-16">
        <div className="max-w-3xl text-center space-y-6">
          <h2 className="text-4xl md:text-5xl font-bold text-slate-900">
            Tu comunidad, <span className="text-brand-600">activa y bien gestionada</span>
          </h2>
          <p className="text-lg text-slate-600">
            Incidencias, juntas, documentos, contactos, finanzas y notificaciones. Todo en un solo lugar.
          </p>
          <div className="flex justify-center gap-3">
            <Link className="btn-primary" href="/register">Empezar gratis</Link>
            <Link className="btn-secondary" href="/login">Ya tengo cuenta</Link>
          </div>
        </div>
      </section>
      <footer className="border-t bg-white text-center text-sm text-slate-500 py-4">
        Fase I MVP · ComunidadActiva
      </footer>
    </main>
  );
}
