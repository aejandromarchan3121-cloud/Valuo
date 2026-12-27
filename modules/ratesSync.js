import { fijarTasa } from './money';

const CACHE_KEY = 'pulso_financiero_rates_cache_v1';
const DEFAULT_TIMEOUT_MS = 7000;

const MAPA_CLAVES = {
  COP: 'COP',
  VES_BCV: 'VES_BCV',
  VES_P2P: 'VES_P2P',
  USDT: 'USDT',
};

function fetchConTimeout(url, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { signal: controller.signal, cache: 'no-store' }).finally(() => clearTimeout(id));
}

export function leerCacheTasas() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function guardarCacheTasas(tasas) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(tasas));
  } catch {
    // Evita errores si el almacenamiento está restringido
  }
}

async function consultarFuentesExternas() {
  const encontrados = {
    COP: null,
    VES_BCV: null,
    VES_P2P: null,
    USDT: 1,
    errores: [],
  };

  // 1) USD -> COP
  try {
    const resCop = await fetchConTimeout('https://open.er-api.com/v6/latest/USD');
    if (!resCop.ok) throw new Error(`HTTP ${resCop.status}`);
    const dataCop = await resCop.json();
    const cop = Number(dataCop?.rates?.COP);
    if (Number.isFinite(cop) && cop > 0) {
      encontrados.COP = Number(cop.toFixed(2));
    }
  } catch (err) {
    encontrados.errores.push(`COP: ${err?.message || 'sin respuesta'}`);
  }

  // 2) VES BCV y P2P / Paralelo
  try {
    const resVe = await fetchConTimeout('https://ve.dolarapi.com/v1/dolares');
    if (!resVe.ok) throw new Error(`HTTP ${resVe.status}`);
    const lista = await resVe.json();
    if (Array.isArray(lista)) {
      const oficial = lista.find((item) => item?.fuente === 'oficial');
      const paralelo = lista.find((item) => item?.fuente === 'paralelo');
      const bcv = Number(oficial?.promedio);
      const p2p = Number(paralelo?.promedio);
      if (Number.isFinite(bcv) && bcv > 0) {
        encontrados.VES_BCV = Number(bcv.toFixed(2));
      }
      if (Number.isFinite(p2p) && p2p > 0) {
        encontrados.VES_P2P = Number(p2p.toFixed(2));
      }
    }
  } catch (err) {
    encontrados.errores.push(`VES: ${err?.message || 'sin respuesta'}`);
  }

  return encontrados;
}

/**
 * Sincroniza tasas externas usando fijarTasa para mantener `actualizado[clave]` y `vesActiva`.
 * Si una fuente falla, conserva los valores actuales o el caché previo sin romper la app.
 */
export async function sincronizarTasas(tasasActuales) {
  const cache = leerCacheTasas();
  let estado = {
    ...(cache || {}),
    ...(tasasActuales || {}),
    actualizado: {
      ...(cache?.actualizado || {}),
      ...(tasasActuales?.actualizado || {}),
    },
  };

  const externo = await consultarFuentesExternas();
  let cambioAlgo = false;

  for (const clave of Object.keys(MAPA_CLAVES)) {
    const nuevoValor = externo[clave];
    if (typeof nuevoValor === 'number' && Number.isFinite(nuevoValor) && nuevoValor > 0) {
      if (estado[clave] !== nuevoValor) {
        estado = fijarTasa(estado, clave, nuevoValor);
        cambioAlgo = true;
      }
    }
  }

  if (cambioAlgo) {
    guardarCacheTasas(estado);
  }

  return {
    tasas: estado,
    cambioAlgo,
    ok: externo.errores.length === 0,
    parcial: externo.errores.length > 0 && cambioAlgo,
    errores: externo.errores,
  };
}
