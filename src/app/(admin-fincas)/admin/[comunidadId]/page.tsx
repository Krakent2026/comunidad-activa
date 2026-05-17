import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import { actualizarComunidadAction } from '../actions';
import { PROVINCIAS_ES, PAISES } from '@/lib/spain-locations';
import { SuscripcionAppCard } from '@/components/suscripcion-app-card';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function AdminComunidadResumen({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const [vecinos, viviendas, cuenta, cuotasPendientes, cuotasVencidas, incidencias, reunionesProx, miembrosPendientes, ultimosAvisos, expedientesActivos] = await Promise.all([
    prisma.miembroComunidad.count({ where: { comunidadId, aprobado: true } }),
    prisma.vivienda.count({ where: { comunidadId } }),
    prisma.cuentaComunidad.findUnique({ where: { comunidadId } }),
    prisma.cuota.count({ where: { comunidadId, estado: 'PENDIENTE' } }),
    prisma.cuota.count({ where: { comunidadId, estado: 'VENCIDA' } }),
    prisma.incidencia.count({ where: { comunidadId, estado: { in: ['PENDIENTE', 'APROBADA', 'EN_CURSO'] } } }),
    prisma.reunion.findMany({
      where: { comunidadId, fechaInicio: { gte: new Date() }, cancelada: false },
      orderBy: { fechaInicio: 'asc' }, take: 3,
    }),
    prisma.miembroComunidad.count({ where: { comunidadId, aprobado: false } }),
    prisma.tablonAviso.findMany({ where: { comunidadId }, orderBy: { createdAt: 'desc' }, take: 3 }),
    prisma.expedienteMorosidad.count({ where: { comunidadId, cerrado: false } }),
  ]);

  let saldo = cuenta?.saldoInicial ?? 0;
  if (cuenta) {
    const movs = await prisma.movimiento.findMany({ where: { cuentaId: cuenta.id }, select: { tipo: true, importe: true } });
    for (const m of movs) saldo += (m.tipo === 'INGRESO' ? 1 : -1) * m.importe;
  }

  const moduleCards = [
    { href: `/admin/${comunidadId}/finanzas`, label: 'Finanzas', icon: '💰', alerta: cuotasPendientes > 0 ? `${cuotasPendientes} pendientes` : null },
    { href: `/admin/${comunidadId}/morosidad`, label: 'Morosidad', icon: '⚠️', alerta: expedientesActivos > 0 ? `${expedientesActivos} expedientes` : null },
    { href: `/admin/${comunidadId}/incidencias`, label: 'Incidencias', icon: '🔧', alerta: incidencias > 0 ? `${incidencias} abiertas` : null },
    { href: `/admin/${comunidadId}/censo`, label: 'Censo', icon: '🏠', alerta: miembrosPendientes > 0 ? `${miembrosPendientes} pendientes` : null },
    { href: `/admin/${comunidadId}/documentos`, label: 'Documentos', icon: '📄', alerta: null },
    { href: `/admin/${comunidadId}/comunicaciones`, label: 'Comunicaciones', icon: '📢', alerta: null },
    { href: `/admin/${comunidadId}/juntas`, label: 'Juntas', icon: '🏛️', alerta: reunionesProx.length > 0 ? `${reunionesProx.length} próximas` : null },
    { href: `/admin/${comunidadId}/reportes`, label: 'Reportes', icon: '📈', alerta: null },
    { href: `/admin/mensajes/${comunidadId}`, label: 'Mensajes', icon: '✉️', alerta: null },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <Link href="/admin" className="text-sm text-emerald-600 hover:underline">← Panel General</Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">{comunidad.nombre}</h1>
          <p className="text-sm text-slate-500">
            {comunidad.direccion}{comunidad.numero ? ' ' + comunidad.numero : ''}, {comunidad.cp} {comunidad.ciudad}
            {comunidad.provincia ? ` (${comunidad.provincia})` : ''}
            {comunidad.cif && ` · ${comunidad.cif}`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{saldo.toFixed(2)} €</p>
          <p className="text-xs text-slate-500">Saldo</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{vecinos}/{viviendas}</p>
          <p className="text-xs text-slate-500">Vecinos / viviendas</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{incidencias}</p>
          <p className="text-xs text-slate-500">Incidencias abiertas</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{cuotasVencidas}</p>
          <p className="text-xs text-slate-500">Cuotas vencidas</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {moduleCards.map((m) => (
          <Link key={m.href} href={m.href} className="card p-4 hover:shadow-lg hover:border-emerald-300 transition-all relative">
            {m.alerta && (
              <span className="absolute top-2 right-2 text-[10px] px-1.5 py-0.5 rounded-full bg-red-500 text-white">●</span>
            )}
            <div className="text-3xl mb-2">{m.icon}</div>
            <h3 className="font-medium text-slate-900 text-sm">{m.label}</h3>
            {m.alerta && <p className="text-xs text-red-600 mt-1">{m.alerta}</p>}
          </Link>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">📅 Próximas reuniones</h2>
          {reunionesProx.length === 0 ? (
            <p className="text-sm text-slate-500">No hay reuniones programadas</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {reunionesProx.map((r) => (
                <li key={r.id} className="flex justify-between p-2 rounded bg-slate-50">
                  <span className="font-medium">{r.titulo}</span>
                  <span className="text-xs text-slate-500">{new Date(r.fechaInicio).toLocaleDateString('es-ES')}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-3">📢 Últimos avisos</h2>
          {ultimosAvisos.length === 0 ? (
            <p className="text-sm text-slate-500">Sin avisos</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {ultimosAvisos.map((a) => (
                <li key={a.id} className="p-2 rounded bg-slate-50">
                  <p className="font-medium">{a.importante && '🔴 '}{a.titulo}</p>
                  <p className="text-xs text-slate-500">{new Date(a.createdAt).toLocaleDateString('es-ES')}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <SuscripcionAppCard comunidadId={comunidadId} />

      <details className="card p-5">
        <summary className="font-semibold text-slate-900 cursor-pointer">⚙️ Editar datos de la comunidad</summary>
        <form action={actualizarComunidadAction} className="space-y-3 mt-4 max-w-2xl">
          <input type="hidden" name="id" value={comunidadId} />
          <div>
            <label className="text-xs text-slate-600">Nombre</label>
            <input name="nombre" defaultValue={comunidad.nombre} className="input" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-600">CIF</label>
              <input name="cif" defaultValue={comunidad.cif ?? ''} placeholder="CIF" className="input" />
            </div>
            <div>
              <label className="text-xs text-slate-600">País</label>
              <select name="pais" defaultValue={comunidad.pais ?? 'España'} className="input" required>
                {PAISES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-600">Provincia</label>
              <select name="provincia" defaultValue={comunidad.provincia ?? ''} className="input" required>
                <option value="" disabled>—</option>
                {PROVINCIAS_ES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-600">Municipio</label>
              <input name="ciudad" defaultValue={comunidad.ciudad} className="input" required />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-600">CP</label>
              <input name="cp" defaultValue={comunidad.cp} className="input" required />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-slate-600">Dirección</label>
              <input name="direccion" defaultValue={comunidad.direccion} className="input" required />
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-600">Número (opcional)</label>
            <input name="numero" defaultValue={comunidad.numero ?? ''} className="input" />
          </div>
          <button type="submit" className="btn-primary w-full">Guardar cambios</button>
        </form>
      </details>
    </div>
  );
}
