'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Comunidad = { id: string; nombre: string; ciudad: string };

const moduleItems = (cid: string) => [
  { href: `/admin/${cid}`, label: 'Resumen', icon: '📋' },
  { href: `/admin/${cid}/finanzas`, label: 'Finanzas', icon: '💰' },
  { href: `/admin/${cid}/morosidad`, label: 'Morosidad', icon: '⚠️' },
  { href: `/admin/${cid}/incidencias`, label: 'Incidencias', icon: '🔧' },
  { href: `/admin/${cid}/censo`, label: 'Censo', icon: '🏠' },
  { href: `/admin/${cid}/documentos`, label: 'Documentos', icon: '📄' },
  { href: `/admin/${cid}/comunicaciones`, label: 'Comunicaciones', icon: '📢' },
  { href: `/admin/${cid}/juntas`, label: 'Juntas', icon: '🏛️' },
  { href: `/admin/${cid}/reportes`, label: 'Reportes', icon: '📈' },
];

export default function AdminSidebar({ comunidades }: { comunidades: Comunidad[] }) {
  const path = usePathname();
  const activeCid = comunidades.find((c) => path.startsWith(`/admin/${c.id}`))?.id;

  return (
    <aside className="w-72 shrink-0 border-r border-slate-200/80 bg-white min-h-screen sticky top-0 hidden md:flex flex-col">
      <div className="px-5 py-4 border-b border-slate-200/80">
        <Link href="/admin" className="flex items-center gap-2.5 group">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow text-lg">
            🏢
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
              Admin Fincas
            </span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              Panel profesional
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            General
          </p>
          <ul className="space-y-1">
            {[
              { href: '/admin', label: 'Panel General', icon: '📊' },
              { href: '/admin/comunidades', label: 'Comunidades', icon: '🏘️' },
              { href: '/admin/proveedores', label: 'Proveedores', icon: '🛠️' },
              { href: '/admin/mensajes', label: 'Mensajes', icon: '✉️' },
            ].map((it) => {
              const active = it.href === '/admin' ? path === '/admin' : path.startsWith(it.href);
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all ${
                      active ? 'bg-emerald-50 text-emerald-800 font-medium' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-emerald-600" />}
                    <span className="text-base">{it.icon}</span>
                    {it.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Mis Comunidades ({comunidades.length})
          </p>
          <ul className="space-y-1">
            {comunidades.map((c) => {
              const isOpen = activeCid === c.id;
              return (
                <li key={c.id}>
                  <Link
                    href={`/admin/${c.id}`}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all ${
                      isOpen
                        ? 'bg-emerald-50 text-emerald-800 font-medium'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-base">🏘️</span>
                    <span className="flex flex-col leading-tight min-w-0">
                      <span className="truncate">{c.nombre}</span>
                      <span className="text-[10px] text-slate-400">{c.ciudad}</span>
                    </span>
                  </Link>
                  {isOpen && (
                    <ul className="ml-4 mt-1 space-y-0.5 border-l-2 border-emerald-200 pl-2">
                      {moduleItems(c.id).map((it) => {
                        const active = it.href === `/admin/${c.id}` ? path === it.href : path.startsWith(it.href);
                        return (
                          <li key={it.href}>
                            <Link
                              href={it.href}
                              className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-all ${
                                active
                                  ? 'bg-emerald-100/70 text-emerald-800 font-medium'
                                  : 'text-slate-500 hover:bg-slate-50'
                              }`}
                            >
                              <span>{it.icon}</span>
                              {it.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className="px-4 py-3 border-t border-slate-200/80">
        <div className="rounded-lg bg-gradient-to-br from-emerald-50 to-teal-50/60 p-3 text-xs">
          <p className="font-semibold text-emerald-800">🏢 Modo Administrador</p>
          <p className="text-slate-600 mt-0.5">Gestión profesional de comunidades</p>
        </div>
      </div>
    </aside>
  );
}
