import { redirect } from 'next/navigation';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { crearReunionAction } from '../actions';

export default async function NuevaReunionPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  if (!isJunta(m.rol)) redirect('/calendario');

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Convocar reunión</h1>
      <form action={crearReunionAction} className="card space-y-4">
        <div><label className="label">Título</label><input className="input" name="titulo" required /></div>
        <div>
          <label className="label">Tipo</label>
          <select className="input" name="tipo">
            <option value="ORDINARIA">Ordinaria</option>
            <option value="EXTRAORDINARIA">Extraordinaria</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Inicio</label><input className="input" name="fechaInicio" type="datetime-local" required /></div>
          <div><label className="label">Fin</label><input className="input" name="fechaFin" type="datetime-local" required /></div>
        </div>
        <div><label className="label">Lugar</label><input className="input" name="lugar" required placeholder="Sala social, online..." /></div>
        <div>
          <label className="label">Orden del día (una línea por punto)</label>
          <textarea className="input min-h-32" name="ordenDelDia" required defaultValue={'1. Lectura del acta anterior\n2. Cuentas\n3. Ruegos y preguntas'} />
        </div>
        <button className="btn-primary w-full">Convocar</button>
      </form>
    </div>
  );
}
