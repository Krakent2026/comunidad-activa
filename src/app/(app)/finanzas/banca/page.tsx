import { prisma } from '@/lib/prisma';
import { requireUser, getActiveMembership, isPresidenteOTesorero } from '@/lib/permissions';
import { conectarBancoAction, sincronizarBancoAction } from '../actions-fase4';

export default async function BancaPage() {
  const u = await requireUser();
  const m = (await getActiveMembership(u.id))!;
  if (!isPresidenteOTesorero(m.rol)) {
    return <p className="card text-sm">Solo presidente o tesorero pueden gestionar la banca PSD2.</p>;
  }

  const conexiones = await prisma.conexionBancaria.findMany({
    where: { comunidadId: m.comunidadId },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🏦 Banca PSD2</h1>
      <div className="card text-xs bg-amber-50 border border-amber-200">
        ⚠️ <b>Modo demostración:</b> en producción, la conexión usaría un AISP/PISP regulado (TrueLayer, GoCardless, Fintecture, Tink). Aquí simulamos importación de movimientos.
      </div>

      <section className="card">
        <h2 className="font-semibold mb-3">Conectar nueva cuenta bancaria</h2>
        <form action={conectarBancoAction} className="space-y-3">
          <div>
            <label className="label">Banco</label>
            <select className="input" name="banco" required>
              <option value="BBVA">BBVA</option>
              <option value="SANTANDER">Santander</option>
              <option value="CAIXA">CaixaBank</option>
              <option value="SABADELL">Sabadell</option>
              <option value="ING">ING</option>
              <option value="OTRO">Otro</option>
            </select>
          </div>
          <div>
            <label className="label">IBAN</label>
            <input className="input" name="iban" placeholder="ES00 0000 0000 0000 0000 0000" required />
          </div>
          <button className="btn-primary">Conectar (simulado)</button>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Cuentas conectadas</h2>
        {conexiones.length === 0 && <p className="text-sm text-slate-500">Sin conexiones aún.</p>}
        {conexiones.map((c) => (
          <div key={c.id} className="card flex items-center justify-between">
            <div>
              <p className="font-medium">{c.banco}</p>
              <p className="text-xs text-slate-500">{c.ibanEnmascarado}</p>
              <p className="text-xs text-slate-500">
                Última sync: {c.ultimaSync ? new Date(c.ultimaSync).toLocaleString('es-ES') : 'nunca'}
              </p>
            </div>
            <form action={sincronizarBancoAction}>
              <input type="hidden" name="conexionId" value={c.id} />
              <button className="btn-secondary text-sm">🔄 Sincronizar movimientos</button>
            </form>
          </div>
        ))}
      </section>
    </div>
  );
}
