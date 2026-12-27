import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, List, Trash2 } from 'lucide-react';
import { aCentavos, convertir, formatear } from '../modules/money';

const campo = 'w-full rounded-2xl border border-white/10 bg-[#050608] px-4 py-3 text-sm text-white outline-none';
const caja = 'rounded-2xl border border-white/10 bg-[#090c12] p-3';
const num = (t) => Number(String(t).replace(',', '.')) || 0;

export default function Movimientos({ movimientos, transferencias, cuentas, tasas, categorias, reglas, onBorrar, onTransferencias }) {
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [texto, setTexto] = useState('');
  const [tipo, setTipo] = useState('todos');
  const [calendario, setCalendario] = useState(false);
  const [dia, setDia] = useState(null);
  const [form, setForm] = useState({ de: '', a: '', sale: '', entra: '' });

  const cuenta = (id) => cuentas.find((c) => c.id === id);
  const enMes = (f) => { const d = new Date(f); return d.getFullYear() === mes.getFullYear() && d.getMonth() === mes.getMonth(); };
  const delMes = movimientos.filter((m) => enMes(m.fecha));
  const suma = (t) => delMes.filter((m) => m.tipo === t).reduce((s, m) => s + m.monto, 0);
  const filas = [...delMes, ...transferencias.filter((t) => enMes(t.fecha)).map((t) => ({ ...t, tipo: 'transferencia' }))]
    .map((m) => ({ ...m, titulo: m.tipo === 'transferencia' ? `${cuenta(m.de)?.nombre ?? '?'} → ${cuenta(m.a)?.nombre ?? '?'}` : m.nota || categorias[m.sub ?? m.categoria] || m.categoria }))
    .filter((m) => (tipo === 'todos' || m.tipo === tipo) && (dia === null || new Date(m.fecha).getDate() === dia))
    .filter((m) => `${m.titulo} ${categorias[m.sub ?? m.categoria] ?? ''}`.toLowerCase().includes(texto.trim().toLowerCase()))
    .sort((a, b) => b.fecha - a.fecha);

  const mover = (n) => { setMes(new Date(mes.getFullYear(), mes.getMonth() + n, 1)); setDia(null); };
  const de = cuenta(form.de);
  const a = cuenta(form.a);
  const sugerido = de && a ? convertir(num(form.sale), de.moneda, a.moneda, tasas) : null;
  const entra = form.entra ? num(form.entra) : sugerido;
  const valida = de && a && de.id !== a.id && num(form.sale) > 0 && entra > 0;
  const transferir = () => {
    onTransferencias([{ id: `t${Date.now()}`, de: de.id, a: a.id, sale: aCentavos(num(form.sale)), entra: aCentavos(entra), fecha: Date.now() }, ...transferencias]);
    setForm({ de: '', a: '', sale: '', entra: '' });
  };

  const huecos = (mes.getDay() + 6) % 7;
  const dias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  const conMov = new Set([...delMes, ...transferencias.filter((t) => enMes(t.fecha))].map((m) => new Date(m.fecha).getDate()));

  return (
    <div className="space-y-2.5">
      <input aria-label="Buscar movimiento" placeholder="Buscar movimiento..." value={texto} onChange={(e) => setTexto(e.target.value)} className={campo} />
      <select aria-label="Filtrar por tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className={campo}>
        {[['todos', 'Todos'], ['gasto', 'Egresos'], ['cobro', 'Ingresos'], ['ahorro', 'Ahorro'], ['transferencia', 'Transferencias']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>

      <div className="flex items-center justify-between rounded-full border border-white/10 bg-[#090c12] p-1">
        <button type="button" aria-label="Mes anterior" onClick={() => mover(-1)} className="rounded-full bg-white/5 p-2"><ChevronLeft size={20} /></button>
        <span className="font-semibold first-letter:uppercase block text-white">{mes.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}</span>
        <button type="button" aria-label="Mes siguiente" onClick={() => mover(1)} className="rounded-full bg-white/5 p-2"><ChevronRight size={20} /></button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className={caja}><p className="text-xs text-slate-400">Ingresos</p><p className="font-bold text-[#22c55e]">{formatear(suma('cobro'), 'COP')}</p></div>
        <div className={caja}><p className="text-xs text-slate-400">Egresos</p><p className="font-bold text-[#ef4444]">{formatear(suma('gasto'), 'COP')}</p></div>
      </div>

      {cuentas.length > 1 && (
        <details className={caja}>
          <summary className="font-semibold text-white">Transferir entre cuentas</summary>
          <div className="mt-3 space-y-2">
            {[['de', 'Desde'], ['a', 'Hacia']].map(([k, l]) => (
              <select key={k} aria-label={l} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value, entra: '' })} className={campo}>
                <option value="">{l}…</option>
                {cuentas.map((c) => <option key={c.id} value={c.id}>{c.nombre} ({c.moneda})</option>)}
              </select>
            ))}
            <input aria-label="Monto que sale" placeholder={`Sale ${de?.moneda ?? ''}`} inputMode="decimal" value={form.sale} onChange={(e) => setForm({ ...form, sale: e.target.value })} className={campo} />
            <input aria-label="Monto que entra" placeholder={sugerido ? `Entra ≈ ${formatear(sugerido, a.moneda)}` : `Entra ${a?.moneda ?? ''}`} inputMode="decimal" value={form.entra} onChange={(e) => setForm({ ...form, entra: e.target.value })} className={campo} />
            <button type="button" disabled={!valida} onClick={transferir} className="w-full rounded-2xl bg-[#8B7CFF] py-2 text-sm font-semibold text-[#050608] disabled:opacity-40">Transferir</button>
          </div>
        </details>
      )}

      <div className="flex items-center justify-between">
        <p className="font-semibold text-white">Historial ({filas.length})</p>
        <button type="button" aria-label={calendario ? 'Ver lista' : 'Ver calendario'} onClick={() => { setCalendario(!calendario); setDia(null); }} className="rounded-full bg-white/5 p-2">
          {calendario ? <List size={18} /> : <CalendarDays size={18} />}
        </button>
      </div>

      {calendario && (
        <div className={`${caja} grid grid-cols-7 gap-1 text-center text-xs`}>
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i} className="text-slate-500">{d}</span>)}
          {Array.from({ length: huecos }, (_, i) => <span key={`h${i}`} />)}
          {Array.from({ length: dias }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" onClick={() => setDia(dia === n ? null : n)} className={`rounded-xl py-2 ${dia === n ? 'bg-[#8B7CFF] text-[#050608]' : 'bg-white/5'}`}>
              {n}<span className="block leading-none">{conMov.has(n) ? '•' : '\u00a0'}</span>
            </button>
          ))}
        </div>
      )}

      {!filas.length && <p className="rounded-2xl bg-white/5 p-4 text-sm text-slate-400">Sin movimientos para mostrar.</p>}
      {filas.map((m) => (
        <div key={m.id} className={`${caja} flex items-center gap-3 !p-3`}>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{m.titulo}</p>
            <p className="text-xs text-slate-500">{new Date(m.fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}{cuenta(m.cuentaId) ? ` · ${cuenta(m.cuentaId).nombre}` : ''}</p>
          </div>
          <span className="text-sm font-bold text-white">
            {m.tipo === 'transferencia' ? formatear(m.sale / 100, cuenta(m.de)?.moneda ?? 'COP') : `${m.tipo === 'gasto' ? '-' : '+'}${formatear(m.montoOriginal / 100, m.moneda)}`}
          </span>
          <button type="button" aria-label="Borrar movimiento" className="p-2 text-slate-500"
            onClick={() => (m.tipo === 'transferencia' ? onTransferencias(transferencias.filter((t) => t.id !== m.id)) : onBorrar(m.id))}><Trash2 size={16} /></button>
        </div>
      ))}

      <details className={caja}>
        <summary className="text-sm font-semibold text-white">Tus reglas</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm text-slate-300">{reglas.map((r) => <li key={r}>{r}</li>)}</ol>
      </details>
    </div>
  );
}
