import { useState } from 'react';
import { Bus, Ellipsis, Gamepad2, Gift, GraduationCap, HeartPulse, House, PawPrint, Plus, Shirt, ShoppingCart, Sparkles, Tag, Utensils, UtensilsCrossed, Wifi, Wine, Wrench, Zap } from 'lucide-react';

const ICONOS = { comida: Utensils, mercado: ShoppingCart, delivery: UtensilsCrossed, bebidas: Wine, impulso: Sparkles, viajes: Bus, mantenimiento: Wrench, internet: Wifi, casa: House, servicios: Zap, salud: HeartPulse, educacion: GraduationCap, ropa: Shirt, ocio: Gamepad2, mascotas: PawPrint, regalos: Gift, otros: Ellipsis };
const campo = 'w-full rounded-xl border border-white/10 bg-[#050608] px-3 py-2 text-sm text-white outline-none';

export default function SelectorCategoria({ lista, activa, onElegir, onCrear }) {
  const [creando, setCreando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [bucket, setBucket] = useState('otros');

  const crear = () => {
    if (!nombre.trim()) return;
    const id = `p${Date.now()}`;
    onCrear({ id, nombre: nombre.trim().slice(0, 20), bucket, color: '#8B7CFF', claves: '', propia: true });
    onElegir(id);
    setNombre(''); setCreando(false);
  };
  const boton = (id, nombreC, color, Icono, on, accion) => (
    <button key={id} type="button" aria-pressed={on} onClick={accion} className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border py-2 ${on ? 'border-[#8B7CFF] bg-[#8B7CFF]/15' : 'border-white/5 bg-white/5'}`}>
      <Icono size={18} color={color} />
      <span className="w-full truncate px-1 text-center text-[10px] font-semibold text-slate-200">{nombreC}</span>
    </button>
  );

  return (
    <div className="space-y-2">
      <div className="grid max-h-40 grid-cols-4 gap-1.5 overflow-y-auto overscroll-contain">
        {lista.map((c) => boton(c.id, c.nombre, c.color, ICONOS[c.id] ?? Tag, activa === c.id, () => onElegir(c.id)))}
        {boton('nueva', 'Nueva', '#8B7CFF', Plus, creando, () => setCreando(!creando))}
      </div>
      {creando && (
        <div className="flex gap-2">
          <input aria-label="Nombre de la categoría" placeholder="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} />
          <select aria-label="Se descuenta de" value={bucket} onChange={(e) => setBucket(e.target.value)} className={`${campo} !w-28`}>
            <option value="otros">Libre</option>
            <option value="comida">Comida</option>
            <option value="bebidas">Bebidas</option>
          </select>
          <button type="button" onClick={crear} className="rounded-xl bg-[#8B7CFF] px-3 text-sm font-semibold text-[#050608]">Crear</button>
        </div>
      )}
    </div>
  );
}
