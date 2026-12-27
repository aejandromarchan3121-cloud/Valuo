import { ArrowUp, Check, Plus } from 'lucide-react';
import { DESTINOS, MAX_ACCESOS } from './destinos';

export default function PersonalizarBarra({ barra, onCambiar }) {
  const lleno = barra.length >= MAX_ACCESOS;
  const orden = [...barra, ...Object.keys(DESTINOS).filter((id) => !barra.includes(id))];
  const subir = (i) => { const v = [...barra]; [v[i - 1], v[i]] = [v[i], v[i - 1]]; onCambiar(v); };

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-400">{barra.length} de {MAX_ACCESOS} accesos. El primero de la lista va a la izquierda. Menú siempre queda.</p>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#090c12]">
        {orden.map((id) => {
          const [label, Icono] = DESTINOS[id];
          const i = barra.indexOf(id);
          const puesto = i >= 0;
          return (
            <div key={id} className="flex items-center gap-3 border-b border-white/5 p-3 last:border-0">
              <Icono size={20} className="text-[#8B7CFF]" />
              <span className="flex-1 font-semibold text-white">{label}</span>
              {i > 0 && (
                <button type="button" aria-label={`Mover ${label} antes`} onClick={() => subir(i)} className="rounded-full bg-white/5 p-2 text-slate-300"><ArrowUp size={16} /></button>
              )}
              <button type="button" aria-pressed={puesto} aria-label={`${puesto ? 'Quitar' : 'Agregar'} ${label}`}
                disabled={id === 'menu' || (!puesto && lleno)}
                onClick={() => onCambiar(puesto ? barra.filter((x) => x !== id) : [...barra, id])}
                className={`rounded-full p-2 disabled:opacity-40 ${puesto ? 'bg-[#8B7CFF] text-[#050608]' : 'bg-white/5 text-slate-300'}`}>
                {puesto ? <Check size={16} /> : <Plus size={16} />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
