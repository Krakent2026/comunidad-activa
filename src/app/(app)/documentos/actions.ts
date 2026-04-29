'use server';

import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isJunta } from '@/lib/permissions';
import { revalidatePath } from 'next/cache';
import path from 'node:path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import { z } from 'zod';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set([
  'application/pdf',
  'image/png', 'image/jpeg', 'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const Schema = z.object({
  titulo: z.string().min(2),
  categoria: z.enum(['ACTA', 'ESTATUTOS', 'CONTRATO', 'SEGURO', 'OTROS']).default('OTROS'),
});

export async function subirDocumentoAction(formData: FormData) {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta puede subir documentos');
  const meta = Schema.parse({ titulo: formData.get('titulo'), categoria: formData.get('categoria') });
  const file = formData.get('archivo');
  if (!(file instanceof File) || file.size === 0) throw new Error('Archivo requerido');
  if (file.size > MAX_BYTES) throw new Error('Archivo demasiado grande (máx. 10 MB)');
  if (!ALLOWED.has(file.type)) throw new Error(`Tipo no permitido: ${file.type}`);

  const ext = path.extname(file.name).toLowerCase().replace(/[^.\w-]/g, '') || '';
  const safeName = crypto.randomBytes(12).toString('hex') + ext;
  const dir = path.join(process.cwd(), 'public', 'uploads', m.comunidadId);
  await fs.mkdir(dir, { recursive: true });
  const fullPath = path.join(dir, safeName);
  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, buf);

  await prisma.documento.create({
    data: {
      comunidadId: m.comunidadId,
      subidoPorId: u.id,
      titulo: meta.titulo,
      categoria: meta.categoria,
      filename: file.name,
      mimeType: file.type,
      size: file.size,
      storedPath: `/uploads/${m.comunidadId}/${safeName}`,
    },
  });
  revalidatePath('/documentos');
}

export async function eliminarDocumentoAction(formData: FormData) {
  const u = await requireUser();
  const m = await getActiveMembership(u.id);
  if (!m || !isJunta(m.rol)) throw new Error('Solo la junta');
  const id = String(formData.get('id'));
  const doc = await prisma.documento.findUnique({ where: { id } });
  if (!doc || doc.comunidadId !== m.comunidadId) throw new Error('No encontrado');
  await prisma.documento.delete({ where: { id } });
  try {
    await fs.unlink(path.join(process.cwd(), 'public', doc.storedPath));
  } catch { /* ignore */ }
  revalidatePath('/documentos');
}
