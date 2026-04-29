import { crearEventoAction } from '../actions';

export default function NuevoEventoPage() {
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Nuevo evento</h1>
      <form action={crearEventoAction} className="card space-y-4">
        <div><label className="label">Título</label><input className="input" name="titulo" required /></div>
        <div><label className="label">Lugar</label><input className="input" name="lugar" required placeholder="Sala social, terraza..." /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Inicio</label><input className="input" name="fechaInicio" type="datetime-local" required /></div>
          <div><label className="label">Fin</label><input className="input" name="fechaFin" type="datetime-local" required /></div>
        </div>
        <div>
          <label className="label">Capacidad <span className="text-slate-400">(vacío = ilimitada)</span></label>
          <input className="input" name="capacidad" type="number" min={1} />
        </div>
        <div><label className="label">Descripción</label><textarea className="input min-h-32" name="descripcion" required /></div>
        <button className="btn-primary w-full">Crear evento</button>
      </form>
    </div>
  );
}
