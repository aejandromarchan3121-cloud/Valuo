import { Utensils, Wine, Sparkles, PiggyBank, MoreHorizontal, Banknote } from 'lucide-react';

const MAPA = { comida: Utensils, bebidas: Wine, impulso: Sparkles, ahorro: PiggyBank, otros: MoreHorizontal, cobro: Banknote };

export default function CategoriaIcon({ categoria, size = 18, color = 'currentColor' }) {
  const Icono = MAPA[categoria] || MoreHorizontal;
  return <Icono size={size} color={color} strokeWidth={2} />;
}
