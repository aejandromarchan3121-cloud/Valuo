import { useRef } from 'react';
import { supabase } from '../supabase';
import { Bell, Download, LogOut, Trash2, Upload } from 'lucide-react';

export default function Configuracion({ notificaciones, onNotificar, onExportar, onImportar, onBorrar, confirmando, aviso }) {
  const archivo = useRef(null);
  const filas = [
    [Bell, notificaciones ? 'Notificaciones activas' : 'Activar notificaciones', onNotificar],
    [Download, 'Exportar respaldo', onExportar],
    [Upload, 'Importar respaldo', () => archivo.current?.click()],
    [Trash2, confirmando ? 'Toca otra vez para borrar' : 'Borrar todo', onBorrar, true],
    ...(supabase ? [[LogOut, 'Cerrar sesión', () => { localStorage.setItem('valuo:fuera', '1'); supabase.auth.signOut({ scope: 'local' }); }]] : []),
  ];
  return (
    <div className="space-y-2.5">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#090c12]">
        {filas.map(([Icono, label, accion, peligro], i) => (
          <button key={i} type="button" onClick={accion} className={`flex w-full items-center gap-3 border-b border-white/5 p-3 text-left text-sm font-semibold last:border-0 active:bg-white/5 ${peligro ? 'text-[#ef4444]' : 'text-white'}`}>
            <Icono size={18} className={peligro ? '' : 'text-[#8B7CFF]'} />{label}
          </button>
        ))}
      </div>
      <input ref={archivo} type="file" accept="application/json" className="hidden" onChange={onImportar} />
      {aviso && <p className="text-xs text-slate-400">{aviso}</p>}
    </div>
  );
}
