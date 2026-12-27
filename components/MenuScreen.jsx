import { Calculator, ChevronRight, LayoutGrid, ListOrdered, Settings, Wallet } from 'lucide-react';

const OPCIONES = [
  ['cuentas', 'Cuentas', 'Saldos por moneda', Wallet],
  ['historial', 'Movimientos', 'Historial y reglas', ListOrdered],
  ['calculadora', 'Calculadora y tasas', 'COP, VES, USD y USDT', Calculator],
  ['barra', 'Personalizar barra', 'Elige hasta 5 accesos', LayoutGrid],
  ['config', 'Configuración', 'Alertas, respaldo y borrado', Settings],
];

export default function MenuScreen({ onIr }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#090c12]">
      {OPCIONES.map(([id, titulo, detalle, Icono]) => (
        <button key={id} type="button" onClick={() => onIr(id)} className="flex w-full items-center gap-3 border-b border-white/5 p-2.5 text-left last:border-0 active:bg-white/5">
          <span className="rounded-xl bg-[#8B7CFF]/15 p-2 text-[#8B7CFF]"><Icono size={20} /></span>
          <span className="flex-1">
            <span className="block font-semibold text-white">{titulo}</span>
            <span className="block text-xs text-slate-400">{detalle}</span>
          </span>
          <ChevronRight size={18} className="text-slate-500" />
        </button>
      ))}
    </div>
  );
}
