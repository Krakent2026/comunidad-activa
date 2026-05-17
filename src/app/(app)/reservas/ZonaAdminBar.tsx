'use client';

import { useState, useTransition } from 'react';
import { editarZonaAction, eliminarZonaAction } from '../finanzas/actions-fase4';

type Zona = {
  id: string;
  nombre: string;
  descripcion: string | null;
  horaApertura: string;
  horaCierre: string;
  personasMin: number;
  personasMax: number;
};

export default function ZonaAdminBar({ zona }: { zona: Zona }) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <div className="flex gap-2 ml-2" onClick={(e) => e.preventDefault()}>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setEditing(true);
          }}
          className="text-xs text-brand-700 hover:underline"
          title="Editar zona"
        >
          ✏️ Editar
        </button>
        <form
          action={(fd) => startTransition(() => eliminarZonaAction(fd))}
          onClick={(e) => e.stopPropagation()}
          onSubmit={(e) => {
            if (
              !confirm(
                `¿Eliminar la zona "${zona.nombre}"? Se cancelarán también sus reservas.`,
              )
            ) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="zonaId" value={zona.id} />
          <button className="text-xs text-red-700 hover:underline" title="Eliminar zona">
            🗑️ Eliminar
          </button>
        </form>
      </div>

      {editing && (
        <EditarZonaModal
          zona={zona}
          pending={pending}
          onClose={() => setEditing(false)}
          onSubmit={(fd) => startTransition(() => editarZonaAction(fd))}
        />
      )}
    </>
  );
}

function EditarZonaModal({
  zona,
  pending,
  onClose,
  onSubmit,
}: {
  zona: Zona;
  pending: boolean;
  onClose: () => void;
  onSubmit: (fd: FormData) => void;
}) {
  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-elevated max-w-md w-full p-5 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800">Editar zona — {zona.nombre}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg leading-none"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            onSubmit(fd);
            onClose();
          }}
          className="space-y-3"
        >
          <input type="hidden" name="zonaId" value={zona.id} />
          <div>
            <label className="label">Nombre</label>
            <input className="input" name="nombre" defaultValue={zona.nombre} required />
          </div>
          <div>
            <label className="label">Descripción</label>
            <input className="input" name="descripcion" defaultValue={zona.descripcion ?? ''} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Apertura</label>
              <input
                className="input"
                name="horaApertura"
                type="time"
                defaultValue={zona.horaApertura}
              />
            </div>
            <div>
              <label className="label">Cierre</label>
              <input
                className="input"
                name="horaCierre"
                type="time"
                defaultValue={zona.horaCierre}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Personas mín.</label>
              <input
                className="input"
                name="personasMin"
                type="number"
                min={1}
                defaultValue={zona.personasMin}
              />
            </div>
            <div>
              <label className="label">Personas máx.</label>
              <input
                className="input"
                name="personasMax"
                type="number"
                min={1}
                defaultValue={zona.personasMax}
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose} className="btn-ghost text-sm">
              Cancelar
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
