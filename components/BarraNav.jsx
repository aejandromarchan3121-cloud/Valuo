import { Plus } from 'lucide-react';
import { DESTINOS } from './destinos';

export default function BarraNav({ barra, activa, onIr, onNuevo, color }) {
  const abajo = 'env(safe-area-inset-bottom, 0px)';
  return (
    <>
      <button type="button" onClick={onNuevo} aria-label="Registrar gasto o cobro"
        className="fixed right-[max(1rem,calc(50%_-_13rem))] z-30 flex h-14 w-14 items-center justify-center rounded-full text-white active:scale-90"
        style={{ bottom: `calc(${abajo} + 80px)`, background: color, boxShadow: `0 0 22px ${color}88` }}>
        <Plus size={28} strokeWidth={2.6} />
      </button>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#090c12]/95 backdrop-blur-xl" style={{ paddingBottom: abajo }}>
        <div className="mx-auto flex max-w-md">
          {barra.map((id) => {
            const [label, Icono] = DESTINOS[id];
            const on = activa === id;
            return (
              <button key={id} type="button" onClick={() => onIr(id)} aria-label={label} aria-current={on ? 'page' : undefined}
                className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-2 ${on ? 'text-[#8B7CFF]' : 'text-slate-400'}`}>
                <span className={`rounded-full px-3 py-1 ${on ? 'bg-[#8B7CFF]/15' : ''}`}><Icono size={20} /></span>
                <span className="w-full truncate px-0.5 text-center text-[10px] font-semibold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
