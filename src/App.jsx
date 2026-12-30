import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Activity, Bell, CalendarClock, Download, History, PiggyBank, Settings, ShieldCheck, Trash2, Upload } from 'lucide-react';
import SplashPulse from './../components/SplashPulse';
import AnimatedNumber from './../components/AnimatedNumber';
import CategoriaIcon from './../components/CategoriaIcon';
import QuickAddSheet from './../components/QuickAddSheet';
import { App as AppNativa } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import BarraNav from './../components/BarraNav';
import PersonalizarBarra from './../components/PersonalizarBarra';
import { cargarBarra, guardarBarra } from './../components/destinos';
import Movimientos from './../components/Movimientos';
import Presupuestos from './../components/Presupuestos';
import Configuracion from './../components/Configuracion';
import { todas } from './../modules/categorias';
import Inicio from './../components/Inicio';
import Cuentas from './../components/Cuentas';
import MenuScreen from './../components/MenuScreen';
import Calculadora from './../components/Calculadora';
import ScreenOverlay from './../components/ScreenOverlay';
import { CONFIG_INICIAL, DIA, ESTADOS, PALETA, colorBarra, colorFondo, fmtCOP, fondoActual, metaFondo, proyecciones, resumen } from './../modules/budgetEngine';
import { CATEGORIAS, agregar, borrar, crearMovimiento, uid } from './../modules/expenseGuard';
import { COLOR_SEVERIDAD, generarAlertas, notificar, pedirPermiso } from './../modules/alertOverlay';
import { cargar, estadoInicial, exportarJSON, guardar, importarJSON, limpiar } from './../modules/storageSync';
import useNube from './../modules/useNube';
import { sincronizarTasas } from './../modules/ratesSync';
import { migrarMovimiento } from './../modules/money';

const spring = { type: 'spring', stiffness: 260, damping: 26 };
const lista = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: spring } };

const REGLAS = [
  'Protege primero lo esencial: comida y necesidades básicas.',
  'Bebidas / alcohol tiene un tope estricto; bájalo ciclo a ciclo.',
  'Separa el ahorro apenas registras el cobro.',
  'Completa tu fondo de emergencia (meta: un cobro completo).',
  'Espera antes de comprar: los impulsos pasan por una pausa.',
  'Gasta según el presupuesto diario real, no según lo que sientes que tienes.',
];

function Tarjeta({ children, color, className = '' }) {
  return (
    <motion.div variants={item} className={`rounded-3xl border bg-[#0f131c]/80 p-4 backdrop-blur-xl ${className}`}
      style={{ borderColor: color ? `${color}55` : 'rgba(255,255,255,0.08)' }}>
      {children}
    </motion.div>
  );
}

function Barra({ pct, color, alto = 10 }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/5" style={{ height: alto }}>
      <motion.div className="h-full rounded-full" initial={false}
        animate={{ width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: color }}
        transition={{ type: 'spring', stiffness: 80, damping: 18 }} style={{ boxShadow: `0 0 14px ${color}77` }} />
    </div>
  );
}

function FilaBarra({ icono, titulo, gastado, tope, pctV, destacado }) {
  const color = colorBarra(pctV);
  return (
    <div className={destacado ? 'rounded-2xl p-3' : ''} style={destacado ? { background: `${color}14`, border: `1px solid ${color}44` } : undefined}>
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-white"><CategoriaIcon categoria={icono} color={color} />{titulo}</span>
        <span className="text-xs text-slate-400">{fmtCOP(gastado)} / {fmtCOP(tope)}</span>
      </div>
      <Barra pct={pctV} color={color} alto={destacado ? 14 : 10} />
      <div className="mt-1 text-right text-xs font-semibold" style={{ color }}>{Math.round(pctV)}%</div>
    </div>
  );
}

function Semaforo({ activo }) {
  const luces = ['buen_margen', 'termino_medio', 'crisis'];
  return (
    <div className="flex items-center gap-3">
      {luces.map((id) => {
        const e = ESTADOS[id];
        const on = activo === id;
        return (
          <motion.div key={id} className="flex flex-col items-center gap-1" animate={{ opacity: on ? 1 : 0.28, scale: on ? 1.08 : 0.92 }} transition={spring}>
            <div className="h-5 w-5 rounded-full" style={{ background: e.color, boxShadow: on ? `0 0 18px ${e.color}` : 'none' }} />
            <span className="text-[10px] font-medium text-slate-300">{e.label}</span>
          </motion.div>
        );
      })}
    </div>
  );
}

function Slider({ label, value, min, max, step, onChange, formato = (v) => v }) {
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="text-slate-300">{label}</span><span className="font-semibold text-white">{formato(value)}</span></div>
      <input type="range" min={min} max={max} step={step} value={Math.min(max, Math.max(min, value))} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 w-full accent-blue-500" />
    </div>
  );
}

function Num({ label, value, onChange }) {
  return (
    <label className="block text-sm text-slate-300">
      {label}
      <input type="number" inputMode="numeric" value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="mt-1 w-full rounded-xl border border-white/10 bg-[#090b10] px-3 py-2.5 text-white outline-none focus:border-[#3b82f6]" />
    </label>
  );
}

export default function App()
 {
  const [showSplash, setShowSplash] = useState(true);
  const [estado, setEstado] = useState(() => cargar() || estadoInicial());
  const [tab, setTab] = useState('inicio');
  const [hoja, setHoja] = useState(false);
  const [barra, setBarra] = useState(cargarBarra);
  const [now, setNow] = useState(Date.now());
  const [overlay, setOverlay] = useState(null);
  const [aviso, setAviso] = useState('');
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  useNube(estado, setEstado);
  useEffect(() => {
    sincronizarTasas(estado.tasas).then((r) => {
      if (r.cambioAlgo) setEstado((e) => ({ ...e, tasas: { ...r.tasas, vesActiva: e.tasas.vesActiva } }));
    });
  }, []);
  const heroCtl = useAnimationControls();
  const prevAlerta = useRef(null);
  const archivo = useRef(null);
  const { config, movimientos } = estado;

  useEffect(() => { guardar(estado); }, [estado]);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    const sub = AppNativa.addListener('backButton', () => {
      if (hoja) setHoja(false);
      else if (overlay) setOverlay(null);
      else if (!barra.includes(tab) && tab !== 'ajustes' && tab !== 'inicio') setTab('menu');
      else if (tab !== 'inicio') setTab('inicio');
      else AppNativa.exitApp();
    });
    return () => { sub.then((s) => s.remove()); };
  }, [hoja, overlay, tab, barra]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);

  const res = useMemo(() => resumen(config, movimientos, now), [config, movimientos, now]);
  const alertas = useMemo(() => generarAlertas(res), [res]);
  const proy = useMemo(() => proyecciones(config, res), [config, res]);
  const colorEstado = ESTADOS[res.estadoGlobal].color;

  useEffect(() => {
    const top = alertas[0];
    if (!top || prevAlerta.current === top.id) return;
    const primera = prevAlerta.current === null;
    prevAlerta.current = top.id;
    if (primera && top.severidad !== 'rojo' && top.severidad !== 'amarillo') return;
    setOverlay(top);
    if (config.notificaciones && (top.severidad === 'rojo' || top.severidad === 'amarillo')) notificar(top);
  }, [alertas, config.notificaciones]);

  const setConfig = (patch) => setEstado((e) => ({ ...e, config: { ...e.config, ...patch } }));
  const rebote = () => heroCtl.start({ scale: [1, 1.04, 0.99, 1], transition: { duration: 0.5 } });

  const addGasto = ({ sub, categoria, monto, nota, moneda, cuentaId }) => {
    const r = crearMovimiento({ tipo: 'gasto', categoria, sub, monto, nota, moneda, cuentaId, tasas: estado.tasas });
    if (!r.ok) return r;
    setEstado((e) => ({ ...e, movimientos: agregar(e.movimientos, r.mov) }));
    rebote();
    return r;
  };

  const addCobro = ({ monto: original, cicloDias, moneda, cuentaId }) => {
    const c = crearMovimiento({ tipo: 'cobro', categoria: 'cobro', monto: original, nota: 'Cobro', moneda, cuentaId, tasas: estado.tasas });
    if (!c.ok) return c;
    const monto = c.mov.monto; // el ciclo siempre va en COP
    const ahorroMonto = Math.round((monto * config.ahorroPct) / 100);
    const meta = config.metaEmergencia > 0 ? config.metaEmergencia : monto;
    const destino = fondoActual(movimientos) < meta ? 'emergencia' : 'ahorro';
    const nuevos = [c.mov];
    if (ahorroMonto > 0) {
      const a = crearMovimiento({ tipo: 'ahorro', categoria: 'ahorro', monto: ahorroMonto, nota: destino === 'emergencia' ? 'Ahorro al fondo de emergencia' : 'Ahorro separado', destino, fecha: Date.now() + 1 });
      nuevos.unshift(a.mov);
    }
    setEstado((e) => ({
      ...e,
      config: { ...e.config, ingreso: monto, cicloDias, inicio: Date.now(), topeBebidasPct: e.config.bajarTopeCadaCiclo ? Math.max(0, e.config.topeBebidasPct - 1) : e.config.topeBebidasPct },
      movimientos: [...nuevos, ...e.movimientos],
    }));
    rebote();
    return { ok: true };
  };

  const quitar = (id) => setEstado((e) => ({ ...e, movimientos: borrar(e.movimientos, id) }));

  const activarNotificaciones = async () => {
    if (config.notificaciones) { setConfig({ notificaciones: false }); setAviso('Notificaciones desactivadas.'); return; }
    const r = await pedirPermiso();
    if (r === 'granted') { setConfig({ notificaciones: true }); setAviso('Notificaciones activadas.'); }
    else setAviso('Este dispositivo no permite notificaciones; usaré la alerta flotante en pantalla.');
  };

  const demoAlerta = (sev) => {
    const textos = {
      rojo: ['Crisis: tope superado', 'Pausa los gastos no esenciales hasta el próximo cobro.'],
      amarillo: ['Precaución: término medio', 'Te acercas a un límite. Revisa antes de gastar.'],
      azul: ['Seguimiento activo', 'Información del ciclo: todo se está registrando.'],
      azulOscuro: ['Resguardo protegido', 'Tu fondo de emergencia sigue en su bóveda.'],
      verde: ['Buen margen', 'Vas por buen camino, sigue así.'],
    };
    setOverlay({ id: `demo-${sev}-${Date.now()}`, severidad: sev, titulo: textos[sev][0], mensaje: textos[sev][1] });
  };

  const cargarDemo = () => {
    const inicio = Date.now() - 8 * DIA;
    const cfg = { ...config, ingreso: 800000, cicloDias: 14, ahorroPct: 10, metaEmergencia: 0, comidaPct: 40, topeBebidasPct: 8, inicio };
    const mk = (tipo, categoria, monto, nota, d, extra = {}) => ({ id: uid(), tipo, categoria, monto, nota, fecha: inicio + d * DIA + 3600000, ...extra });
    const movs = [
      mk('cobro', 'cobro', 800000, 'Cobro', 0),
      mk('ahorro', 'ahorro', 80000, 'Ahorro al fondo de emergencia', 0, { destino: 'emergencia', fecha: inicio + 3700000 }),
      mk('gasto', 'comida', 150000, 'Mercado', 1), mk('gasto', 'comida', 60000, 'Almuerzos', 5),
      mk('gasto', 'bebidas', 30000, 'Cervezas', 3), mk('gasto', 'impulso', 25000, 'Audífonos', 4), mk('gasto', 'otros', 15000, 'Transporte', 6),
    ].sort((a, b) => b.fecha - a.fecha);
    prevAlerta.current = null;
    setEstado({ ...estadoInicial(), config: cfg, movimientos: movs.map(migrarMovimiento) });
  };

  const reiniciar = () => {
    if (!confirmarBorrado) { setConfirmarBorrado(true); setTimeout(() => setConfirmarBorrado(false), 4000); return; }
    setConfirmarBorrado(false); limpiar(); prevAlerta.current = null; setEstado(estadoInicial()); setOverlay(null); };

  const importar = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const lector = new FileReader();
    lector.onload = () => {
      const r = importarJSON(String(lector.result));
      if (r.ok) { prevAlerta.current = null; setEstado(r.estado); setAviso('Respaldo importado.'); } else setAviso(r.error);
    };
    lector.readAsText(f);
    e.target.value = '';
  };

  const orden = { inicio: 0, ajustes: 1, menu: 2, historial: 3, calculadora: 3, barra: 3, cuentas: 3, config: 3 };
  const pestana = barra.includes(tab) ? tab : 'menu';
  const TITULOS = { inicio: 'Tu margen de hoy', ajustes: 'Presupuestos', config: 'Configuración', menu: 'Menú', historial: 'Movimientos', calculadora: 'Calculadora y tasas', barra: 'Personalizar barra', cuentas: 'Cuentas' };



  return (
    <div className="min-h-screen bg-[#050608] text-slate-100">
      <div className="pointer-events-none fixed inset-0" style={{ background: `radial-gradient(60% 40% at 50% 0%, ${colorEstado}1a, transparent 70%)` }} />
      <main className="relative mx-auto max-w-md px-4 pb-44" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 20px)' }}>
        <header className="mb-5">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">{tab === 'inicio' ? 'Valúo' : TITULOS[tab]}</h1>
          {tab === 'inicio' && <p className="text-sm text-slate-400">{TITULOS[tab]}</p>}
        </header>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, x: 24 * (orden[tab] || 1) - 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={spring}>
            {tab === 'inicio' ? <><Inicio cuentas={estado.cuentas} movimientos={movimientos} transferencias={estado.transferencias} tasas={estado.tasas} onIr={setTab} res={res} config={config} color={colorEstado} estadoLabel={ESTADOS[res.estadoGlobal].label} heroCtl={heroCtl} /></> : tab === 'historial' ? <Movimientos movimientos={movimientos} transferencias={estado.transferencias} cuentas={estado.cuentas} tasas={estado.tasas} categorias={{ ...CATEGORIAS, ...Object.fromEntries(todas(estado.categorias).map((c) => [c.id, c.nombre])) }} reglas={REGLAS} onBorrar={quitar} onTransferencias={(transferencias) => setEstado((e) => ({ ...e, transferencias }))} /> : tab === 'menu' ? <MenuScreen onIr={setTab} />
              : tab === 'cuentas' ? <Cuentas transferencias={estado.transferencias} cuentas={estado.cuentas} movimientos={movimientos} tasas={estado.tasas} onCambiar={(cuentas) => setEstado((e) => ({ ...e, cuentas }))} />
              : tab === 'barra' ? <PersonalizarBarra barra={barra} onCambiar={(v) => setBarra(guardarBarra(v))} />
              : tab === 'calculadora' ? <Calculadora tasas={estado.tasas} onTasas={(tasas) => setEstado((e) => ({ ...e, tasas }))} /> : tab === 'config' ? <Configuracion notificaciones={config.notificaciones} onNotificar={activarNotificaciones} onExportar={async () => { const r = await exportarJSON(estado); if (!r.ok) setAviso(r.error); }} onImportar={importar} onBorrar={reiniciar} confirmando={confirmarBorrado} aviso={aviso} />
              : <Presupuestos config={config} reparto={res.reparto} fmt={fmtCOP} onCambiar={setConfig} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <BarraNav barra={barra} activa={pestana} onIr={setTab} onNuevo={() => setHoja(true)} color={PALETA.verde} />

      <QuickAddSheet open={hoja} onClose={() => setHoja(false)} config={config} onGasto={addGasto} cuentas={estado.cuentas} onCobro={addCobro} propias={estado.categorias} movimientos={movimientos} onNuevaCategoria={(c) => setEstado((e) => ({ ...e, categorias: [...e.categorias, c] }))} />
      <ScreenOverlay alerta={overlay} onClose={() => setOverlay(null)} />
      <SplashPulse visible={showSplash} onFinish={() => setShowSplash(false)} durationMs={1800} />
    </div>
  );
}
