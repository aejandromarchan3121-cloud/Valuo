// Persistencia: localStorage + exportar/importar JSON. El "adaptador" es la costura para migrar
// luego a IndexedDB o SQLite (Capacitor): basta con reemplazar cargar/guardar manteniendo la forma.
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { CONFIG_INICIAL } from './budgetEngine';
import { TASAS_INICIALES, migrarMovimiento } from './money';

export const STORAGE_KEY = 'pulsofinanciero:v1';
export const VERSION = 2;
// Copia intacta de lo que había antes de migrar (o de un dato ilegible).
export const RESPALDO_KEY = 'pulsofinanciero:respaldo-previo';

export const estadoInicial = () => ({
  version: VERSION,
  config: { ...CONFIG_INICIAL, inicio: Date.now() },
  movimientos: [],
  cuentas: [],
  transferencias: [],
  categorias: [],
  tasas: { ...TASAS_INICIALES },
});

function normalizar(raw) {
  if (!raw || typeof raw !== 'object' || !raw.config || !Array.isArray(raw.movimientos)) return null;
  const config = { ...CONFIG_INICIAL, ...raw.config };
  if (!config.inicio) config.inicio = Date.now();
  const movimientos = raw.movimientos.filter(
    (m) => m && typeof m.id === 'string' && Number.isFinite(m.monto) && Number.isFinite(m.fecha) && typeof m.tipo === 'string'
  );
  return {
    version: VERSION,
    config,
    movimientos: movimientos.map(migrarMovimiento),
    cuentas: Array.isArray(raw.cuentas) ? raw.cuentas : [],
    categorias: Array.isArray(raw.categorias) ? raw.categorias : [],
    transferencias: Array.isArray(raw.transferencias) ? raw.transferencias : [],
    tasas: { ...TASAS_INICIALES, ...raw.tasas },
  };
}

export function cargar() {
  try {
    const txt = localStorage.getItem(STORAGE_KEY);
    if (!txt) return null;
    let raw = null;
    try { raw = JSON.parse(txt); } catch { /* dato ilegible: se respalda abajo */ }
    if (raw?.version !== VERSION && !localStorage.getItem(RESPALDO_KEY)) localStorage.setItem(RESPALDO_KEY, txt);
    return normalizar(raw);
  } catch {
    return null;
  }
}

export function guardar(estado) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

export function limpiar() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* sin acceso a storage */ }
}

export async function exportarJSON(estado) {
  const nombre = `pulsofinanciero-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
  if (Capacitor.isNativePlatform()) {
    // El WebView de Android no descarga blobs: se escribe en caché y se abre el menú de compartir.
    try {
      const { uri } = await Filesystem.writeFile({
        path: nombre, data: JSON.stringify(estado, null, 2), directory: Directory.Cache, encoding: Encoding.UTF8,
      });
      await Share.share({ title: nombre, files: [uri] });
      return { ok: true };
    } catch {
      return { ok: false, error: 'No se compartió el respaldo. Inténtalo de nuevo.' };
    }
  }
  const blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true };
}

export function importarJSON(texto) {
  try {
    const estado = normalizar(JSON.parse(texto));
    return estado ? { ok: true, estado } : { ok: false, error: 'El archivo no tiene el formato de PulsoFinanciero.' };
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo JSON.' };
  }
}

export const adaptador = { cargar, guardar, limpiar, exportarJSON, importarJSON };
