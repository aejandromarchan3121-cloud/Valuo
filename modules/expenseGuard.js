// Gestión de gastos: categorías, validación, pausa de impulsos, deshacer/borrar y desvíos.
import { repartoCiclo, gastosCiclo } from './budgetEngine';
import { aCentavos, convertir, tasaDe } from './money';

export const CATEGORIAS_GASTO = [
  { id: 'comida', label: 'Comida' },
  { id: 'bebidas', label: 'Bebidas / Alcohol' },
  { id: 'impulso', label: 'Impulso / Capricho' },
  { id: 'otros', label: 'Otros' },
];

export const CATEGORIAS = {
  comida: 'Comida',
  bebidas: 'Bebidas / Alcohol',
  impulso: 'Impulso / Capricho',
  ahorro: 'Ahorro / Emergencia',
  otros: 'Otros',
  cobro: 'Cobro',
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function crearMovimiento({ tipo, categoria, monto, nota = '', destino, fecha = Date.now(), moneda = 'COP', tasas, cuentaId = null, sub: detalle = null }) {
  const original = Number(monto);
  const enCOP = convertir(original, moneda, 'COP', tasas);
  if (enCOP === null) return { ok: false, error: 'Define primero las tasas de esa moneda.' };
  const m = Math.round(enCOP);
  if (!Number.isFinite(m) || m <= 0) return { ok: false, error: 'Escribe un monto mayor a cero.' };
  if (!['gasto', 'ahorro', 'cobro'].includes(tipo)) return { ok: false, error: 'Tipo de movimiento no válido.' };
  const mov = { id: uid(), tipo, categoria, sub: detalle, monto: m, nota: String(nota).trim().slice(0, 80), fecha,
    moneda, montoOriginal: aCentavos(original), cuentaId,
    // Unidades de la moneda original por 1 COP al registrar.
    tasa: moneda === 'COP' ? 1 : tasaDe(moneda, tasas) / tasaDe('COP', tasas),
  };
  if (destino) mov.destino = destino;
  return { ok: true, mov };
}

export const requiereEspera = (categoria) => categoria === 'impulso';

export const segundosRestantes = (inicioEspera, esperaSeg, now = Date.now()) =>
  Math.max(0, Math.ceil(esperaSeg - (now - inicioEspera) / 1000));

export const agregar = (movs, mov) => [mov, ...movs];
export const borrar = (movs, id) => movs.filter((m) => m.id !== id);

export function deshacerUltimo(movs) {
  if (!movs.length) return { movs, quitado: null };
  const ultimo = [...movs].sort((a, b) => b.fecha - a.fecha)[0];
  return { movs: movs.filter((m) => m.id !== ultimo.id), quitado: ultimo };
}

// Desvíos: categorías que superaron su tope en el ciclo actual.
export function desvios(cfg, movs, now = Date.now()) {
  const r = repartoCiclo(cfg);
  const g = gastosCiclo(movs, cfg.inicio ?? now);
  const topes = { comida: r.comida, bebidas: r.bebidas, impulso: r.libre / 2, otros: r.libre / 2 };
  return Object.keys(topes)
    .filter((k) => g[k] > topes[k])
    .map((k) => ({ categoria: k, gastado: g[k], tope: Math.round(topes[k]), exceso: Math.round(g[k] - topes[k]) }));
}
