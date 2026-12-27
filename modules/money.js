// Multimoneda. COP es la moneda base del ciclo: `monto` siempre va en COP y queda congelado
// con la tasa del día; `moneda` + `montoOriginal` (en centavos) conservan lo que se escribió.
export const MONEDAS = ['COP', 'VES', 'USD', 'USDT'];

// Cada tasa = unidades de esa moneda por 1 USD. null = el usuario aún no la definió.
export const TASAS_INICIALES = { COP: null, VES_BCV: null, VES_P2P: null, USDT: 1, vesActiva: 'VES_BCV', actualizado: {} };

export const aCentavos = (n) => Math.round(Number(n) * 100);
export const deCentavos = (c) => c / 100;

export function tasaDe(moneda, tasas) {
  if (moneda === 'USD') return 1;
  const v = Number(tasas?.[moneda === 'VES' ? tasas.vesActiva : moneda]);
  return v > 0 ? v : null;
}

// Devuelve null si falta alguna tasa: es preferible a mostrar una cifra inventada.
export function convertir(monto, de, a, tasas) {
  if (de === a) return monto;
  const t1 = tasaDe(de, tasas);
  const t2 = tasaDe(a, tasas);
  return t1 && t2 ? (monto / t1) * t2 : null;
}

export function fijarTasa(tasas, clave, valor, ahora = Date.now()) {
  return { ...tasas, [clave]: Number(valor) > 0 ? Number(valor) : null, actualizado: { ...tasas.actualizado, [clave]: ahora } };
}

export function formatear(monto, moneda) {
  const dec = moneda === 'COP' ? 0 : 2;
  const simbolo = { COP: '$', VES: 'Bs ', USD: 'US$', USDT: 'USDT ' }[moneda];
  return simbolo + new Intl.NumberFormat('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(monto);
}

// Movimientos de la versión 1: todos estaban en COP.
export const migrarMovimiento = (m) =>
  m.moneda ? m : { ...m, moneda: 'COP', montoOriginal: aCentavos(m.monto), tasa: 1, cuentaId: null };

// Saldo en la moneda de la cuenta. El ahorro no se resta: es dinero apartado, no gastado.
export const saldoCuenta = (cuenta, movimientos, transferencias = []) => {
  const base = movimientos.reduce((s, m) => {
    if (m.cuentaId !== cuenta.id || m.tipo === 'ahorro') return s;
    return s + (m.tipo === 'cobro' ? 1 : -1) * m.montoOriginal;
  }, aCentavos(cuenta.saldoInicial));
  return transferencias.reduce((s, t) => s + (t.a === cuenta.id ? t.entra : 0) - (t.de === cuenta.id ? t.sale : 0), base) / 100;
};
