import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { eliminarDocumentoAction, subirDocumentoAction } from './actions';

const CATS = ['ACTA','ESTATUTOS','CONTRATO','SEGURO','OTROS'];

function fmtSize(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export default async function DocumentosPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  const junta = isJunta(m.rol);
  const docs = await prisma.documento.findMany({
    where: { comunidadId: m.comunidadId },
    include: { subidoPor: true },
    orderBy: { createdAt: 'desc' },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Documentos</h1>

      {junta && (
        <form action={subirDocumentoAction} className="card grid md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="label">Título</label>
            <input className="input" name="titulo" required />
          </div>
          <div>
            <label className="label">Categoría</label>
            <select className="input" name="categoria">
              {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Archivo</label>
            <input className="input" name="archivo" type="file" required
              accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt" />
          </div>
          <button className="btn-primary md:col-span-4" type="submit">Subir documento</button>
        </form>
      )}

      {docs.length === 0 ? (
        <p className="text-slate-500 text-sm">No hay documentos.</p>
      ) : (
        <ul className="space-y-2">
          {docs.map((d) => (
            <li key={d.id} className="card flex items-center justify-between">
              <div>
                <p className="font-medium">{d.titulo}</p>
                <p className="text-xs text-slate-500">
                  {d.categoria} · {d.filename} · {fmtSize(d.size)} · subido por {d.subidoPor.nombre}
                </p>
              </div>
              <div className="flex gap-2">
                <a className="btn-secondary text-xs" href={d.storedPath} target="_blank" rel="noreferrer">
                  Ver / Descargar
                </a>
                {junta && (
                  <form action={eliminarDocumentoAction}>
                    <input type="hidden" name="id" value={d.id} />
                    <button className="btn-danger text-xs">Eliminar</button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
