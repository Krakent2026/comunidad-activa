'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/superadmin', label: 'Panel', icon: '🛡️' },
  { href: '/superadmin/admins', label: 'Administradores', icon: '👤' },
  { href: '/superadmin/comunidades', label: 'Comunidades', icon: '🏢' },
  { href: '/superadmin/usuarios', label: 'Usuarios', icon: '👥' },
  { href: '/superadmin/conectados', label: 'Conectados', icon: '🟢' },
  { href: '/superadmin/facturacion', label: 'Facturación', icon: '💳' },
];

export default function SuperAdminSidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-60 bg-slate-900 text-white flex flex-col">
      <div className="h-14 px-4 flex items-center border-b border-slate-800">
        <span className="text-lg font-bold">🛡️ SuperAdmin</span>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {items.map((it) => {
          const active = pathname === it.href || (it.href !== '/superadmin' && pathname.startsWith(it.href));
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex items-center gap-2 px-3 py-2 rounded text-sm ${active ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <span>{it.icon}</span>
              <span>{it.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-slate-800 text-xs text-slate-400">
        Modo administrador global
      </div>
    </aside>
  );
}
