import { prisma } from '@/lib/prisma';
import { requireAdminUser, getComunidadesAdmin } from '@/lib/admin-permissions';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export default async function AdminPanelPage() {
  const u = await requireAdminUser();
  const comunidades = await getComunidadesAdmin(u.id);

  if (comunidades.length === 0) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto">
        <div className="card p-8 text-center">
          <p className="text-5xl mb-4">🏢</p>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Bienvenido al panel de administración</h1>
          <p className="text-slate-500 mb-6">Aún no gestionas ninguna comunidad. Crea la primera para empezar.</p>
          <Link href="/admin/comunidades/nueva" className="btn-primary inline-block">+ Crear primera comunidad</Link>
        </div>
      </div>
    );
  }

  const comIds = comunidades.map((c) => c.id);
  const [vecinos, cuotasPendientes, incidenciasAbiertas, reunionesProximas, mensajesSinLeer] = await Promise.all([
    prisma.miembroComunidad.count({ where: { comunidadId: { in: comIds }, aprobado: true } }),
    prisma.cuota.count({ where: { comunidadId: { in: comIds }, estado: { in: ['PENDIENTE', 'VENCIDA'] } } }),
    prisma.incidencia.count({ where: { comunidadId: { in: comIds }, estado: { in: ['PENDIENTE', 'APROBADA', 'EN_CURSO'] } } }),
    prisma.reunion.count({ where: { comunidadId: { in: comIds }, fechaInicio: { gte: new Date() }, cancelada: false } }),
    prisma.mensajeAdmin.count({ where: { adminId: u.id, remitente: 'USUARIO', leido: false } }),
  ]);

  const morosidadPorCom = await prisma.cuota.groupBy({
    by: ['comunidadId'],
    where: { comunidadId: { in: comIds }, estado: 'VENCIDA' },
    _sum: { importe: true },
    _count: true,
  });
  const morosidadMap = new Map(morosidadPorCom.map((m) => [m.comunidadId, { importe: m._sum.importe ?? 0, count: m._count }]));

  const incPorCom = await prisma.incidencia.groupBy({
    by: ['comunidadId'],
    where: { comunidadId: { in: comIds }, estado: { in: ['PENDIENTE', 'APROBADA', 'EN_CURSO'] } },
    _count: true,
  });
  const incMap = new Map(incPorCom.map((m) => [m.comunidadId, m._count]));

  // Si solo gestiona una y entra desde /admin, llevarle directo
  if (comunidades.length === 1) {
    redirect(`/admin/${comunidades[0].id}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">📊 Panel General</h1>
        <p className="text-sm text-slate-500 mt-1">Resumen agregado de tus {comunidades.length} comunidades</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KPI icon="🏘️" label="Comunidades" value={comunidades.length} color="emerald" />
        <KPI icon="👥" label="Vecinos" value={vecinos} color="blue" />
        <KPI icon="⚠️" label="Cuotas pdtes" value={cuotasPendientes} color="amber" />
        <KPI icon="🔧" label="Incidencias" value={incidenciasAbiertas} color="red" />
        <KPI icon="✉️" label="Mensajes" value={mensajesSinLeer} color="purple" hint="sin leer" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">📅 Próximas reuniones</h2>
          <p className="text-sm text-slate-500">{reunionesProximas} reuniones programadas</p>
        </div>
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-4">⚡ Acciones rápidas</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Link href="/admin/comunidades/nueva" className="px-3 py-2 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700">+ Comunidad</Link>
            <Link href="/admin/proveedores" className="px-3 py-2 rounded bg-blue-50 hover:bg-blue-100 text-blue-700">🛠️ Proveedores</Link>
            <Link href="/admin/mensajes" className="px-3 py-2 rounded bg-purple-50 hover:bg-purple-100 text-purple-700">✉️ Mensajes</Link>
            <Link href="/admin/comunidades" className="px-3 py-2 rounded bg-slate-50 hover:bg-slate-100 text-slate-700">🏘️ Mis comunidades</Link>
          </div>
        </div>
      </div>

      <div>
        <h2 className="font-semibold text-slate-900 mb-3">Mis comunidades</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {comunidades.map((c) => {
            const mor = morosidadMap.get(c.id);
            const incs = incMap.get(c.id) ?? 0;
            return (
              <Link key={c.id} href={`/admin/${c.id}`} className="card p-5 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{c.nombre}</h3>
                    <p className="text-xs text-slate-500">{c.direccion}, {c.ciudad}</p>
                  </div>
                  <span className="text-2xl">🏘️</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {mor && mor.count > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                      ⚠️ {mor.count} morosos · {mor.importe.toFixed(0)}€
                    </span>
                  )}
                  {incs > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                      🔧 {incs} incidencias
                    </span>
                  )}
                  {(!mor || mor.count === 0) && incs === 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">✅ Todo en orden</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function KPI({ icon, label, value, color, hint }: { icon: string; label: string; value: number; color: string; hint?: string }) {
  const colorMap: Record<string, string> = {
    emerald: 'text-emerald-600',
    blue: 'text-blue-600',
    amber: 'text-amber-600',
    red: 'text-red-600',
    purple: 'text-purple-600',
  };
  return (
    <div className="card p-4 text-center">
      <p className="text-xl mb-1">{icon}</p>
      <p className={`text-2xl font-bold ${colorMap[color]}`}>{value}</p>
      <p className="text-xs text-slate-500">{label}{hint && <span className="block text-[10px]">{hint}</span>}</p>
    </div>
  );
}
