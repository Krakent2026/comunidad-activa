'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/dashboard', label: 'Inicio', icon: '🏠' },
  { href: '/comunidad', label: 'Comunidad', icon: '🏢' },
  { href: '/tablon', label: 'Tablón', icon: '📌' },
  { href: '/foro', label: 'Foro', icon: '💭' },
  { href: '/chat', label: 'Chat', icon: '💬' },
  { href: '/eventos', label: 'Eventos', icon: '🎉' },
  { href: '/ayuda', label: 'Ayuda vecinal', icon: '🤝' },
  { href: '/incidencias', label: 'Incidencias', icon: '🛠️' },
  { href: '/calendario', label: 'Calendario', icon: '📅' },
  { href: '/votaciones', label: 'Votaciones', icon: '🗳️' },
  { href: '/gobernanza', label: 'Gobernanza', icon: '👑' },
  { href: '/documentos', label: 'Documentos', icon: '📁' },
  { href: '/directorio', label: 'Directorio', icon: '📞' },
  { href: '/finanzas', label: 'Finanzas', icon: '💶' },
  { href: '/notificaciones', label: 'Notificaciones', icon: '🔔' },
];

export default function Sidebar({ noLeidas }: { noLeidas: number }) {
  const path = usePathname();
  return (
    <aside className="w-60 shrink-0 border-r bg-white min-h-screen">
      <div className="p-4 border-b">
        <Link href="/dashboard" className="font-bold text-brand-700">🏢 ComunidadActiva</Link>
      </div>
      <nav className="p-2 space-y-1">
        {items.map((it) => {
          const active = path === it.href || path.startsWith(it.href + '/');
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex items-center justify-between rounded-md px-3 py-2 text-sm ${
                active ? 'bg-brand-50 text-brand-700 font-medium' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span><span className="mr-2">{it.icon}</span>{it.label}</span>
              {it.href === '/notificaciones' && noLeidas > 0 && (
                <span className="badge bg-red-500 text-white">{noLeidas}</span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
