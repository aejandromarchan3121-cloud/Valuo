import { useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { MONEDAS, convertir, fijarTasa, formatear } from '../modules/money';

const campo = 'w-full rounded-2xl border border-white/10 bg-[#050608] px-3 py-2 text-sm text-white outline-none';
const TASAS = [['COP', 'Pesos por 1 USD'], ['VES_BCV', 'Bs BCV por 1 USD'], ['VES_P2P', 'Bs P2P por 1 USD'], ['USDT', 'USDT por 1 USD']];
const leer = (t) => Number(String(t).replace(',', '.'));

export default function Calculadora({ tasas, onTasas }) {
  const [monto, setMonto] = useState('1');
  const [de, setDe] = useState('USD');
  const [a, setA] = useState('COP');
  const res = convertir(leer(monto) || 0, de, a, tasas);

  const selector = (valor, set, label) => (
    <select aria-label={label} value={valor} onChange={(e) => set(e.target.value)} className={`${campo} !w-28`}>
      {MONEDAS.map((m) => <option key={m}>{m}</option>)}
    </select>
  );

  return (
    <div className="space-y-2.5">
      <div className="space-y-3 rounded-2xl border border-white/10 bg-[#090c12] p-3">
        <div className="flex gap-2">
          {selector(de, setDe, 'Moneda origen')}
          <input aria-label="Monto" inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^\d.,]/g, ''))} className={campo} />
        </div>
        <button type="button" aria-label="Intercambiar monedas" onClick={() => { setDe(a); setA(de); }} className="mx-auto block rounded-full bg-[#8B7CFF] p-3 text-[#050608]"><ArrowDownUp size={18} /></button>
        <div className="flex items-center gap-2">
          {selector(a, setA, 'Moneda destino')}
          <output className="flex-1 break-all text-right text-2xl font-extrabold text-white">{res === null ? '—' : formatear(res, a)}</output>
        </div>
        {res === null && <p className="text-xs text-slate-400">Escribe abajo las tasas de esas monedas.</p>}
      </div>

      <div className="space-y-3 rounded-2xl border border-white/10 bg-[#090c12] p-3">
        <h2 className="text-sm font-semibold text-white">Tus tasas</h2>
        <div className="grid grid-cols-2 gap-2">
        {TASAS.map(([clave, label]) => (
          <label key={clave} className="block text-xs text-slate-400">
            {label}
            {tasas.actualizado[clave] && ` · ${new Date(tasas.actualizado[clave]).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' })}`}
            <input
              key={tasas[clave] ?? ''}
              inputMode="decimal"
              defaultValue={tasas[clave] ?? ''}
              onBlur={(e) => { const v = leer(e.target.value) || null; if (v !== tasas[clave]) onTasas(fijarTasa(tasas, clave, v)); }}
              className={`${campo} mt-1`}
            />
          </label>
        ))}
        </div>
        <label className="block text-xs text-slate-400">
          Tasa de Bs que se usa
          <select value={tasas.vesActiva} onChange={(e) => onTasas({ ...tasas, vesActiva: e.target.value })} className={`${campo} mt-1`}>
            <option value="VES_BCV">BCV</option>
            <option value="VES_P2P">P2P</option>
          </select>
        </label>
      </div>
    </div>
  );
}
