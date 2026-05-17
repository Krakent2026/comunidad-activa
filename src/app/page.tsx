import Link from 'next/link';

const features = [
  { icon: '🛠️', title: 'Incidencias', desc: 'Crea, aprueba y resuelve incidencias con flujo guiado y SLAs.' },
  { icon: '🗳️', title: 'Votaciones telemáticas', desc: 'Mayorías LPH, voto firmado SHA-256 y validez legal.' },
  { icon: '👑', title: 'Gobernanza', desc: 'Convocatorias, actas firmadas y rotación presidencial justa.' },
  { icon: '💶', title: 'Finanzas', desc: 'Cuotas, derramas, morosidad, banca PSD2 y exportación CSV.' },
  { icon: '🏊', title: 'Reservas', desc: 'Zonas comunes con cupos, horarios y validación de solapes.' },
  { icon: '💬', title: 'Vida vecinal', desc: 'Foro, chat, eventos sociales y red de ayuda con karma.' },
];

const stats = [
  { value: '6', label: 'Módulos integrados' },
  { value: '100%', label: 'Cumple LPH' },
  { value: '0€', label: 'Hasta 10 viviendas' },
  { value: '24/7', label: 'Acceso vecinal' },
];

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto max-w-6xl px-6 py-3.5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-gradient text-white shadow-glow text-lg">
              🏢
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-bold text-slate-900">ComunidadActiva</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400">Vive tu comunidad</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link className="btn-ghost text-sm" href="/login">Entrar</Link>
            <Link className="btn-primary text-sm" href="/register">Crear cuenta</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-app-bg" />
        <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-brand-200/30 blur-3xl -z-10" />
        <div className="absolute -bottom-40 -left-32 w-[500px] h-[500px] rounded-full bg-accent-100/40 blur-3xl -z-10" />

        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28 grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-7 animate-slide-up">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold ring-1 ring-brand-200">
              ✨ Nueva versión · Fase IV completada
            </span>
            <h2 className="text-4xl md:text-6xl font-bold tracking-tight text-slate-900 text-balance leading-[1.05]">
              Tu comunidad,{' '}
              <span className="text-gradient">activa y bien gestionada</span>
            </h2>
            <p className="text-lg text-slate-600 max-w-lg text-balance">
              La plataforma todo-en-uno para comunidades de propietarios: incidencias, juntas legales,
              votaciones telemáticas, finanzas, foro vecinal y mucho más.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className="btn-primary text-base px-6 py-3" href="/register">
                Empezar gratis →
              </Link>
              <Link className="btn-secondary text-base px-6 py-3" href="/login">
                Ya tengo cuenta
              </Link>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="text-emerald-600">✓</span> Sin tarjeta
              <span className="mx-1.5 text-slate-300">·</span>
              <span className="text-emerald-600">✓</span> Hasta 10 viviendas gratis
              <span className="mx-1.5 text-slate-300">·</span>
              <span className="text-emerald-600">✓</span> Cumple LPH
            </div>
          </div>

          {/* Hero card preview */}
          <div className="relative animate-slide-up">
            <div className="absolute inset-0 bg-brand-gradient rounded-3xl blur-2xl opacity-20 scale-95" />
            <div className="relative card shadow-elevated border-slate-200 rounded-2xl overflow-hidden">
              <div className="-m-5 mb-5 px-5 py-4 bg-brand-gradient text-white">
                <p className="text-xs uppercase tracking-wider opacity-80">Comunidad Edificio Sol</p>
                <p className="text-lg font-semibold">Panel del presidente</p>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[10px] uppercase text-slate-500">Saldo cuenta</p>
                  <p className="text-xl font-bold text-brand-700">12.480 €</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-[10px] uppercase text-slate-500">Morosidad</p>
                  <p className="text-xl font-bold text-amber-600">340 €</p>
                </div>
              </div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2.5"><span>🛠️</span><span className="flex-1">3 incidencias pendientes</span><span className="badge-warning">Nuevo</span></li>
                <li className="flex items-center gap-2.5"><span>🗳️</span><span className="flex-1">Votación: cambio ascensor</span><span className="badge-brand">Activa</span></li>
                <li className="flex items-center gap-2.5"><span>📅</span><span className="flex-1">Junta ordinaria · 15 may</span><span className="badge-slate">Próxima</span></li>
                <li className="flex items-center gap-2.5"><span>🏊</span><span className="flex-1">12 reservas esta semana</span><span className="badge-success">OK</span></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-y border-slate-200/80 bg-slate-50/60">
        <div className="mx-auto max-w-6xl px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-3xl font-bold text-gradient">{s.value}</p>
              <p className="text-xs uppercase tracking-wider text-slate-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs uppercase tracking-wider font-semibold text-brand-600 mb-2">Todo lo que necesitas</p>
          <h3 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Una sola app para gobernar, convivir y gestionar
          </h3>
          <p className="text-slate-600 mt-3 text-balance">
            Diseñada con vecinos, presidentes y administradores. Cumple LPH, lista para producción.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div key={f.title} className="card-hover group">
              <div className="grid place-items-center w-11 h-11 rounded-xl bg-gradient-to-br from-brand-100 to-accent-50 text-2xl mb-3 group-hover:scale-105 transition-transform">
                {f.icon}
              </div>
              <h4 className="font-semibold text-slate-900">{f.title}</h4>
              <p className="text-sm text-slate-600 mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-10 md:p-14 text-white shadow-elevated">
          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-white/10 blur-3xl" />
          <div className="relative z-10 grid md:grid-cols-[1fr_auto] gap-8 items-center">
            <div>
              <h3 className="text-2xl md:text-3xl font-bold tracking-tight text-balance">
                Empieza hoy. Tu comunidad lo agradecerá.
              </h3>
              <p className="text-brand-100 mt-2 max-w-xl">
                Sin permanencia, sin tarjeta, todo lo que necesitas para digitalizar tu comunidad en minutos.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link className="btn bg-white text-brand-700 hover:bg-brand-50 font-semibold px-6 py-3" href="/register">
                Crear comunidad
              </Link>
              <Link className="btn bg-brand-800/40 text-white border border-white/30 hover:bg-brand-800/60 px-6 py-3" href="/login">
                Iniciar sesión
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
          <p>© {new Date().getFullYear()} ComunidadActiva — Plataforma para comunidades de propietarios</p>
          <p className="text-xs">Hecho con ♥ para comunidades activas</p>
        </div>
      </footer>
    </main>
  );
}
