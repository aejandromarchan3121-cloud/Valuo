const caja = 'rounded-2xl border border-white/10 bg-[#090c12] p-3';
const campo = 'mt-1 w-full rounded-xl border border-white/10 bg-[#050608] px-3 py-2 text-sm text-white outline-none';
const REGLAS = [['ahorroPct', 'Ahorro al cobrar', 0, 30, 1, '%', 'ahorro'], ['comidaPct', 'Comida (de lo que queda tras ahorrar)', 10, 70, 1, '%', 'comida'], ['topeBebidasPct', 'Tope de bebidas', 0, 25, 1, '%', 'bebidas'], ['esperaSeg', 'Pausa antes de un impulso', 0, 60, 5, ' s']];

export default function Presupuestos({ config, reparto, fmt, onCambiar }) {
  const numero = (clave, label, min = 0, max = 1e12) => (
    <label className="block text-[11px] text-slate-400">
      {label}
      <input key={config[clave]} inputMode="numeric" defaultValue={config[clave]} className={campo}
        onBlur={(e) => onCambiar({ [clave]: Math.max(min, Math.min(max, Number(e.target.value.replace(/\D/g, '')) || 0)) })} />
    </label>
  );

  return (
    <div className="space-y-2.5">
      <section className={`${caja} grid grid-cols-2 gap-2`}>
        {numero('ingreso', 'Ingreso por cobro (COP)')}
        {numero('cicloDias', 'Días del ciclo', 1, 60)}
      </section>
      <section className={`${caja} space-y-2`}>
        {REGLAS.map(([clave, label, min, max, paso, sufijo, tope]) => (
          <label key={clave} className="block">
            <span className="flex justify-between text-xs">
              <span className="text-slate-300">{label}</span>
              <span className="font-bold text-white">{config[clave]}{sufijo}{tope && ` · ${fmt(reparto[tope])}`}</span>
            </span>
            <input type="range" min={min} max={max} step={paso} value={config[clave]} onChange={(e) => onCambiar({ [clave]: Number(e.target.value) })} className="w-full accent-[#8B7CFF]" />
          </label>
        ))}
      </section>
      <section className={`${caja} space-y-2`}>
        {numero('metaEmergencia', 'Meta del fondo de emergencia (0 = un cobro)')}
        <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
          Bajar el tope de bebidas 1 punto en cada cobro
          <input type="checkbox" checked={config.bajarTopeCadaCiclo} onChange={(e) => onCambiar({ bajarTopeCadaCiclo: e.target.checked })} className="h-5 w-5 accent-[#8B7CFF]" />
        </label>
      </section>
    </div>
  );
}
