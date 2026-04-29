export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen grid place-items-center px-6 py-10 bg-slate-50">
      <div className="w-full max-w-md">
        <a href="/" className="block text-center text-brand-700 font-bold text-xl mb-6">🏢 ComunidadActiva</a>
        {children}
      </div>
    </main>
  );
}
