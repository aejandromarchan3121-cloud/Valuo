import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { Check, Hourglass } from 'lucide-react';
import SelectorCategoria from './SelectorCategoria';
import { sugerir, todas } from '../modules/categorias';
import { requiereEspera, segundosRestantes } from '../modules/expenseGuard';
import { PALETA, fmtCOP } from '../modules/budgetEngine';
import CategoriaIcon from './CategoriaIcon';

const RAPIDOS = [5000, 10000, 20000, 50000];
import { formatear } from '../modules/money';

export default function QuickAddSheet({ open, onClose, config, onGasto, onCobro, cuentas = [], propias = [], movimientos = [], onNuevaCategoria }) {
  const [cuentaId, setCuentaId] = useState('');
  const cuenta = cuentas.find((c) => c.id === cuentaId);
  const moneda = cuenta?.moneda ?? 'COP';
  const [cuentaCobro, setCuentaCobro] = useState('');
  const destino = cuentas.find((c) => c.id === cuentaCobro);
  const monedaCobro = destino?.moneda ?? 'COP';
  const controls = useDragControls();
  const montoInputRef = useRef(null);
  const [modo, setModo] = useState('gasto');
  const [monto, setMonto] = useState('');
  const [elegida, setElegida] = useState(null); // null = la decide la nota
  const lista = todas(propias);
  const [nota, setNota] = useState('');
  const sugerida = sugerir(nota, lista, movimientos);
  const detalle = lista.find((c) => c.id === (elegida ?? sugerida)) ?? lista.find((c) => c.id === 'otros');
  const categoria = detalle.bucket;
  const [error, setError] = useState('');
  const [cobroMonto, setCobroMonto] = useState(config.ingreso);
  const [cicloDias, setCicloDias] = useState(config.cicloDias);
  const [esperaInicio, setEsperaInicio] = useState(null);
  const [tick, setTick] = useState(Date.now());

  useEffect(() => {
    if (!open) return;
    setModo('gasto');
    setMonto('');
    setElegida(null);
    setNota('');
    setError('');
    setCobroMonto(config.ingreso);
    setCuentaCobro('');
    setCicloDias(config.cicloDias);
    setEsperaInicio(null);

    // Enfocar después de que termine la animación de entrada evita que el teclado frene la hoja en Android
    const timer = setTimeout(() => {
      montoInputRef.current?.focus({ preventScroll: true });
    }, 320);

    return () => clearTimeout(timer);
  }, [open, config.ingreso, config.cicloDias]);

  useEffect(() => {
    if (esperaInicio === null) return undefined;
    const t = setInterval(() => setTick(Date.now()), 200);
    return () => clearInterval(t);
  }, [esperaInicio]);

  useEffect(() => { setEsperaInicio(null); }, [categoria]);

  const enEspera = esperaInicio !== null;
  const restante = enEspera ? segundosRestantes(esperaInicio, config.esperaSeg, tick) : 0;
  const avance =
    enEspera && config.esperaSeg > 0
      ? Math.min(100, ((config.esperaSeg - restante) / config.esperaSeg) * 100)
      : 100;
  const montoNum = Number(monto.replace(',', '.')) || 0;

  const guardar = (confirmado) => {
    if (montoNum <= 0) {
      setError('Escribe un monto mayor a cero.');
      return;
    }
    if (!confirmado && requiereEspera(categoria) && config.esperaSeg > 0) {
      setError('');
      setEsperaInicio(Date.now());
      setTick(Date.now());
      return;
    }
    const r = onGasto({ categoria, sub: detalle.id, monto: montoNum, nota, moneda, cuentaId: cuenta?.id ?? null });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    onClose();
  };

  const guardarCobro = () => {
    const r = onCobro({ moneda: monedaCobro, cuentaId: destino?.id ?? null, monto: Number(String(cobroMonto).replace(',', '.')) || 0, cicloDias: Number(cicloDias) || 14 });
    if (!r.ok) {
      setError(r.error);
      return;
    }
    onClose();
  };

const [tecladoAlto, setTecladoAlto] = useState(0);

useEffect(() => {
  if (!open || !window.visualViewport) return;

  const actualizarViewport = () => {
    const vv = window.visualViewport;
    const altoTeclado = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    setTecladoAlto(altoTeclado);
  };

  actualizarViewport();
  window.visualViewport.addEventListener('resize', actualizarViewport);
  window.visualViewport.addEventListener('scroll', actualizarViewport);

  return () => {
    window.visualViewport.removeEventListener('resize', actualizarViewport);
    window.visualViewport.removeEventListener('scroll', actualizarViewport);
    setTecladoAlto(0);
  };
}, [open]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="fondo"
            className="fixed inset-0 z-40 bg-black/75"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
  key="hoja"
  className="fixed inset-x-0 z-[50] mx-auto max-w-md overflow-y-auto overscroll-contain rounded-t-[32px] border border-b-0 border-white/15 bg-[#090c12] px-5 pt-3 shadow-2xl will-change-transform"
  style={{
    bottom: `${tecladoAlto}px`,
    maxHeight: tecladoAlto > 0 ? `calc(100dvh - ${tecladoAlto}px - 16px)` : '90dvh',
    paddingBottom: tecladoAlto > 0 ? '16px' : 'calc(env(safe-area-inset-bottom) + 24px)',
  }}
  drag="y"
  dragControls={controls}
  dragListener={false}
  dragConstraints={{ top: 0, bottom: 0 }}
  dragElastic={{ top: 0, bottom: 0.6 }}
  onDragEnd={(_, info) => {
    if (info.offset.y > 100 || info.velocity.y > 500) onClose();
  }}
  initial={{ y: '100%' }}
  animate={{ y: 0 }}
  exit={{ y: '100%' }}
  transition={{ type: 'spring', damping: 28, stiffness: 300 }}
>

            <div
              className="flex justify-center pb-3 pt-1"
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => controls.start(e)}
            >
              <div className="h-1.5 w-12 rounded-full bg-white/20" />
            </div>

            <div className="mb-4 grid grid-cols-2 rounded-2xl bg-white/5 p-1">
              {[
                ['gasto', 'Gasto'],
                ['cobro', 'Cobro'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setModo(id);
                    setError('');
                    setEsperaInicio(null);
                  }}
                  className="relative rounded-xl py-2.5 text-sm font-semibold"
                >
                  {modo === id && (
                    <motion.div
                      layoutId="sheet-tab"
                      className="absolute inset-0 rounded-xl bg-[#1d4ed8]"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10 text-white">{label}</span>
                </button>
              ))}
            </div>

            {modo === 'gasto' ? (
              <div className="space-y-4">
                <div>
                  {cuentas.length > 0 && (
                    <select aria-label="Cuenta" value={cuentaId} onChange={(e) => { setCuentaId(e.target.value); setMonto(''); setEsperaInicio(null); }} className="mb-3 w-full rounded-2xl border border-white/10 bg-[#050608] px-4 py-3 text-sm text-white">
                      <option value="">Sin cuenta (COP)</option>
                      {cuentas.map((c) => <option key={c.id} value={c.id}>{c.nombre} ({c.moneda})</option>)}
                    </select>
                  )}
                  <label className="text-xs text-slate-400">Monto en {moneda}</label>
                  <input
                    ref={montoInputRef}
                    inputMode={moneda === 'COP' ? 'numeric' : 'decimal'}
                    value={monto}
                    placeholder="0"
                    onChange={(e) => {
                      setMonto(moneda === 'COP' ? e.target.value.replace(/\D/g, '').slice(0, 9) : e.target.value.replace(/[^\d.,]/g, '').slice(0, 10));
                      setError('');
                      setEsperaInicio(null);
                    }}
                    className="mt-1 w-full rounded-2xl border border-white/10 bg-[#0f131c] px-4 py-3 text-3xl font-bold text-white outline-none focus:border-[#3b82f6]"
                  />
                  <div className="mt-2 flex gap-2">
                    {moneda === 'COP' && RAPIDOS.map((v) => (
                      <motion.button
                        key={v}
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => {
                          setMonto(String(montoNum + v));
                          setEsperaInicio(null);
                        }}
                        className="flex-1 rounded-xl bg-white/5 py-2 text-xs font-semibold text-slate-200"
                      >
                        +{v / 1000}k
                      </motion.button>
                    ))}
                  </div>
                </div>

                <input
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  maxLength={80}
                  placeholder="Nota (ej. pasaje autobús)"
                  className="w-full rounded-2xl border border-white/10 bg-[#0f131c] px-4 py-3 text-sm text-white outline-none focus:border-[#3b82f6]"
                />

                {sugerida && !elegida && <p className="text-[11px] text-[#8B7CFF]">Categoría sugerida: {detalle.nombre}</p>}
                <SelectorCategoria lista={lista} activa={detalle.id} onElegir={setElegida} onCrear={onNuevaCategoria} />

                <AnimatePresence>
                  {enEspera && (
                    <motion.div
                      key="pausa"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="rounded-2xl border border-[#eab308]/40 bg-[#eab308]/10 p-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#facc15]">
                          <motion.div
                            animate={{ rotate: [0, 180, 180, 360] }}
                            transition={{ repeat: Infinity, duration: 2.4 }}
                          >
                            <Hourglass size={16} />
                          </motion.div>
                          Espera antes de comprar
                        </div>
                        <p className="mt-1 text-sm text-slate-300">
                          ¿Lo necesitas o solo lo quieres? Son {formatear(montoNum, moneda)} de tu margen libre.
                        </p>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                          <motion.div
                            className="h-full rounded-full"
                            animate={{
                              width: `${avance}%`,
                              backgroundColor: restante === 0 ? PALETA.verde : PALETA.azul,
                            }}
                            transition={{ ease: 'linear', duration: 0.2 }}
                          />
                        </div>
                        <div className="mt-3 flex gap-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setEsperaInicio(null)}
                            className="flex-1 rounded-xl bg-white/10 py-2.5 text-sm font-semibold text-white"
                          >
                            No comprar
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            disabled={restante > 0}
                            onClick={() => guardar(true)}
                            className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                            style={{
                              background: restante > 0 ? '#334155' : PALETA.azulOscuro,
                            }}
                          >
                            {restante > 0 ? `Guardar igual (${restante}s)` : 'Guardar igual'}
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {error && <p className="text-sm text-[#ef4444]">{error}</p>}
                {!enEspera && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => guardar(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold text-white"
                    style={{ background: PALETA.azulOscuro }}
                  >
                    <Check size={20} /> Registrar gasto
                  </motion.button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  {cuentas.length > 0 && (
                    <select aria-label="Cuenta del cobro" value={cuentaCobro} className="mb-3 w-full rounded-2xl border border-white/10 bg-[#050608] px-4 py-3 text-sm text-white"
                      onChange={(e) => { setCuentaCobro(e.target.value); const c = cuentas.find((x) => x.id === e.target.value); setCobroMonto(!c || c.moneda === 'COP' ? config.ingreso : ''); }}>
                      <option value="">Sin cuenta (COP)</option>
                      {cuentas.map((c) => <option key={c.id} value={c.id}>{c.nombre} ({c.moneda})</option>)}
                    </select>
                  )}
                  <label className="text-xs text-slate-400">Monto del cobro en {monedaCobro}</label>
                  <input
                    inputMode="numeric"
                    value={cobroMonto}
                    onChange={(e) => setCobroMonto(monedaCobro === 'COP' ? e.target.value.replace(/\D/g, '').slice(0, 9) : e.target.value.replace(/[^\d.,]/g, '').slice(0, 10))}
                    className="mt-1 w-full rounded-2xl border border-white/10 bg-[#0f131c] px-4 py-3 text-3xl font-bold text-white outline-none focus:border-[#3b82f6]"
                  />
                  {monedaCobro === 'COP' && (
                    <input type="range" min={500000} max={1000000} step={10000} aria-label="Ajustar monto"
                      value={Math.min(1000000, Math.max(500000, Number(cobroMonto) || 500000))}
                      onChange={(e) => setCobroMonto(e.target.value)} className="mt-3 w-full accent-blue-500" />
                  )}
                </div>
                <div>
                  <label className="text-xs text-slate-400">Días hasta el próximo cobro</label>
                  <div className="mt-1 flex gap-2">
                    {[14, 21].map((d) => (
                      <motion.button
                        key={d}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setCicloDias(d)}
                        className="flex-1 rounded-xl border py-2.5 text-sm font-semibold"
                        style={{
                          borderColor: Number(cicloDias) === d ? PALETA.azul : 'rgba(255,255,255,0.08)',
                          background: Number(cicloDias) === d ? 'rgba(59,130,246,0.14)' : '#0f131c',
                        }}
                      >
                        {d} días
                      </motion.button>
                    ))}
                    <input
                      inputMode="numeric"
                      value={cicloDias}
                      onChange={(e) => setCicloDias(e.target.value.replace(/\D/g, '').slice(0, 2))}
                      className="w-20 rounded-xl border border-white/10 bg-[#0f131c] px-3 text-center text-sm font-semibold text-white outline-none focus:border-[#3b82f6]"
                    />
                  </div>
                </div>
                <p className="rounded-2xl bg-[#1d4ed8]/15 p-3 text-sm text-slate-300">
                  Al guardar se aparta {config.ahorroPct}% (
                  {fmtCOP(((Number(cobroMonto) || 0) * config.ahorroPct) / 100)}) y empieza un ciclo
                  nuevo.
                </p>
                {error && <p className="text-sm text-[#ef4444]">{error}</p>}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={guardarCobro}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold text-white"
                  style={{ background: PALETA.verde }}
                >
                  <Check size={20} /> Registrar cobro
                </motion.button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
