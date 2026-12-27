import { useEffect } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';

const formato = (v) => {
  const n = Math.round(v);
  return (n < 0 ? '-' : '') + new Intl.NumberFormat('es-CO').format(Math.abs(n));
};

// Cifra en COP que sube/baja con física de resorte y cambia de color con transición suave.
export default function AnimatedNumber({ value, color = '#e8ecf4', prefix = '$', className = '' }) {
  const mv = useMotionValue(value);
  const texto = useTransform(mv, formato);

  useEffect(() => {
    const control = animate(mv, value, { type: 'spring', stiffness: 90, damping: 20, mass: 0.8 });
    return () => control.stop();
  }, [value, mv]);

  return (
    <motion.span className={className} initial={false} animate={{ color }} transition={{ duration: 0.6 }}>
      {prefix}
      <motion.span>{texto}</motion.span>
    </motion.span>
  );
}
