import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership } from '@/lib/permissions';
import Link from 'next/link';

export default async function DashboardPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const cId = m.comunidadId;

  const [
    incPendientes,
    proxReunion,
    docsRecientes,
    miSaldo,
    saldoCuenta,
    proxEvento,
    notisNoLeidas,
  ] = await Promise.all([
    prisma.incidencia.count({ where: { comunidadId: cId, estado: 'PENDIENTE' } }),
    prisma.reunion.findFirst({
      where: { comunidadId: cId, fechaInicio: { gte: new Date() } },
      orderBy: { fechaInicio: 'asc' },
    }),
    prisma.documento.findMany({
      where: { comunidadId: cId },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
    m.viviendaId
      ? prisma.cuota.aggregate({
          where: { viviendaId: m.viviendaId, estado: { in: ['PENDIENTE', 'VENCIDA'] } },
          _sum: { importe: true },
        })
      : Promise.resolve({ _sum: { importe: 0 } } as { _sum: { importe: number | null } }),
    computeSaldoCuenta(cId),
    prisma.evento.findFirst({
      where: { comunidadId: cId, fechaInicio: { gte: new Date() } },
      orderBy: { fechaInicio: 'asc' },
    }),
    prisma.notificacion.count({ where: { usuarioId: u.id, leida: false } }),
  ]);

  const deuda = Number(miSaldo._sum.importe ?? 0);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div>
        <h1 className="page-title">
          Hola, <span className="text-gradient">{u.name?.split(' ')[0] ?? 'vecino'}</span> 👋
        </h1>
        <p className="page-subtitle">
          Aquí tienes un resumen de tu comunidad <span className="font-medium text-slate-700">{m.comunidad.nombre}</span>.
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat
          icon="💰"
          title="Saldo comunidad"
          value={fmtEUR(saldoCuenta)}
          link="/finanzas"
          tone="brand"
        />
        <Stat
          icon={deuda > 0 ? '⚠️' : '✅'}
          title="Mi deuda"
          value={fmtEUR(deuda)}
          link="/finanzas"
          tone={deuda > 0 ? 'red' : 'green'}
        />
        <Stat
          icon="🛠️"
          title="Incidencias"
          value={String(incPendientes)}
          subtitle="pendientes"
          link="/incidencias"
          tone={incPendientes > 0 ? 'amber' : 'slate'}
        />
        <Stat
          icon="📅"
          title="Próx. reunión"
          value={proxReunion ? fmtFechaCorta(proxReunion.fechaInicio) : '—'}
          subtitle={proxReunion?.titulo}
          link="/calendario"
          tone="slate"
        />
      </div>

      {/* Two-column content */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Quick actions card (gradient) */}
        <section className="card-gradient lg:col-span-1">
          <h2 className="section-title mb-4">⚡ Accesos rápidos</h2>
          <div className="grid grid-cols-2 gap-2">
            <QuickAction href="/incidencias/nueva" icon="🛠️" label="Nueva incidencia" />
            <QuickAction href="/calendario/nueva" icon="📅" label="Convocar junta" />
            <QuickAction href="/votaciones" icon="🗳️" label="Votaciones" />
            <QuickAction href="/reservas" icon="🏊" label="Reservar zona" />
            <QuickAction href="/foro" icon="💭" label="Ir al foro" />
            <QuickAction href="/chat" icon="💬" label="Chat" />
          </div>
        </section>

        {/* Próximos eventos / reunión */}
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title">🗓️ Lo que viene</h2>
            <Link href="/calendario" className="text-xs font-medium text-brand-700 hover:text-brand-600">Ver todo →</Link>
          </div>
          <ul className="space-y-3">
            {proxReunion && (
              <Timeline
                icon="📅"
                tone="brand"
                title={proxReunion.titulo}
                meta={`Junta ${proxReunion.tipo.toLowerCase()} · ${fmtFecha(proxReunion.fechaInicio)}`}
                href={`/calendario/${proxReunion.id}`}
              />
            )}
            {proxEvento && (
              <Timeline
                icon="🎉"
                tone="success"
                title={proxEvento.titulo}
                meta={`Evento social · ${fmtFecha(proxEvento.fechaInicio)} · ${proxEvento.lugar}`}
                href={`/eventos/${proxEvento.id}`}
              />
            )}
            {notisNoLeidas > 0 && (
              <Timeline
                icon="🔔"
                tone="warning"
                title={`Tienes ${notisNoLeidas} notificación(es) sin leer`}
                meta="Revisa los avisos importantes de tu comunidad"
                href="/notificaciones"
              />
            )}
            {!proxReunion && !proxEvento && notisNoLeidas === 0 && (
              <li className="text-sm text-slate-500 py-6 text-center">
                ✨ No hay nada urgente. ¡Disfruta del día!
              </li>
            )}
          </ul>
        </section>
      </div>

      {/* Documentos recientes */}
      <section className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">📁 Documentos recientes</h2>
          <Link href="/documentos" className="text-xs font-medium text-brand-700 hover:text-brand-600">Ver todos →</Link>
        </div>
        {docsRecientes.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No hay documentos todavía.</p>
        ) : (
          <ul className="grid sm:grid-cols-2 gap-2">
            {docsRecientes.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 transition-colors">
                <span className="grid place-items-center w-9 h-9 rounded-lg bg-brand-50 text-brand-700 text-base">
                  📄
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 truncate">{d.titulo}</p>
                  <p className="text-xs text-slate-500">{d.categoria} · {new Date(d.createdAt).toLocaleDateString('es-ES')}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* -------------------- Subcomponents -------------------- */

function Stat({
  icon, title, value, subtitle, link, tone = 'slate',
}: {
  icon?: string;
  title: string;
  value: string;
  subtitle?: string;
  link?: string;
  tone?: 'slate' | 'brand' | 'red' | 'green' | 'amber';
}) {
  const toneMap: Record<string, { value: string; chip: string }> = {
    slate: { value: 'text-slate-900', chip: 'bg-slate-100 text-slate-600' },
    brand: { value: 'text-brand-700', chip: 'bg-brand-100 text-brand-700' },
    red:   { value: 'text-red-600',   chip: 'bg-red-100 text-red-600' },
    green: { value: 'text-emerald-600', chip: 'bg-emerald-100 text-emerald-700' },
    amber: { value: 'text-amber-600', chip: 'bg-amber-100 text-amber-700' },
  };
  const t = toneMap[tone];
  const inner = (
    <div className="card-hover h-full">
      <div className="flex items-start justify-between">
        <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">{title}</p>
        {icon && (
          <span className={`grid place-items-center w-8 h-8 rounded-lg ${t.chip} text-base`}>{icon}</span>
        )}
      </div>
      <p className={`text-2xl md:text-3xl font-bold mt-2 ${t.value} tracking-tight`}>{value}</p>
      {subtitle && <p className="text-xs text-slate-500 mt-1 truncate">{subtitle}</p>}
    </div>
  );
  return link ? <Link href={link}>{inner}</Link> : inner;
}

function QuickAction({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link
      href={href}
      className="group flex flex-col items-start gap-1.5 p-3 rounded-lg bg-white/70 border border-white hover:bg-white hover:shadow-sm transition-all"
    >
      <span className="text-xl">{icon}</span>
      <span className="text-xs font-medium text-slate-800 group-hover:text-brand-700">{label}</span>
    </Link>
  );
}

function Timeline({
  icon, tone, title, meta, href,
}: { icon: string; tone: 'brand' | 'success' | 'warning'; title: string; meta: string; href?: string }) {
  const toneMap = {
    brand: 'bg-brand-50 text-brand-700 ring-brand-200',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  } as const;
  const inner = (
    <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors -mx-3">
      <span className={`grid place-items-center w-10 h-10 rounded-lg ring-1 ring-inset ${toneMap[tone]} text-lg shrink-0`}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-900 truncate">{title}</p>
        <p className="text-xs text-slate-500 mt-0.5">{meta}</p>
      </div>
      {href && <span className="text-slate-400 text-sm">→</span>}
    </div>
  );
  return href ? <li><Link href={href}>{inner}</Link></li> : <li>{inner}</li>;
}

async function computeSaldoCuenta(comunidadId: string): Promise<number> {
  const cuenta = await prisma.cuentaComunidad.findUnique({
    where: { comunidadId },
    include: { movimientos: true },
  });
  if (!cuenta) return 0;
  const sum = cuenta.movimientos.reduce(
    (acc, m) => acc + (m.tipo === 'INGRESO' ? m.importe : -m.importe),
    0
  );
  return cuenta.saldoInicial + sum;
}

function fmtEUR(n: number | null | undefined) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Number(n ?? 0));
}
function fmtFecha(d: Date) {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}
function fmtFechaCorta(d: Date) {
  return new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short' }).format(d);
}
