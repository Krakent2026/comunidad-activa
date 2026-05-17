'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = { href: string; label: string; icon: string };

const groups: { title: string; items: Item[] }[] = [
  {
    title: 'General',
    items: [
      { href: '/dashboard', label: 'Inicio', icon: '🏠' },
      { href: '/comunidad', label: 'Comunidad', icon: '🏢' },
      { href: '/notificaciones', label: 'Notificaciones', icon: '🔔' },
    ],
  },
  {
    title: 'Convivencia',
    items: [
      { href: '/tablon', label: 'Tablón', icon: '📌' },
      { href: '/foro', label: 'Foro', icon: '💭' },
      { href: '/chat', label: 'Chat', icon: '💬' },
      { href: '/eventos', label: 'Eventos', icon: '🎉' },
      { href: '/ayuda', label: 'Ayuda vecinal', icon: '🤝' },
    ],
  },
  {
    title: 'Gestión',
    items: [
      { href: '/incidencias', label: 'Incidencias', icon: '🛠️' },
      { href: '/calendario', label: 'Calendario', icon: '📅' },
      { href: '/votaciones', label: 'Votaciones', icon: '🗳️' },
      { href: '/gobernanza', label: 'Gobernanza', icon: '👑' },
      { href: '/documentos', label: 'Documentos', icon: '📁' },
      { href: '/directorio', label: 'Directorio', icon: '📞' },
    ],
  },
  {
    title: 'Finanzas',
    items: [
      { href: '/finanzas', label: 'Finanzas', icon: '💶' },
      { href: '/reservas', label: 'Reservas', icon: '🏊' },
    ],
  },
];

export default function Sidebar({ noLeidas }: { noLeidas: number }) {
  const path = usePathname();
  return (
    <aside className="w-64 shrink-0 border-r border-slate-200/80 bg-white min-h-screen sticky top-0 hidden md:flex flex-col">
      <div className="px-5 py-4 border-b border-slate-200/80">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-gradient text-white shadow-glow text-lg">
            🏢
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-bold text-slate-900 group-hover:text-brand-700 transition-colors">ComunidadActiva</span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Vive tu comunidad</span>
          </span>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {g.title}
            </p>
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = path === it.href || path.startsWith(it.href + '/');
                const isNoti = it.href === '/notificaciones';
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      className={`group relative flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-all ${
                        active
                          ? 'bg-gradient-to-r from-brand-50 to-brand-50/50 text-brand-800 font-medium shadow-sm'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-brand-600" />
                      )}
                      <span className="flex items-center gap-2.5">
                        <span className={`text-base ${active ? '' : 'opacity-70 group-hover:opacity-100'}`}>{it.icon}</span>
                        {it.label}
                      </span>
                      {isNoti && noLeidas > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] font-bold rounded-full bg-red-500 text-white shadow-sm">
                          {noLeidas > 99 ? '99+' : noLeidas}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="px-4 py-3 border-t border-slate-200/80">
        <div className="rounded-lg bg-gradient-to-br from-brand-50 to-accent-50/60 p-3 text-xs">
          <p className="font-semibold text-brand-800">💡 ¿Necesitas ayuda?</p>
          <p className="text-slate-600 mt-0.5">Consulta la guía rápida del módulo activo.</p>
        </div>
      </div>
    </aside>
  );
}
