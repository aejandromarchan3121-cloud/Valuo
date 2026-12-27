import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const PUNTOS = [
  { color: '#22c55e', filled: true },
  { color: '#eab308', filled: true },
  { color: '#ef4444', filled: true },
  { color: '#3b82f6', filled: true },
  { color: '#3b82f6', filled: false },
];

const ONDA_PATH = 'M 24 88 L 54 88 L 74 58 L 96 108 L 122 28 L 146 114 L 168 68 L 188 86 L 216 86';

export default function SplashPulse({ visible, onFinish, durationMs = 1800 }) {
  useEffect(() => {
    if (!visible || !onFinish) return undefined;
    const t = setTimeout(onFinish, durationMs);
    return () => clearTimeout(t);
  }, [visible, onFinish, durationMs]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash-pulse"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#050608] px-6"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          <div className="relative flex h-64 w-64 flex-col items-center justify-center rounded-[44px] border border-white/10 bg-[#080b10] shadow-2xl">
            <motion.svg
              viewBox="0 0 240 150"
              className="h-36 w-52 overflow-visible"
              aria-label="Cargando PulsoFinanciero"
              animate={{ y: [0, -2.5, 0, 2.5, 0] }}
              transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
            >
              <defs>
                <linearGradient id="pulsoGrad" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="25%" stopColor="#22c55e" />
                  <stop offset="55%" stopColor="#84cc16" />
                  <stop offset="80%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#ef4444" />
                </linearGradient>

                <filter id="pulsoGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Resplandor que pulsa en bucle */}
              <motion.path
                d={ONDA_PATH}
                fill="none"
                stroke="url(#pulsoGrad)"
                strokeWidth="9.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#pulsoGlow)"
                animate={{
                  opacity: [0.22, 0.55, 0.22],
                  strokeWidth: [8.5, 10.5, 8.5],
                }}
                transition={{ repeat: Infinity, duration: 1.35, ease: 'easeInOut' }}
              />

              {/* Onda base continua */}
              <path
                d={ONDA_PATH}
                fill="none"
                stroke="url(#pulsoGrad)"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Pulso energético viajando por la onda */}
              <motion.path
                d={ONDA_PATH}
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="42 260"
                animate={{ strokeDashoffset: [42, -260] }}
                transition={{ repeat: Infinity, duration: 1.25, ease: 'linear' }}
                opacity="0.85"
              />

              {/* Anillo expansivo en el pico */}
              <motion.circle
                cx="122"
                cy="24"
                r="11"
                fill="none"
                stroke="#22c55e"
                strokeWidth="2.2"
                animate={{ scale: [0.75, 1.75, 0.75], opacity: [0.9, 0, 0.9] }}
                transition={{ repeat: Infinity, duration: 1.35, ease: 'easeOut' }}
                style={{ transformOrigin: '122px 24px' }}
              />

              {/* Punto central del pico */}
              <motion.circle
                cx="122"
                cy="24"
                r="6.5"
                fill="#22c55e"
                animate={{ scale: [1, 1.22, 1] }}
                transition={{ repeat: Infinity, duration: 1.35, ease: 'easeInOut' }}
                style={{ transformOrigin: '122px 24px' }}
              />
            </motion.svg>

            {/* Cinco puntos inferiores */}
            <div className="mt-2 flex items-center gap-3.5">
              {PUNTOS.map((dot, idx) => (
                <motion.span
                  key={idx}
                  className="h-2.5 w-2.5 rounded-full"
                  style={
                    dot.filled
                      ? { backgroundColor: dot.color, boxShadow: `0 0 8px ${dot.color}88` }
                      : { border: `2px solid ${dot.color}`, backgroundColor: 'transparent' }
                  }
                  animate={{ scale: [0.85, 1.25, 0.85], opacity: [0.45, 1, 0.45] }}
                  transition={{
                    repeat: Infinity,
                    duration: 1.1,
                    delay: idx * 0.14,
                    ease: 'easeInOut',
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
