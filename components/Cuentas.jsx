import { useState } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { MONEDAS, convertir, formatear, saldoCuenta } from '../modules/money';

const campo = 'w-full rounded-2xl border border-white/10 bg-[#050608] px-3 py-2 text-sm text-white outline-none';
const caja = 'rounded-2xl border border-white/10 bg-[#090c12] p-3';

export default function Cuentas({ cuentas, movimientos, transferencias, tasas, onCambiar }) {
  const [ver, setVer] = useState('COP');
  const [oculto, setOculto] = useState(false);
  const [nombre, setNombre] = useState('');
  const [moneda, setMoneda] = useState('COP');
  const [saldo, setSaldo] = useState('');
  const [porBorrar, setPorBorrar] = useState(null);

  const partes = cuentas.map((c) => convertir(saldoCuenta(c, movimientos, transferencias), c.moneda, ver, tasas));
  const total = partes.includes(null) ? null : partes.reduce((a, b) => a + b, 0);
  const mostrar = (n, m) => (oculto ? '••••' : n === null ? '—' : formatear(n, m));

  const crear = () => {
    if (!nombre.trim()) return;
    onCambiar([...cuentas, { id: `c${Date.now()}`, nombre: nombre.trim().slice(0, 30), moneda, saldoInicial: Number(saldo.replace(',', '.')) || 0 }]);
    setNombre(''); setSaldo('');
  };

  return (
    <div className="space-y-2.5">
      <div className={caja}>
        <button type="button" onClick={() => setOculto(!oculto)} className="flex items-center gap-2 text-sm text-slate-400">
          Balance total {oculto ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
        <p className="my-1 break-all text-3xl font-extrabold text-white">{mostrar(total, ver)}</p>
        {total === null && <p className="mb-2 text-xs text-slate-400">Faltan tasas: escríbelas en Calculadora.</p>}
        <div className="flex gap-2">
          {MONEDAS.map((m) => (
            <button key={m} type="button" onClick={() => setVer(m)} aria-pressed={ver === m}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${ver === m ? 'bg-[#8B7CFF] text-[#050608]' : 'bg-white/5 text-slate-300'}`}>{m}</button>
          ))}
        </div>
      </div>

      {cuentas.map((c) => (
        <div key={c.id} className={`${caja} flex items-center gap-3`}>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-white">{c.nombre}</p>
            <p className="text-sm text-slate-400">{mostrar(saldoCuenta(c, movimientos, transferencias), c.moneda)}</p>
          </div>
          <button type="button" aria-label={`Borrar ${c.nombre}`}
            onClick={() => (porBorrar === c.id ? onCambiar(cuentas.filter((x) => x.id !== c.id)) : setPorBorrar(c.id))}
            className="rounded-full bg-white/5 p-2 text-xs text-[#ef4444]">
            {porBorrar === c.id ? 'Toca para borrar' : <Trash2 size={16} />}
          </button>
        </div>
      ))}

      <div className={`${caja} space-y-3`}>
        <h2 className="font-semibold text-white">Nueva cuenta</h2>
        <input aria-label="Nombre de la cuenta" placeholder="Nombre (Efectivo, Nequi, Binance…)" value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} />
        <div className="flex gap-2">
          <select aria-label="Moneda" value={moneda} onChange={(e) => setMoneda(e.target.value)} className={`${campo} !w-28`}>
            {MONEDAS.map((m) => <option key={m}>{m}</option>)}
          </select>
          <input aria-label="Saldo actual" placeholder="Saldo actual" inputMode="decimal" value={saldo} onChange={(e) => setSaldo(e.target.value.replace(/[^\d.,]/g, ''))} className={campo} />
        </div>
        <button type="button" onClick={crear} className="w-full rounded-2xl bg-[#8B7CFF] py-2 text-sm font-semibold text-[#050608]">Crear cuenta</button>
      </div>
    </div>
  );
}
