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
  ] = await Promise.all([
    prisma.incidencia.count({ where: { comunidadId: cId, estado: 'PENDIENTE' } }),
    prisma.reunion.findFirst({
      where: { comunidadId: cId, fechaInicio: { gte: new Date() } },
      orderBy: { fechaInicio: 'asc' },
    }),
    prisma.documento.findMany({
      where: { comunidadId: cId },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    m.viviendaId
      ? prisma.cuota.aggregate({
          where: { viviendaId: m.viviendaId, estado: { in: ['PENDIENTE', 'VENCIDA'] } },
          _sum: { importe: true },
        })
      : Promise.resolve({ _sum: { importe: 0 } } as { _sum: { importe: number | null } }),
    computeSaldoCuenta(cId),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Hola, {u.name?.split(' ')[0]} 👋</h1>

      <div className="grid md:grid-cols-4 gap-4">
        <Stat title="Saldo cuenta comunidad" value={fmtEUR(saldoCuenta)} link="/finanzas" tone="brand" />
        <Stat title="Mi deuda pendiente" value={fmtEUR(miSaldo._sum.importe ?? 0)} link="/finanzas" tone={Number(miSaldo._sum.importe ?? 0) > 0 ? 'red' : 'green'} />
        <Stat title="Incidencias pendientes" value={String(incPendientes)} link="/incidencias" />
        <Stat title="Próxima reunión" value={proxReunion ? fmtFecha(proxReunion.fechaInicio) : '—'} link="/calendario" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold mb-3">📁 Documentos recientes</h2>
          {docsRecientes.length === 0 ? (
            <p className="text-sm text-slate-500">No hay documentos.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {docsRecientes.map((d) => (
                <li key={d.id} className="flex justify-between">
                  <span>{d.titulo}</span>
                  <span className="text-slate-500">{d.categoria}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/documentos" className="btn-secondary mt-3 text-xs">Ver todos</Link>
        </div>

        <div className="card">
          <h2 className="font-semibold mb-3">⚡ Accesos rápidos</h2>
          <div className="grid grid-cols-2 gap-2">
            <Link className="btn-secondary" href="/incidencias/nueva">+ Nueva incidencia</Link>
            <Link className="btn-secondary" href="/calendario/nueva">+ Convocar reunión</Link>
            <Link className="btn-secondary" href="/documentos">📁 Documentos</Link>
            <Link className="btn-secondary" href="/directorio">📞 Contactos</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  title, value, link, tone = 'slate',
}: { title: string; value: string; link?: string; tone?: 'slate' | 'brand' | 'red' | 'green' }) {
  const colors: Record<string, string> = {
    slate: 'text-slate-900',
    brand: 'text-brand-700',
    red: 'text-red-600',
    green: 'text-emerald-600',
  };
  const inner = (
    <div className="card">
      <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
      <p className={`text-2xl font-bold mt-1 ${colors[tone]}`}>{value}</p>
    </div>
  );
  return link ? <Link href={link}>{inner}</Link> : inner;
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
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n ?? 0));
}
function fmtFecha(d: Date) {
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}
