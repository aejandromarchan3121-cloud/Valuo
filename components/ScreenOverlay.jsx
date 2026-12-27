import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, Minus, Pin, PinOff, ShieldCheck, X } from 'lucide-react';
import { COLOR_SEVERIDAD } from '../modules/alertOverlay';

const ICONOS = { rojo: AlertTriangle, amarillo: AlertTriangle, azul: Info, azulOscuro: ShieldCheck, verde: CheckCircle2 };
const spring = { type: 'spring', stiffness: 320, damping: 28 };

// Superposición flotante: banner expandible que se fija o se minimiza a una burbuja.
export default function ScreenOverlay({ alerta, onClose }) {
  const [min, setMin] = useState(false);
  const [fijada, setFijada] = useState(false);

  useEffect(() => {
    if (!alerta) return undefined;
    setMin(false);
    if (fijada) return undefined;
    const t = setTimeout(() => setMin(true), 6500);
    return () => clearTimeout(t);
  }, [alerta?.id, fijada]);

  const color = alerta ? COLOR_SEVERIDAD[alerta.severidad] : '#fff';
  const Icono = alerta ? ICONOS[alerta.severidad] : Info;
  const urgente = alerta?.severidad === 'rojo';

  return (
    <AnimatePresence>
      {alerta && !min && (
        <motion.div
          key="banner"
          layoutId="overlay-shell"
          role="alert"
          className="fixed inset-x-3 z-50 mx-auto max-w-md overflow-hidden rounded-3xl border backdrop-blur-xl"
          style={{
            top: 'calc(env(safe-area-inset-top) + 12px)',
            borderColor: `${color}88`,
            background: `linear-gradient(135deg, ${color}26, #090b10f2 60%)`,
            boxShadow: `0 12px 40px -8px ${color}66`,
          }}
          initial={{ y: -90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -90, opacity: 0 }}
          transition={spring}
        >
          <div className="flex items-start gap-3 p-4">
            <motion.div
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
              style={{ background: `${color}2b` }}
              animate={urgente ? { scale: [1, 1.12, 1] } : { scale: 1 }}
              transition={urgente ? { repeat: Infinity, duration: 1.4 } : undefined}
            >
              <Icono size={22} color={color} />
            </motion.div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-tight text-white">{alerta.titulo}</p>
              <p className="mt-1 text-sm leading-snug text-slate-300">{alerta.mensaje}</p>
            </div>
            <div className="flex shrink-0 flex-col gap-1">
              <button aria-label={fijada ? 'Soltar alerta' : 'Fijar alerta'} onClick={() => setFijada((f) => !f)} className="rounded-full p-1.5 text-slate-300 active:scale-90">
                {fijada ? <PinOff size={16} /> : <Pin size={16} />}
              </button>
              <button aria-label="Minimizar alerta" onClick={() => setMin(true)} className="rounded-full p-1.5 text-slate-300 active:scale-90">
                <Minus size={16} />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {alerta && min && (
        <motion.div
          key="burbuja"
          layoutId="overlay-shell"
          className="fixed right-3 z-50 flex items-center gap-1 rounded-full border p-1 backdrop-blur-xl"
          style={{ top: 'calc(env(safe-area-inset-top) + 12px)', borderColor: `${color}99`, background: '#090b10ee', boxShadow: `0 0 24px ${color}55` }}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.6, opacity: 0 }}
          transition={spring}
        >
          <motion.button
            aria-label="Expandir alerta"
            onClick={() => setMin(false)}
            whileTap={{ scale: 0.85 }}
            animate={urgente ? { boxShadow: [`0 0 0 0 ${color}88`, `0 0 0 12px ${color}00`] } : undefined}
            transition={urgente ? { repeat: Infinity, duration: 1.5 } : undefined}
            className="flex h-11 w-11 items-center justify-center rounded-full"
            style={{ background: `${color}2b` }}
          >
            <Icono size={22} color={color} />
          </motion.button>
          <button aria-label="Cerrar alerta" onClick={onClose} className="rounded-full p-2 text-slate-400 active:scale-90">
            <X size={14} />
          </button>
        </motion.div>
      )}

      {alerta && !min && (
        <motion.button
          key="cerrar"
          aria-label="Cerrar alerta"
          onClick={onClose}
          className="fixed z-50 rounded-full bg-black/70 p-1.5 text-slate-300"
          style={{ top: 'calc(env(safe-area-inset-top) + 4px)', right: 14 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <X size={12} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
