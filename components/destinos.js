import { Activity, Calculator, ListOrdered, Menu, PiggyBank, Settings, Wallet } from 'lucide-react';

export const MAX_ACCESOS = 5;
const KEY = 'valuo:barra';
const INICIAL = ['inicio', 'ajustes', 'menu'];

// Al crear una pantalla nueva, se agrega aquí y queda disponible para la barra.
export const DESTINOS = {
  inicio: ['Inicio', Activity],
  ajustes: ['Presupuestos', PiggyBank],
  historial: ['Movimientos', ListOrdered],
  calculadora: ['Calculadora', Calculator],
  cuentas: ['Cuentas', Wallet],
  menu: ['Menú', Menu],
};
export const OTROS = { barra: ['Personalizar barra', Settings] };

// "menu" nunca se puede quitar: es el camino para volver a personalizar.
const limpiar = (ids) => {
  const v = [...new Set(ids)].filter((id) => DESTINOS[id]).slice(0, MAX_ACCESOS);
  return v.includes('menu') ? v : [...v.slice(0, MAX_ACCESOS - 1), 'menu'];
};

export function cargarBarra() {
  try { return limpiar(JSON.parse(localStorage.getItem(KEY)) || INICIAL); } catch { return INICIAL; }
}
export function guardarBarra(ids) {
  const v = limpiar(ids);
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sin espacio: solo dura esta sesión */ }
  return v;
}
