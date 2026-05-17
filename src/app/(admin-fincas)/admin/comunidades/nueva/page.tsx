import { requireAdminUser } from '@/lib/admin-permissions';
import { crearComunidadAction } from '../../actions';
import { PROVINCIAS_ES, PAISES } from '@/lib/spain-locations';
import Link from 'next/link';

export default async function NuevaComunidadPage() {
  await requireAdminUser();
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link href="/admin/comunidades" className="text-sm text-emerald-600 hover:underline">← Comunidades</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">+ Nueva Comunidad</h1>
      </div>
      <form action={crearComunidadAction} className="card p-6 space-y-4">
        <div>
          <label className="text-sm font-medium text-slate-700">Nombre</label>
          <input name="nombre" className="input mt-1" placeholder="Residencial Las Encinas" required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700">CIF</label>
            <input name="cif" className="input mt-1" placeholder="H12345678" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">País</label>
            <select name="pais" className="input mt-1" defaultValue="España" required>
              {PAISES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700">Provincia</label>
            <select name="provincia" className="input mt-1" required defaultValue="">
              <option value="" disabled>— Selecciona —</option>
              {PROVINCIAS_ES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Municipio</label>
            <input name="ciudad" className="input mt-1" placeholder="Madrid" required />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700">CP</label>
            <input name="cp" className="input mt-1" placeholder="28001" required />
          </div>
          <div className="col-span-2">
            <label className="text-sm font-medium text-slate-700">Dirección</label>
            <input name="direccion" className="input mt-1" placeholder="Calle Mayor" required />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700">Número (opcional)</label>
          <input name="numero" className="input mt-1" placeholder="45" />
        </div>
        <p className="text-xs text-slate-500">Al crear la comunidad se te asignará automáticamente como administrador.</p>
        <button type="submit" className="btn-primary w-full">Crear comunidad</button>
      </form>
    </div>
  );
}
