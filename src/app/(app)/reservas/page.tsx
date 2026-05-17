import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isPresidente } from '@/lib/permissions';
import { crearZonaAction } from '../finanzas/actions-fase4';
import BookingPicker from './BookingPicker';
import MisReservasList from './MisReservasList';
import ZonaAdminBar from './ZonaAdminBar';

const ERROR_MESSAGES: Record<string, (q: URLSearchParams) => string> = {
  'zona-no-disponible': () => 'La zona seleccionada no está disponible.',
  'rango-invalido': () => 'El rango horario no es válido (la fin debe ser posterior al inicio).',
  pasado: () => 'No puedes reservar en un horario pasado.',
  'sin-comunidad': () => 'No tienes una comunidad activa.',
  'sin-permisos': () => 'No tienes permisos para modificar esta reserva.',
  'no-encontrada': () => 'Reserva no encontrada.',
  'fuera-horario': (q) =>
    `Fuera del horario permitido. La zona abre de ${q.get('apertura')} a ${q.get('cierre')}.`,
  ocupado: () =>
    'Ese horario ya está ocupado por otra reserva. Elige otro hueco disponible en el calendario.',
  personas: (q) =>
    `El número de personas debe estar entre ${q.get('min')} y ${q.get('max')}.`,
};

export default async function ReservasPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    ok?: string;
    zonaId?: string;
    apertura?: string;
    cierre?: string;
    max?: string;
    min?: string;
  }>;
}) {
  const sp = await searchParams;
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const presi = isPresidente(m.rol);

  // Ventana de slots: hoy + 60 días
  const desde = new Date();
  desde.setHours(0, 0, 0, 0);
  const hasta = new Date(desde);
  hasta.setDate(hasta.getDate() + 60);

  const [zonas, reservasZonas, misReservas, todas] = await Promise.all([
    prisma.zonaComun.findMany({
      where: { comunidadId: m.comunidadId, activa: true },
      orderBy: { nombre: 'asc' },
    }),
    prisma.reserva.findMany({
      where: {
        zona: { comunidadId: m.comunidadId },
        estado: 'CONFIRMADA',
        inicio: { gte: desde, lte: hasta },
      },
      include: { usuario: { select: { nombre: true } } },
    }),
    prisma.reserva.findMany({
      where: { usuarioId: u.id, estado: 'CONFIRMADA', fin: { gte: new Date() } },
      include: { zona: true },
      orderBy: { inicio: 'asc' },
    }),
    prisma.reserva.findMany({
      where: {
        zona: { comunidadId: m.comunidadId },
        estado: 'CONFIRMADA',
        fin: { gte: new Date() },
      },
      include: { zona: true, usuario: true },
      orderBy: { inicio: 'asc' },
      take: 30,
    }),
  ]);

  const reservasPorZona = new Map<string, typeof reservasZonas>();
  for (const r of reservasZonas) {
    if (!reservasPorZona.has(r.zonaId)) reservasPorZona.set(r.zonaId, []);
    reservasPorZona.get(r.zonaId)!.push(r);
  }

  const errorMsg = sp.error
    ? (ERROR_MESSAGES[sp.error] ?? (() => 'Ha ocurrido un error al procesar la reserva.'))(
        new URLSearchParams(sp as Record<string, string>),
      )
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">🏊 Reservas de zonas comunes</h1>
        <p className="text-sm text-slate-500 mt-1">
          Reserva la sala común, piscina, pista u otras zonas según el calendario disponible.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          ⚠️ {errorMsg}
        </div>
      )}
      {sp.ok && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          ✅ {sp.ok === 'mod' ? 'Reserva modificada correctamente.' : 'Reserva confirmada correctamente.'}
        </div>
      )}

      {presi && (
        <details className="card">
          <summary className="cursor-pointer font-semibold">+ Crear nueva zona reservable</summary>
          <form action={crearZonaAction} className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="z-nombre">Nombre de la zona</label>
              <input id="z-nombre" className="input" name="nombre" placeholder="Sala común, piscina, pista pádel..." required />
            </div>
            <div>
              <label className="label" htmlFor="z-desc">Descripción (opcional)</label>
              <input id="z-desc" className="input" name="descripcion" placeholder="Información adicional para vecinos" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="z-open">Hora de apertura</label>
                <input id="z-open" className="input" name="horaApertura" type="time" defaultValue="08:00" />
              </div>
              <div>
                <label className="label" htmlFor="z-close">Hora de cierre</label>
                <input id="z-close" className="input" name="horaCierre" type="time" defaultValue="22:00" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="z-pmin">Personas mínimas por reserva</label>
                <input id="z-pmin" className="input" name="personasMin" type="number" defaultValue={1} min={1} max={500} />
              </div>
              <div>
                <label className="label" htmlFor="z-pmax">Personas máximas por reserva</label>
                <input id="z-pmax" className="input" name="personasMax" type="number" defaultValue={10} min={1} max={500} />
              </div>
            </div>
            <p className="text-[11px] text-slate-500 -mt-1">
              Rango de aforo permitido por reserva (ej.: pista de pádel 2–4 jugadores).
            </p>
            <button className="btn-primary">Crear zona</button>
          </form>
        </details>
      )}

      {zonas.length === 0 && (
        <p className="text-slate-500 text-sm">
          Aún no hay zonas comunes definidas. {presi && 'Crea una arriba.'}
        </p>
      )}

      <div className="space-y-3">
        {zonas.map((z) => {
          const rs = (reservasPorZona.get(z.id) ?? []).map((r) => ({
            id: r.id,
            inicio: r.inicio.toISOString(),
            fin: r.fin.toISOString(),
            usuarioId: r.usuarioId,
            usuarioNombre: r.usuario.nombre,
            personas: r.personas,
          }));
          return (
            <details key={z.id} className="card" open={sp.zonaId === z.id}>
              <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="text-brand-600 mt-0.5 transition-transform inline-block">▶</span>
                  <div>
                    <h2 className="font-semibold text-slate-800">{z.nombre}</h2>
                    {z.descripcion && (
                      <p className="text-xs text-slate-500 mt-0.5">{z.descripcion}</p>
                    )}
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                      <span>🕐 {z.horaApertura}–{z.horaCierre}</span>
                      <span>👥 {z.personasMin}–{z.personasMax} personas</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  {presi && (
                    <ZonaAdminBar
                      zona={{
                        id: z.id,
                        nombre: z.nombre,
                        descripcion: z.descripcion,
                        horaApertura: z.horaApertura,
                        horaCierre: z.horaCierre,
                        personasMin: z.personasMin,
                        personasMax: z.personasMax,
                      }}
                    />
                  )}
                </div>
              </summary>

              <div className="mt-4 pt-4 border-t border-slate-100">
                <BookingPicker
                  zona={{
                    id: z.id,
                    nombre: z.nombre,
                    horaApertura: z.horaApertura,
                    horaCierre: z.horaCierre,
                    personasMin: z.personasMin,
                    personasMax: z.personasMax,
                  }}
                  reservas={rs}
                  currentUserId={u.id}
                  esPresidente={presi}
                />
              </div>
            </details>
          );
        })}
      </div>

      <section className="card">
        <h2 className="font-semibold mb-3">Mis próximas reservas</h2>
        <MisReservasList
          reservas={misReservas.map((r) => ({
            id: r.id,
            inicio: r.inicio.toISOString(),
            fin: r.fin.toISOString(),
            personas: r.personas,
            zona: {
              id: r.zona.id,
              nombre: r.zona.nombre,
              horaApertura: r.zona.horaApertura,
              horaCierre: r.zona.horaCierre,
              personasMin: r.zona.personasMin,
              personasMax: r.zona.personasMax,
            },
          }))}
        />
      </section>

      <section className="card">
        <h2 className="font-semibold mb-3">📅 Próximas reservas en la comunidad</h2>
        {todas.length === 0 ? (
          <p className="text-xs text-slate-500">Sin reservas próximas.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {todas.map((r) => (
              <li key={r.id} className="grid grid-cols-3 gap-2 border-b py-1.5 text-xs">
                <span className="font-medium text-slate-700">{r.zona.nombre}</span>
                <span className="text-slate-500">{r.usuario.nombre}</span>
                <span className="text-right text-slate-500">
                  {new Date(r.inicio).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
