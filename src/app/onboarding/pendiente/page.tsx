import Link from 'next/link';

export default function PendientePage() {
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="card max-w-md text-center">
        <h1 className="text-xl font-bold mb-2">Solicitud enviada ⏳</h1>
        <p className="text-slate-600 text-sm mb-4">
          La junta revisará tu solicitud y te llegará una notificación al ser aprobada.
        </p>
        <Link className="btn-secondary" href="/onboarding">Volver</Link>
      </div>
    </main>
  );
}
