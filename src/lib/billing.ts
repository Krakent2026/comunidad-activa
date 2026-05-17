/**
 * Lógica de facturación SaaS de la propia plataforma.
 * Una factura por comunidad y mes (periodo "YYYY-MM").
 *
 * Cadena de pagador (cascada):
 *   1. ADMIN_FINCAS  → cargo a la cuenta de la comunidad (movimiento GASTO).
 *   2. PRESIDENTE    → cargo personal o a cuenta comunidad si hay fondos.
 *   3. PROPIETARIOS  → reparto entre propietarios aprobados (split).
 */
export const TARIFA_BASE_POR_VIVIENDA = 1.5; // €/vivienda/mes (modo histórico)
export const TARIFA_BASE_POR_PROPIETARIO = 2.0; // €/propietario/mes (sugerida)
export const TARIFA_FIJA_SUGERIDA = 25.0; // € sugeridos para modo fijo
export const TARIFA_MINIMA_MENSUAL = 9.0; // mínimo €/mes por comunidad

export function calcularImporteMensual(numViviendas: number): number {
  const calc = numViviendas * TARIFA_BASE_POR_VIVIENDA;
  return Math.max(calc, TARIFA_MINIMA_MENSUAL);
}

/** Importe en función del nº de propietarios aprobados. Sin mínimo. */
export function calcularImportePorPropietario(numPropietarios: number, tarifa: number): number {
  return numPropietarios * tarifa;
}

/** Devuelve el periodo actual en formato "YYYY-MM". */
export function periodoActual(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Decide qué tipo de pagador tiene preferencia para una comunidad dada. */
export function decidirPagador(opts: {
  tieneAdminFincas: boolean;
  tienePresidente: boolean;
}): 'ADMIN_FINCAS' | 'PRESIDENTE' | 'PROPIETARIOS' {
  if (opts.tieneAdminFincas) return 'ADMIN_FINCAS';
  if (opts.tienePresidente) return 'PRESIDENTE';
  return 'PROPIETARIOS';
}
