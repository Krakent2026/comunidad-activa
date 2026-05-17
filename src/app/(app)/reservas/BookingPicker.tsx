'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  reservarAction,
  modificarReservaAction,
  cancelarReservaAction,
} from '../finanzas/actions-fase4';

type Reserva = {
  id: string;
  inicio: string;
  fin: string;
  usuarioId: string;
  usuarioNombre?: string;
  personas?: number;
};

export type Zona = {
  id: string;
  nombre: string;
  horaApertura: string;
  horaCierre: string;
  personasMin: number;
  personasMax: number;
};

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function pad(n: number) {
  return String(n).padStart(2, '0');
}
function ymd(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fmtMin(m: number) {
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
function startOfWeek(d: Date) {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  const dow = (out.getDay() + 6) % 7;
  out.setDate(out.getDate() - dow);
  return out;
}
function addDays(d: Date, n: number) {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}
function parseHM(s: string) {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
}

type ModalState =
  | { mode: 'create'; dayISO: string; startMin: number }
  | { mode: 'edit'; reserva: Reserva }
  | { mode: 'cancel-other'; reserva: Reserva };

export default function BookingPicker({
  zona,
  reservas,
  currentUserId,
  esPresidente,
}: {
  zona: Zona;
  reservas: Reserva[];
  currentUserId: string;
  esPresidente: boolean;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [weekStart, setWeekStart] = useState<Date>(startOfWeek(today));
  const [personas, setPersonas] = useState<number>(zona.personasMin);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [pending, startTransition] = useTransition();

  const openMin = parseHM(zona.horaApertura);
  const closeMin = parseHM(zona.horaCierre);

  const hourRows = useMemo(() => {
    const startHour = Math.floor(openMin / 60);
    const endHour = Math.ceil(closeMin / 60);
    const out: number[] = [];
    for (let h = startHour; h < endHour; h++) out.push(h * 60);
    return out;
  }, [openMin, closeMin]);

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );
  const now = Date.now();

  function reservasEnRango(day: Date, startMin: number, rangeMin: number) {
    const ini = new Date(day);
    ini.setHours(0, 0, 0, 0);
    ini.setMinutes(startMin);
    const fin = new Date(ini);
    fin.setMinutes(fin.getMinutes() + rangeMin);
    return reservas.filter((r) => {
      const ri = new Date(r.inicio).getTime();
      const rf = new Date(r.fin).getTime();
      return ri < fin.getTime() && rf > ini.getTime();
    });
  }

  function checkConflicto(
    dayISO: string,
    hmIni: string,
    hmFin: string,
    excluirReservaId?: string,
  ): string | null {
    const ini = new Date(`${dayISO}T${hmIni}`);
    const fin = new Date(`${dayISO}T${hmFin}`);
    if (isNaN(ini.getTime()) || isNaN(fin.getTime())) return 'Fecha inválida.';
    if (fin <= ini) return 'La hora de fin debe ser posterior a la de inicio.';
    if (ini.getTime() < Date.now() - 60_000) return 'No puedes reservar en un horario pasado.';
    const iniMin = ini.getHours() * 60 + ini.getMinutes();
    const finMin = fin.getHours() * 60 + fin.getMinutes();
    if (iniMin < openMin || finMin > closeMin) {
      return `Fuera del horario de la zona (${zona.horaApertura}–${zona.horaCierre}).`;
    }
    if (personas < zona.personasMin || personas > zona.personasMax) {
      return `El número de personas debe estar entre ${zona.personasMin} y ${zona.personasMax}.`;
    }
    for (const r of reservas) {
      if (r.id === excluirReservaId) continue;
      if (
        new Date(r.inicio).getTime() < fin.getTime() &&
        new Date(r.fin).getTime() > ini.getTime()
      ) {
        return 'Ese horario solapa con otra reserva existente.';
      }
    }
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3 mb-2">
        <div className="flex-1 min-w-[180px]">
          <label className="label" htmlFor={`personas-${zona.id}`}>
            👥 Personas{' '}
            <span className="text-slate-400 font-normal">
              ({zona.personasMin}–{zona.personasMax} permitidas)
            </span>
          </label>
          <input
            id={`personas-${zona.id}`}
            className="input"
            type="number"
            min={zona.personasMin}
            max={zona.personasMax}
            value={personas}
            onChange={(e) => setPersonas(Number(e.target.value) || zona.personasMin)}
          />
        </div>
        <div>
          <label className="label">Semana</label>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn-ghost px-2 py-1.5"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
              title="Semana anterior"
            >
              ←
            </button>
            <input
              className="input w-[150px]"
              type="date"
              value={ymd(weekStart)}
              onChange={(e) => {
                const d = new Date(e.target.value);
                if (!isNaN(d.getTime())) setWeekStart(startOfWeek(d));
              }}
            />
            <button
              type="button"
              className="btn-ghost px-2 py-1.5"
              onClick={() => setWeekStart(addDays(weekStart, 7))}
              title="Semana siguiente"
            >
              →
            </button>
            <button
              type="button"
              className="btn-ghost px-2 py-1.5 text-xs"
              onClick={() => setWeekStart(startOfWeek(new Date()))}
              title="Ir a hoy"
            >
              hoy
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-white border border-brand-300 inline-block" />
          libre
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />
          tuya (clic para modificar)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-rose-100 border border-rose-300 inline-block" />
          ocupado
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" />
          no reservable
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="min-w-full text-[11px] border-collapse">
          <thead>
            <tr className="bg-slate-50 sticky top-0">
              <th className="px-2 py-1.5 text-left text-slate-500 font-medium w-[60px]">Hora</th>
              {days.map((d, i) => {
                const isToday = ymd(d) === ymd(today);
                return (
                  <th
                    key={i}
                    className={`px-2 py-1.5 text-center font-medium ${isToday ? 'text-brand-700 bg-brand-50' : 'text-slate-700'}`}
                  >
                    <div>{DIAS[i]}</div>
                    <div className="text-[10px] text-slate-400 font-normal">
                      {pad(d.getDate())}/{pad(d.getMonth() + 1)}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {hourRows.map((sm) => (
              <tr key={sm} className="border-t border-slate-100">
                <td className="px-2 py-1 text-slate-500 text-[10px] align-top">{fmtMin(sm)}</td>
                {days.map((day, di) => {
                  const cellStartMin = Math.max(sm, openMin);
                  const cellEndMin = Math.min(sm + 60, closeMin);
                  const cellOutOfHours = cellEndMin <= cellStartMin;

                  const cellIni = new Date(day);
                  cellIni.setHours(0, 0, 0, 0);
                  cellIni.setMinutes(cellStartMin);
                  const cellFin = new Date(cellIni);
                  cellFin.setMinutes(cellFin.getMinutes() + (cellEndMin - cellStartMin));

                  const past = cellFin.getTime() <= now;
                  const hits = cellOutOfHours
                    ? []
                    : reservasEnRango(day, cellStartMin, cellEndMin - cellStartMin);
                  const mineHit = hits.find((h) => h.usuarioId === currentUserId);
                  const otherHit = hits.find((h) => h.usuarioId !== currentUserId);

                  let cls = 'bg-white hover:bg-brand-50 cursor-pointer';
                  let title = 'Disponible — pulsa para reservar';
                  let label: React.ReactNode = null;
                  let onClick: (() => void) | undefined = () =>
                    setModal({ mode: 'create', dayISO: ymd(day), startMin: cellStartMin });

                  if (cellOutOfHours) {
                    cls = 'bg-slate-100 cursor-not-allowed';
                    title = 'Fuera de horario';
                    onClick = undefined;
                  } else if (past) {
                    cls = 'bg-slate-50 text-slate-300 cursor-not-allowed';
                    title = 'Pasado';
                    onClick = undefined;
                  } else if (mineHit) {
                    const ri = new Date(mineHit.inicio);
                    const rf = new Date(mineHit.fin);
                    cls = 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 cursor-pointer';
                    title = 'Tu reserva — pulsa para modificar';
                    label = (
                      <span className="text-[10px] font-medium">
                        {pad(ri.getHours())}:{pad(ri.getMinutes())}–{pad(rf.getHours())}:{pad(rf.getMinutes())}
                      </span>
                    );
                    onClick = () => setModal({ mode: 'edit', reserva: mineHit });
                  } else if (otherHit) {
                    const ri = new Date(otherHit.inicio);
                    const rf = new Date(otherHit.fin);
                    cls = esPresidente
                      ? 'bg-rose-100 text-rose-700 hover:bg-rose-200 cursor-pointer'
                      : 'bg-rose-100 text-rose-700 cursor-not-allowed';
                    title = `Ocupado por ${otherHit.usuarioNombre ?? 'otro vecino'}${esPresidente ? ' — pulsa para cancelar' : ''}`;
                    label = (
                      <span className="text-[10px] font-medium">
                        {pad(ri.getHours())}:{pad(ri.getMinutes())}–{pad(rf.getHours())}:{pad(rf.getMinutes())}
                      </span>
                    );
                    onClick = esPresidente
                      ? () => setModal({ mode: 'cancel-other', reserva: otherHit })
                      : undefined;
                  }

                  return (
                    <td
                      key={di}
                      className={`text-center align-middle border-l border-slate-100 transition ${cls}`}
                      style={{ height: 36 }}
                      title={title}
                      onClick={onClick}
                    >
                      {label}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && modal.mode === 'create' && (
        <ReservaModal
          mode="create"
          zona={zona}
          dayISO={modal.dayISO}
          startISO={null}
          finISO={null}
          startMin={modal.startMin}
          personas={personas}
          pending={pending}
          checkConflicto={checkConflicto}
          onClose={() => setModal(null)}
          onSubmit={(fd) => startTransition(() => reservarAction(fd))}
        />
      )}

      {modal && modal.mode === 'edit' && (
        <ReservaModal
          mode="edit"
          reservaId={modal.reserva.id}
          zona={zona}
          dayISO={ymd(new Date(modal.reserva.inicio))}
          startISO={modal.reserva.inicio}
          finISO={modal.reserva.fin}
          startMin={null}
          personas={modal.reserva.personas ?? personas}
          pending={pending}
          checkConflicto={(d, i, f) => checkConflicto(d, i, f, modal.reserva.id)}
          onClose={() => setModal(null)}
          onSubmit={(fd) => startTransition(() => modificarReservaAction(fd))}
        />
      )}

      {modal && modal.mode === 'cancel-other' && (
        <CancelarOtroModal
          reserva={modal.reserva}
          zonaNombre={zona.nombre}
          pending={pending}
          onClose={() => setModal(null)}
          onSubmit={(fd) => startTransition(() => cancelarReservaAction(fd))}
        />
      )}
    </div>
  );
}

function ReservaModal({
  mode,
  reservaId,
  zona,
  dayISO,
  startISO,
  finISO,
  startMin,
  personas: personasInicial,
  pending,
  checkConflicto,
  onClose,
  onSubmit,
}: {
  mode: 'create' | 'edit';
  reservaId?: string;
  zona: Zona;
  dayISO: string;
  startISO: string | null;
  finISO: string | null;
  startMin: number | null;
  personas: number;
  pending: boolean;
  checkConflicto: (dayISO: string, hmIni: string, hmFin: string) => string | null;
  onClose: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  const initIni =
    startISO != null
      ? `${pad(new Date(startISO).getHours())}:${pad(new Date(startISO).getMinutes())}`
      : startMin != null
        ? fmtMin(startMin)
        : zona.horaApertura;
  const initFin =
    finISO != null
      ? `${pad(new Date(finISO).getHours())}:${pad(new Date(finISO).getMinutes())}`
      : startMin != null
        ? fmtMin(startMin + 60)
        : zona.horaCierre;

  const [hIni, setHIni] = useState(initIni);
  const [hFin, setHFin] = useState(initFin);
  const [personas, setPersonas] = useState(personasInicial);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (personas < zona.personasMin || personas > zona.personasMax) {
      setError(`El número de personas debe estar entre ${zona.personasMin} y ${zona.personasMax}.`);
      return;
    }
    const err = checkConflicto(dayISO, hIni, hFin);
    if (err) {
      setError(err);
      return;
    }
    const fd = new FormData(e.currentTarget);
    onSubmit(fd);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-elevated max-w-sm w-full p-5 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800">
            {mode === 'create' ? 'Nueva reserva' : 'Modificar reserva'} — {zona.nombre}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg leading-none"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <p className="text-xs text-slate-500 mb-3">
          {new Date(dayISO).toLocaleDateString('es-ES', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'create' ? (
            <input type="hidden" name="zonaId" value={zona.id} />
          ) : (
            <input type="hidden" name="reservaId" value={reservaId} />
          )}
          <input type="hidden" name="personas" value={personas} />
          <input type="hidden" name="inicio" value={`${dayISO}T${hIni}`} />
          <input type="hidden" name="fin" value={`${dayISO}T${hFin}`} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="m-ini">Inicio</label>
              <input
                id="m-ini"
                className="input"
                type="time"
                step={900}
                value={hIni}
                min={zona.horaApertura}
                max={zona.horaCierre}
                onChange={(e) => {
                  setHIni(e.target.value);
                  setError(null);
                }}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="m-fin">Fin</label>
              <input
                id="m-fin"
                className="input"
                type="time"
                step={900}
                value={hFin}
                min={zona.horaApertura}
                max={zona.horaCierre}
                onChange={(e) => {
                  setHFin(e.target.value);
                  setError(null);
                }}
                required
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="m-personas">
              👥 Personas <span className="text-slate-400 font-normal">({zona.personasMin}–{zona.personasMax})</span>
            </label>
            <input
              id="m-personas"
              className="input"
              type="number"
              min={zona.personasMin}
              max={zona.personasMax}
              value={personas}
              onChange={(e) => {
                setPersonas(Number(e.target.value) || zona.personasMin);
                setError(null);
              }}
              required
            />
          </div>

          <p className="text-[11px] text-slate-500">
            Horario permitido: {zona.horaApertura}–{zona.horaCierre}.
          </p>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              ⚠️ {error}
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose} className="btn-ghost text-sm">
              Cancelar
            </button>
            <button type="submit" disabled={pending} className="btn-primary text-sm">
              {pending ? 'Guardando…' : mode === 'create' ? 'Confirmar reserva' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CancelarOtroModal({
  reserva,
  zonaNombre,
  pending,
  onClose,
  onSubmit,
}: {
  reserva: Reserva;
  zonaNombre: string;
  pending: boolean;
  onClose: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  const [motivo, setMotivo] = useState('');

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-elevated max-w-sm w-full p-5 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-semibold text-slate-800 mb-2">Cancelar reserva</h3>
        <p className="text-xs text-slate-500 mb-3">
          {zonaNombre} — {reserva.usuarioNombre ?? 'Vecino'} ·{' '}
          {new Date(reserva.inicio).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            onSubmit(fd);
            onClose();
          }}
          className="space-y-3"
        >
          <input type="hidden" name="reservaId" value={reserva.id} />
          <div>
            <label className="label" htmlFor="m-motivo">Motivo (se enviará al vecino por chat)</label>
            <textarea
              id="m-motivo"
              name="motivo"
              className="input min-h-[80px]"
              placeholder="Ej.: La piscina permanecerá cerrada por mantenimiento."
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Al confirmar, se notificará al vecino y se le enviará un mensaje en su chat con el motivo.
          </p>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose} className="btn-ghost text-sm">
              Volver
            </button>
            <button type="submit" disabled={pending} className="btn-danger text-sm">
              {pending ? 'Cancelando…' : 'Cancelar reserva'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
