import { crearIncidenciaAction } from '../actions';

const CATS = [
  ['FONTANERIA','Fontanería'],['ELECTRICIDAD','Electricidad'],['ASCENSOR','Ascensor'],
  ['LIMPIEZA','Limpieza'],['JARDINERIA','Jardinería'],['RUIDOS','Ruidos'],
  ['SEGURIDAD','Seguridad'],['OTROS','Otros'],
];

export default function NuevaIncidenciaPage() {
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Nueva incidencia</h1>
      <form action={crearIncidenciaAction} className="card space-y-4">
        <div><label className="label">Título</label><input className="input" name="titulo" required /></div>
        <div>
          <label className="label">Categoría</label>
          <select className="input" name="categoria" required>
            {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div><label className="label">Ubicación (opcional)</label><input className="input" name="ubicacion" placeholder="Portal A, garaje, ascensor 2..." /></div>
        <div>
          <label className="label">Descripción</label>
          <textarea className="input min-h-32" name="descripcion" required />
        </div>
        <button className="btn-primary w-full">Crear incidencia</button>
      </form>
    </div>
  );
}
