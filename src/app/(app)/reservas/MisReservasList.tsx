'use client';

import { useState, useTransition } from 'react';
import { cancelarReservaAction, modificarReservaAction } from '../finanzas/actions-fase4';

type ReservaItem = {
  id: string;
  inicio: string;
  fin: string;
  personas: number;
  zona: {
    id: string;
    nombre: string;
    horaApertura: string;
    horaCierre: string;
    personasMin: number;
    personasMax: number;
  };
};

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export default function MisReservasList({ reservas }: { reservas: ReservaItem[] }) {
  const [editId, setEditId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (reservas.length === 0) {
    return <p className="text-sm text-slate-500">No tienes reservas activas.</p>;
  }

  const editing = reservas.find((r) => r.id === editId) ?? null;

  return (
    <>
      <ul className="space-y-2 text-sm">
        {reservas.map((r) => (
          <li key={r.id} className="flex flex-wrap justify-between items-center gap-2 border-b py-2">
            <span>
              <b>{r.zona.nombre}</b> —{' '}
              {new Date(r.inicio).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}
              {' → '}
              {new Date(r.fin).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
              {' · '}
              <span className="text-slate-500">{r.personas} pers.</span>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditId(r.id)}
                className="text-xs text-brand-700 hover:underline"
              >
                Modificar
              </button>
              <form
                action={(fd) => startTransition(() => cancelarReservaAction(fd))}
                onSubmit={(e) => {
                  if (!confirm('¿Seguro que quieres cancelar esta reserva?')) e.preventDefault();
                }}
              >
                <input type="hidden" name="reservaId" value={r.id} />
                <button className="text-xs text-red-700 hover:underline">Cancelar</button>
              </form>
            </div>
          </li>
        ))}
      </ul>

      {editing && (
        <EditarMiReservaModal
          reserva={editing}
          pending={pending}
          onClose={() => setEditId(null)}
          onSubmit={(fd) => startTransition(() => modificarReservaAction(fd))}
        />
      )}
    </>
  );
}

function EditarMiReservaModal({
  reserva,
  pending,
  onClose,
  onSubmit,
}: {
  reserva: ReservaItem;
  pending: boolean;
  onClose: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  const ini = new Date(reserva.inicio);
  const fin = new Date(reserva.fin);
  const dayISO = `${ini.getFullYear()}-${pad(ini.getMonth() + 1)}-${pad(ini.getDate())}`;
  const [hIni, setHIni] = useState(`${pad(ini.getHours())}:${pad(ini.getMinutes())}`);
  const [hFin, setHFin] = useState(`${pad(fin.getHours())}:${pad(fin.getMinutes())}`);
  const [personas, setPersonas] = useState(reserva.personas);
  const [error, setError] = useState<string | null>(null);

  const z = reserva.zona;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const i = new Date(`${dayISO}T${hIni}`);
    const f = new Date(`${dayISO}T${hFin}`);
    if (isNaN(i.getTime()) || isNaN(f.getTime()) || f <= i) {
      setError('La hora de fin debe ser posterior a la de inicio.');
      return;
    }
    const open = z.horaApertura.split(':').map(Number);
    const close = z.horaCierre.split(':').map(Number);
    const iniMin = i.getHours() * 60 + i.getMinutes();
    const finMin = f.getHours() * 60 + f.getMinutes();
    if (iniMin < open[0] * 60 + open[1] || finMin > close[0] * 60 + close[1]) {
      setError(`Fuera del horario de la zona (${z.horaApertura}–${z.horaCierre}).`);
      return;
    }
    if (personas < z.personasMin || personas > z.personasMax) {
      setError(`El número de personas debe estar entre ${z.personasMin} y ${z.personasMax}.`);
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
          <h3 className="font-semibold text-slate-800">Modificar reserva — {z.nombre}</h3>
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
          {ini.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="hidden" name="reservaId" value={reserva.id} />
          <input type="hidden" name="inicio" value={`${dayISO}T${hIni}`} />
          <input type="hidden" name="fin" value={`${dayISO}T${hFin}`} />
          <input type="hidden" name="personas" value={personas} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor={`mr-ini-${reserva.id}`}>Inicio</label>
              <input
                id={`mr-ini-${reserva.id}`}
                className="input"
                type="time"
                step={900}
                value={hIni}
                min={z.horaApertura}
                max={z.horaCierre}
                onChange={(e) => {
                  setHIni(e.target.value);
                  setError(null);
                }}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor={`mr-fin-${reserva.id}`}>Fin</label>
              <input
                id={`mr-fin-${reserva.id}`}
                className="input"
                type="time"
                step={900}
                value={hFin}
                min={z.horaApertura}
                max={z.horaCierre}
                onChange={(e) => {
                  setHFin(e.target.value);
                  setError(null);
                }}
                required
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor={`mr-pers-${reserva.id}`}>
              👥 Personas <span className="text-slate-400 font-normal">({z.personasMin}–{z.personasMax})</span>
            </label>
            <input
              id={`mr-pers-${reserva.id}`}
              className="input"
              type="number"
              min={z.personasMin}
              max={z.personasMax}
              value={personas}
              onChange={(e) => {
                setPersonas(Number(e.target.value) || z.personasMin);
                setError(null);
              }}
              required
            />
          </div>
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              ⚠️ {error}
            </div>
          )}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose} className="btn-ghost text-sm">
              Volver
            </button>
            <button type="submit" disabled={pending} className="btn-primary text-sm">
              {pending ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
