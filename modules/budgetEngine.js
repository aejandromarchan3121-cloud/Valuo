// Motor de cálculo: reparto por ciclo, presupuesto diario, estados y proyecciones.

export const PALETA = {
  verde: '#22c55e',
  amarillo: '#eab308',
  rojo: '#ef4444',
  azul: '#3b82f6',
  azulOscuro: '#1d4ed8',
};

export const ESTADOS = {
  buen_margen: { id: 'buen_margen', label: 'Buen margen', color: PALETA.verde },
  termino_medio: { id: 'termino_medio', label: 'Término medio', color: PALETA.amarillo },
  crisis: { id: 'crisis', label: 'Crisis', color: PALETA.rojo },
  seguimiento: { id: 'seguimiento', label: 'Seguimiento', color: PALETA.azul },
  resguardo: { id: 'resguardo', label: 'Resguardo', color: PALETA.azulOscuro },
};

export const DIA = 86400000;

export const CONFIG_INICIAL = {
  ingreso: 750000,
  cicloDias: 14,
  ahorroPct: 10,
  metaEmergencia: 0, // 0 = un cobro completo
  comidaPct: 40, // % del disponible (después del ahorro) protegido para comida
  topeBebidasPct: 8, // % del ingreso como tope de bebidas/alcohol
  bajarTopeCadaCiclo: false, // baja 1 punto el tope de bebidas en cada cobro
  esperaSeg: 10, // pausa antes de guardar un impulso
  notificaciones: false,
  inicio: null,
};

export function fmtCOP(n) {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? '-' : '') + '$' + new Intl.NumberFormat('es-CO').format(Math.abs(v));
}

export const pct = (v, t) => (t <= 0 ? (v > 0 ? 100 : 0) : (v / t) * 100);

export function estadoPorPct(p) {
  if (p >= 90) return 'crisis';
  if (p >= 70) return 'termino_medio';
  return 'buen_margen';
}

export const colorBarra = (p) => ESTADOS[estadoPorPct(p)].color;

// Fondo de emergencia: azul oscuro al inicio, azul a mitad de camino, verde al cumplir la meta.
export const colorFondo = (p) => (p >= 100 ? PALETA.verde : p >= 35 ? PALETA.azul : PALETA.azulOscuro);

const RANGO = { buen_margen: 0, termino_medio: 1, crisis: 2 };
const peor = (lista) => lista.reduce((a, b) => (RANGO[b] > RANGO[a] ? b : a), 'buen_margen');

export const metaFondo = (cfg) => (cfg.metaEmergencia > 0 ? cfg.metaEmergencia : cfg.ingreso);

export function repartoCiclo(cfg) {
  const ahorro = Math.round((cfg.ingreso * cfg.ahorroPct) / 100);
  const disponible = cfg.ingreso - ahorro;
  const comida = Math.round((disponible * cfg.comidaPct) / 100);
  const bebidas = Math.round((cfg.ingreso * cfg.topeBebidasPct) / 100);
  const libre = Math.max(0, disponible - comida - bebidas);
  return { ahorro, disponible, comida, bebidas, libre };
}

export function gastosCiclo(movs, inicio) {
  const g = { comida: 0, bebidas: 0, impulso: 0, otros: 0 };
  for (const m of movs) {
    if (m.tipo === 'gasto' && m.fecha >= inicio && g[m.categoria] !== undefined) g[m.categoria] += m.monto;
  }
  return g;
}

export const ahorroCiclo = (movs, inicio) =>
  movs.filter((m) => m.tipo === 'ahorro' && m.fecha >= inicio).reduce((s, m) => s + m.monto, 0);

export const fondoActual = (movs) =>
  movs.filter((m) => m.tipo === 'ahorro' && m.destino === 'emergencia').reduce((s, m) => s + m.monto, 0);

export function resumen(cfg, movs, now = Date.now()) {
  const inicio = cfg.inicio ?? now;
  const reparto = repartoCiclo(cfg);
  const g = gastosCiclo(movs, inicio);
  const gastoTotal = g.comida + g.bebidas + g.impulso + g.otros;
  const restante = reparto.disponible - gastoTotal;

  const transcurridos = Math.max(0, Math.floor((now - inicio) / DIA));
  const cicloVencido = transcurridos >= cfg.cicloDias;
  const diasRest = Math.max(1, cfg.cicloDias - transcurridos);
  const diario = Math.floor(restante / diasRest);
  const ideal = reparto.disponible / cfg.cicloDias;

  const pctComida = pct(g.comida, reparto.comida);
  const pctBebidas = pct(g.bebidas, reparto.bebidas);
  const pctLibre = pct(g.impulso + g.otros, reparto.libre);
  const pctTotal = pct(gastoTotal, reparto.disponible);
  const pctCiclo = Math.min(100, (transcurridos / cfg.cicloDias) * 100);

  const hayCobro = movs.some((m) => m.tipo === 'cobro' && m.fecha >= inicio);
  const ahorroSeparado = ahorroCiclo(movs, inicio);
  const ahorroFalta = hayCobro && ahorroSeparado < reparto.ahorro * 0.99;

  const fondo = fondoActual(movs);
  const meta = metaFondo(cfg);
  const fondoPct = pct(fondo, meta);

  let estadoDiario;
  if (restante <= 0) estadoDiario = 'crisis';
  else {
    const ratio = diario / ideal;
    estadoDiario = ratio >= 0.9 ? 'buen_margen' : ratio >= 0.6 ? 'termino_medio' : 'crisis';
  }
  const estadoGlobal = ahorroFalta
    ? 'crisis'
    : peor([estadoDiario, estadoPorPct(pctBebidas), estadoPorPct(pctComida)]);

  return {
    inicio, reparto, gastos: g, gastoTotal, restante, transcurridos, cicloVencido, diasRest,
    diario, ideal, pctComida, pctBebidas, pctLibre, pctTotal, pctCiclo,
    hayCobro, ahorroSeparado, ahorroFalta, fondo, meta, fondoPct,
    estadoDiario, estadoGlobal,
  };
}

// Proyección: cuántos ciclos faltan para completar el fondo si el ahorro de cada cobro va a emergencia.
export function proyecciones(cfg, res) {
  const aporte = res.reparto.ahorro;
  const falta = Math.max(0, res.meta - res.fondo);
  const ciclosParaMeta = falta === 0 ? 0 : aporte > 0 ? Math.ceil(falta / aporte) : null;
  const fondoEn3Ciclos = Math.min(res.meta, res.fondo + aporte * 3);
  const ahorroAnual = aporte * Math.round(365 / cfg.cicloDias);
  return { aporte, falta, ciclosParaMeta, fondoEn3Ciclos, ahorroAnual };
}
