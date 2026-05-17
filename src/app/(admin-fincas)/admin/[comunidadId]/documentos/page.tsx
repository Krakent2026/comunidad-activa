import { prisma } from '@/lib/prisma';
import { requireAdminComunidad } from '@/lib/admin-permissions';
import { subirDocumentoAdminAction, eliminarDocumentoAdminAction } from '../../actions';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function AdminDocumentos({ params }: { params: Promise<{ comunidadId: string }> }) {
  const { comunidadId } = await params;
  await requireAdminComunidad(comunidadId);

  const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } });
  if (!comunidad) notFound();

  const documentos = await prisma.documento.findMany({
    where: { comunidadId },
    include: { subidoPor: { select: { nombre: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const categorias = ['ACTA', 'ESTATUTOS', 'CONTRATO', 'SEGURO', 'OTROS'];
  const catColor: Record<string, string> = {
    ACTA: 'bg-blue-100 text-blue-700',
    ESTATUTOS: 'bg-purple-100 text-purple-700',
    CONTRATO: 'bg-emerald-100 text-emerald-700',
    SEGURO: 'bg-amber-100 text-amber-700',
    OTROS: 'bg-slate-100 text-slate-600',
  };
  const catIcon: Record<string, string> = {
    ACTA: '📝', ESTATUTOS: '📜', CONTRATO: '📑', SEGURO: '🛡️', OTROS: '📄',
  };

  const porCat = categorias.map((cat) => ({ cat, docs: documentos.filter((d) => d.categoria === cat) }));

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/admin/${comunidadId}`} className="text-sm text-emerald-600 hover:underline">← {comunidad.nombre}</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">📄 Documentos</h1>
      </div>

      <div className="grid grid-cols-5 gap-3">
        {porCat.map(({ cat, docs }) => (
          <div key={cat} className="card p-3 text-center">
            <p className="text-xl">{catIcon[cat]}</p>
            <p className="text-lg font-bold text-slate-700">{docs.length}</p>
            <p className="text-[10px] text-slate-500 uppercase">{cat}</p>
          </div>
        ))}
      </div>

      <details className="card p-5" open>
        <summary className="font-semibold text-slate-900 cursor-pointer">📤 Subir documento (acta, contrato, seguro...)</summary>
        <form action={subirDocumentoAdminAction} encType="multipart/form-data" className="space-y-3 mt-4">
          <input type="hidden" name="comunidadId" value={comunidadId} />
          <input name="titulo" placeholder="Título del documento" className="input" required />
          <select name="categoria" className="input" required>
            {categorias.map((c) => <option key={c} value={c}>{catIcon[c]} {c}</option>)}
          </select>
          <input name="archivo" type="file" className="input" required accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt" />
          <p className="text-xs text-slate-500">PDF, imágenes, Word o TXT. Máx. 10 MB.</p>
          <button type="submit" className="btn-primary w-full">Subir documento</button>
        </form>
      </details>

      {porCat.map(({ cat, docs }) => docs.length > 0 && (
        <div key={cat} className="card p-5">
          <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <span>{catIcon[cat]}</span> {cat}
            <span className={`text-xs px-2 py-0.5 rounded-full ${catColor[cat]}`}>{docs.length}</span>
          </h2>
          <div className="space-y-2">
            {docs.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-lg">{catIcon[doc.categoria]}</span>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{doc.titulo}</p>
                    <p className="text-xs text-slate-400">
                      {doc.subidoPor.nombre} · {new Date(doc.createdAt).toLocaleDateString('es-ES')} · {(doc.size / 1024).toFixed(0)} KB
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a href={doc.storedPath} target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1 rounded bg-blue-100 text-blue-700 hover:bg-blue-200">
                    Descargar
                  </a>
                  <form action={eliminarDocumentoAdminAction}>
                    <input type="hidden" name="id" value={doc.id} />
                    <button type="submit" className="text-xs px-3 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200">🗑️</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {documentos.length === 0 && (
        <div className="card p-8 text-center text-slate-500">
          <p className="text-4xl mb-3">📄</p>
          <p>No hay documentos subidos todavía</p>
        </div>
      )}
    </div>
  );
}
