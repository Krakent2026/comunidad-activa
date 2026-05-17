import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-permissions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function SuperAdminConectadosPage() {
  await requireSuperAdmin();

  const ahora = Date.now();
  const ventana5min = new Date(ahora - 5 * 60_000);
  const ventana15min = new Date(ahora - 15 * 60_000);
  const ventana1h = new Date(ahora - 60 * 60_000);
  const ventana24h = new Date(ahora - 24 * 60 * 60_000);

  const [conectados5, conectados15, conectados1h, conectados24h] = await Promise.all([
    prisma.usuario.count({ where: { ultimaActividad: { gte: ventana5min } } }),
    prisma.usuario.count({ where: { ultimaActividad: { gte: ventana15min } } }),
    prisma.usuario.count({ where: { ultimaActividad: { gte: ventana1h } } }),
    prisma.usuario.count({ where: { ultimaActividad: { gte: ventana24h } } }),
  ]);

  const usuariosOnline = await prisma.usuario.findMany({
    where: { ultimaActividad: { gte: ventana15min } },
    select: {
      id: true, nombre: true, email: true, rolGlobal: true, ultimaActividad: true,
      miembros: { where: { aprobado: true }, select: { rol: true, comunidad: { select: { nombre: true } } } },
    },
    orderBy: { ultimaActividad: 'desc' },
    take: 100,
  });

  function hace(d: Date | null) {
    if (!d) return '—';
    const seg = Math.floor((ahora - new Date(d).getTime()) / 1000);
    if (seg < 60) return `hace ${seg}s`;
    const min = Math.floor(seg / 60);
    if (min < 60) return `hace ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `hace ${h} h`;
    return new Date(d).toLocaleString('es-ES');
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">🟢 Usuarios conectados</h1>
          <p className="text-sm text-slate-500">Actividad en tiempo real (datos: última petición autenticada)</p>
        </div>
        <form>
          <button type="submit" className="btn-secondary text-xs">🔄 Refrescar</button>
        </form>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4 text-center border-emerald-300">
          <p className="text-3xl font-bold text-emerald-600">{conectados5}</p>
          <p className="text-xs text-slate-500">Activos &lt; 5 min</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-3xl font-bold text-blue-600">{conectados15}</p>
          <p className="text-xs text-slate-500">Activos &lt; 15 min</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-3xl font-bold text-indigo-600">{conectados1h}</p>
          <p className="text-xs text-slate-500">Última hora</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-3xl font-bold text-purple-600">{conectados24h}</p>
          <p className="text-xs text-slate-500">Últimas 24 h</p>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-slate-900 mb-4">En línea ahora ({usuariosOnline.length})</h2>
        {usuariosOnline.length === 0 ? (
          <p className="text-sm text-slate-500">No hay usuarios conectados en este momento.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500 border-b">
              <tr>
                <th className="py-2">Usuario</th>
                <th>Rol</th>
                <th>Comunidad</th>
                <th className="text-right">Última actividad</th>
              </tr>
            </thead>
            <tbody>
              {usuariosOnline.map((u) => {
                const muyReciente = u.ultimaActividad && (ahora - new Date(u.ultimaActividad).getTime()) < 5 * 60_000;
                return (
                  <tr key={u.id} className="border-b last:border-b-0">
                    <td className="py-2">
                      <span className={`inline-block w-2 h-2 rounded-full mr-2 ${muyReciente ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                      <span className="font-medium">{u.nombre}</span>
                      <span className="text-xs text-slate-400 ml-2">{u.email}</span>
                    </td>
                    <td>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${u.rolGlobal === 'SUPERADMIN' ? 'bg-red-100 text-red-700' : u.rolGlobal === 'ADMIN_FINCAS' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                        {u.rolGlobal}
                      </span>
                    </td>
                    <td className="text-xs text-slate-600">
                      {u.miembros.map((m, i) => (
                        <span key={i} className="block">{m.rol} · {m.comunidad.nombre}</span>
                      ))}
                    </td>
                    <td className="text-right text-xs text-slate-500">{hace(u.ultimaActividad)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <p className="text-xs text-slate-400 mt-4">
          ℹ️ La presencia se actualiza automáticamente cada vez que el usuario navega por la aplicación (throttle 1 min).
        </p>
      </div>
    </div>
  );
}
