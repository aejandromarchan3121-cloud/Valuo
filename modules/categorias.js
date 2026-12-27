// `bucket` es el tope al que se descuenta (lo que entiende budgetEngine).
// Formato: [id, nombre, bucket, color, palabras clave]
export const CATEGORIAS_BASE = [
  ['comida', 'Comida', 'comida', '#f97316', 'comida almuerzo desayuno cena arepa empanada pan pollo carne arroz'],
  ['mercado', 'Mercado', 'comida', '#f97316', 'mercado supermercado viveres verduras frutas abasto bodega compras'],
  ['delivery', 'Comer fuera', 'comida', '#f97316', 'delivery domicilio restaurante pizza hamburguesa perro helado'],
  ['bebidas', 'Bebidas', 'bebidas', '#eab308', 'cerveza trago ron aguardiente licor vino whisky polar'],
  ['impulso', 'Antojos', 'impulso', '#ec4899', 'antojo capricho chuchería chucheria dulce snack'],
  ['viajes', 'Viajes', 'otros', '#06b6d4', 'pasaje autobus bus buseta taxi mototaxi transporte viaje boleto gasolina lancha vuelo'],
  ['mantenimiento', 'Mantenimiento', 'otros', '#60a5fa', 'reparacion arreglo mantenimiento repuesto taller plomero electricista'],
  ['internet', 'Internet y tlf', 'otros', '#60a5fa', 'internet recarga saldo telefono tlf celular plan datos wifi'],
  ['casa', 'Casa', 'otros', '#60a5fa', 'alquiler arriendo condominio mueble limpieza jabon detergente'],
  ['servicios', 'Servicios', 'otros', '#60a5fa', 'luz agua gas electricidad aseo recibo'],
  ['salud', 'Salud', 'otros', '#ef4444', 'medicina farmacia medico consulta pastilla dentista examen'],
  ['educacion', 'Educación', 'otros', '#8b5cf6', 'curso universidad inscripcion libro cuaderno copias matricula'],
  ['ropa', 'Ropa', 'otros', '#d946ef', 'ropa zapatos camisa pantalon gorra franela'],
  ['ocio', 'Ocio', 'otros', '#22c55e', 'juego cine netflix spotify fiesta salida gimnasio'],
  ['mascotas', 'Mascotas', 'otros', '#a3a3a3', 'perrarina gatarina mascota veterinario'],
  ['regalos', 'Regalos', 'otros', '#f43f5e', 'regalo cumpleaños detalle donacion'],
  ['otros', 'Otros', 'otros', '#94a3b8', ''],
].map(([id, nombre, bucket, color, claves]) => ({ id, nombre, bucket, color, claves }));

export const todas = (propias = []) => [...CATEGORIAS_BASE, ...propias];

const limpiar = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').trim();
const palabras = (t) => limpiar(t).split(/\s+/).filter((p) => p.length > 2);

// Tolera plurales y un error de tecleo en palabras largas.
function parecidas(a, b) {
  if (a === b || a === `${b}s` || a === `${b}es`) return true;
  if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const corte = (x, n) => x.slice(i + n);
  return corte(a, 1) === corte(b, 1) || corte(a, 1) === corte(b, 0) || corte(a, 0) === corte(b, 1);
}

// Primero lo que ya usaste con la misma nota; después las palabras clave.
export function sugerir(nota, lista, movimientos = []) {
  const n = limpiar(nota);
  if (n.length < 3) return null;
  const previo = movimientos.find((m) => m.sub && limpiar(m.nota) === n);
  if (previo && lista.some((c) => c.id === previo.sub)) return previo.sub;
  let mejor = null;
  let puntos = 0;
  for (const c of lista) {
    const claves = palabras(`${c.claves ?? ''} ${c.propia ? c.nombre : ''}`);
    const p = palabras(n).reduce((s, w) => s + Math.max(0, ...claves.filter((k) => parecidas(w, k)).map((k) => k.length)), 0);
    if (p > puntos) { mejor = c.id; puntos = p; }
  }
  return mejor;
}
