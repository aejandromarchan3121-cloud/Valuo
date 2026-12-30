import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Calculator, Eye, EyeOff, ListOrdered, Wallet } from 'lucide-react';
import { MONEDAS, convertir, formatear, saldoCuenta, tasaDe } from '../modules/money';

const caja = 'rounded-2xl border border-white/10 bg-[#090c12] p-3';
const ACCESOS = [['calculadora', 'Calculadora', Calculator], ['historial', 'Movimientos', ListOrdered], ['cuentas', 'Cuentas', Wallet]];
const PROVEEDORES = [['Binance P2P', 'https://p2p.binance.com'], ['El Dorado', 'https://eldorado.io']];
const leerMeta = () => { try { return localStorage.getItem('valuo:meta-usdt') || ''; } catch { return ''; } };

export default function Inicio({ cuentas, movimientos, transferencias, tasas, onIr, res, config, color, estadoLabel, heroCtl }) {
  const [ver, setVer] = useState('COP');
  const [oculto, setOculto] = useState(false);
  const [meta, setMeta] = useState(leerMeta);
  const [abierto, setAbierto] = useState(false);
  const [bs, setBs] = useState('');

  const sumar = (valores) => (valores.includes(null) ? null : valores.reduce((a, b) => a + b, 0));
  const total = sumar(cuentas.map((c) => convertir(saldoCuenta(c, movimientos, transferencias), c.moneda, ver, tasas)));
  const hoy = new Date();
  const delMes = (tipo) => {
    const cop = movimientos
      .filter((m) => { const f = new Date(m.fecha); return m.tipo === tipo && f.getMonth() === hoy.getMonth() && f.getFullYear() === hoy.getFullYear(); })
      .reduce((s, m) => s + m.monto, 0);
    return cop === 0 ? 0 : convertir(cop, 'COP', ver, tasas);
  };
  const mostrar = (n, moneda = ver) => (oculto ? '••••' : n === null ? '—' : formatear(n, moneda));

  const cuentasUsdt = cuentas.filter((c) => c.moneda === 'USDT');
  const usdt = cuentasUsdt.reduce((s, c) => s + saldoCuenta(c, movimientos, transferencias), 0);
  const objetivo = Number(meta) || 0;
  const avance = objetivo > 0 ? Math.max(0, Math.min(100, (usdt / objetivo) * 100)) : 0;
  const tasa = ver === 'USD' ? null : tasaDe(ver, tasas);
  // El ciclo se calcula en COP; aquí solo cambia la moneda en que se muestra.
  const deCop = (n) => mostrar(n === 0 ? 0 : convertir(n, 'COP', ver, tasas));
  const topes = [['Bebidas', res.gastos.bebidas, res.reparto.bebidas, res.pctBebidas], ['Comida', res.gastos.comida, res.reparto.comida, res.pctComida], ['Libre', res.gastos.impulso + res.gastos.otros, res.reparto.libre, res.pctLibre]];

  const barra = (pct, c) => (
    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: c }} /></span>
  );

  return (
    <div className="space-y-2.5">
      <motion.section animate={heroCtl} className="rounded-3xl border border-[#8B7CFF]/25 bg-gradient-to-br from-[#241d55] to-[#090c12] p-4">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setOculto(!oculto)} className="flex items-center gap-1.5 text-xs text-slate-300">
            Mi balance {oculto ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
          <select aria-label="Moneda de vista" value={ver} onChange={(e) => setVer(e.target.value)} className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white outline-none">
            {MONEDAS.map((m) => <option key={m} className="bg-[#090c12]">{m}</option>)}
          </select>
        </div>
        <p className="break-all text-3xl font-extrabold text-white">{cuentas.length ? mostrar(total) : formatear(0, ver)}</p>
        <p className="text-[11px] text-slate-400">{!cuentas.length ? 'Agrega una cuenta para ver tu balance' : total === null ? 'Faltan tasas: escríbelas en Calculadora' : tasa ? `1 USD = ${formatear(tasa, ver)}` : 'Suma de tus cuentas'}</p>
        <div className="mt-3 flex justify-between border-t border-white/10 pt-2 text-xs font-bold text-white">
          <span className="flex items-center gap-1"><ArrowUp size={14} color="#22c55e" />{mostrar(delMes('cobro'))}</span>
          <span className="flex items-center gap-1"><ArrowDown size={14} color="#ef4444" />{mostrar(delMes('gasto'))}</span>
        </div>
      </motion.section>

      <div className="grid grid-cols-3 gap-2">
        {ACCESOS.map(([id, label, Icono]) => (
          <button key={id} type="button" onClick={() => onIr(id)} className="flex flex-col items-center gap-1 rounded-2xl bg-white/5 py-2.5 text-[10px] font-semibold text-slate-300 active:scale-95">
            <Icono size={20} className="text-[#8B7CFF]" />{label}
          </button>
        ))}
      </div>

      <section className={caja}>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs text-slate-400">Puedes gastar hoy</p>
            <p className="text-2xl font-extrabold" style={{ color }}>{res.hayCobro ? deCop(Math.max(0, res.diario)) : 'Registra tu cobro'}</p>
          </div>
          <span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: `${color}26`, color }}>{res.hayCobro ? estadoLabel : 'Estimado pendiente'}</span>
        </div>
        {barra(res.pctCiclo, color)}
        <p className="mt-1 text-[11px] text-slate-500">{res.cicloVencido ? 'Ciclo terminado' : `Día ${Math.min(res.transcurridos, config.cicloDias)} de ${config.cicloDias} · quedan ${deCop(Math.max(0, res.restante))}`}</p>
        <div className="mt-3 grid grid-cols-3 gap-3 border-t border-white/10 pt-2">
          {topes.map(([label, gastado, tope, pct]) => (
            <div key={label} className="min-w-0">
              <p className="text-[11px] text-slate-400">{label}</p>
              <p className="truncate text-xs font-bold text-white">{deCop(Math.max(0, tope - gastado))}</p>
              {barra(pct, pct >= 100 ? '#ef4444' : pct >= 75 ? '#eab308' : '#22c55e')}
            </div>
          ))}
        </div>
        <p className="mt-1 text-[10px] text-slate-500">Disponible en cada tope</p>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        <div className={caja}>
          <p className="text-[11px] text-slate-400">Fondo de emergencia</p>
          <p className="truncate text-sm font-bold text-white">{deCop(res.fondo)}</p>
          {barra(res.fondoPct, '#3b82f6')}
          <p className="mt-1 text-[10px] text-slate-500">{res.ahorroFalta ? `Falta separar ${deCop(res.reparto.ahorro)}` : `Meta ${deCop(res.meta)}`}</p>
        </div>
        <button type="button" aria-expanded={abierto} onClick={() => (cuentasUsdt.length ? setAbierto(!abierto) : onIr('cuentas'))} className={`${caja} text-left`}>
          <span className="block text-[11px] text-slate-400">Ahorro en USDT</span>
          <span className="block truncate text-sm font-bold text-white">{mostrar(usdt, 'USDT')}</span>
          {barra(avance, '#8B7CFF')}
          <span className="mt-1 block text-[10px] font-semibold text-[#8B7CFF]">{!cuentasUsdt.length ? 'Crear cuenta' : abierto ? 'Cerrar' : 'Bs a USDT y meta'}</span>
        </button>
      </div>

      {abierto && (
        <section className={`${caja} space-y-2`}>
          <input aria-label="Meta de ahorro en USDT" inputMode="numeric" placeholder="Tu meta en USDT" value={meta}
            onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 7); setMeta(v); try { localStorage.setItem('valuo:meta-usdt', v); } catch { /* solo esta sesión */ } }}
            className="w-full rounded-xl border border-white/10 bg-[#050608] px-3 py-2 text-sm text-white outline-none" />
          <input aria-label="Bolívares a cambiar" inputMode="decimal" placeholder="¿Cuántos Bs quieres pasar a USDT?" value={bs}
            onChange={(e) => setBs(e.target.value.replace(/[^\d,]/g, ''))}
            className="w-full rounded-xl border border-white/10 bg-[#050608] px-3 py-2 text-sm text-white outline-none" />
          {bs && <p className="text-xs text-white">{tasas.VES_P2P ? `≈ ${formatear(Number(bs.replace(',', '.')) / tasas.VES_P2P, 'USDT')} (tasa paralela de referencia)` : 'Aún no hay tasa: escríbela en Calculadora'}</p>}
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-white">
            {PROVEEDORES.map(([nombre, url]) => <a key={url} href={url} target="_blank" rel="noreferrer" className="rounded-xl bg-white/10 py-2">{nombre}</a>)}
            <button type="button" onClick={() => onIr('historial')} className="rounded-xl bg-[#8B7CFF] py-2 text-[#050608]">Registrar</button>
          </div>
          <p className="text-[10px] text-slate-500">La compra ocurre fuera de Valúo, con las condiciones del proveedor.</p>
        </section>
      )}
    </div>
  );
}
