import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen relative grid place-items-center px-6 py-10 overflow-hidden bg-slate-50">
      {/* Decorative background */}
      <div className="absolute inset-0 -z-10 bg-app-bg" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full bg-brand-200/30 blur-3xl -z-10" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-accent-100/30 blur-3xl -z-10" />

      <div className="w-full max-w-md animate-slide-up">
        <Link href="/" className="flex items-center justify-center gap-2.5 mb-8">
          <span className="grid place-items-center w-11 h-11 rounded-xl bg-brand-gradient text-white shadow-glow text-xl">
            🏢
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-bold text-slate-900 text-lg">ComunidadActiva</span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Vive tu comunidad</span>
          </span>
        </Link>
        {children}
      </div>
    </main>
  );
}
