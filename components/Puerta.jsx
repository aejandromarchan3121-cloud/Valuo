import { useEffect, useState } from 'react';
import { supabase } from '../supabase';

const DUENO = 'valuo:dueno';
const DATOS = ['pulsofinanciero:v1', 'pulsofinanciero:respaldo-previo', 'valuo:meta-usdt'];
const campo = 'w-full rounded-xl border border-white/10 bg-[#050608] px-3 py-3 text-sm text-white outline-none';
const primario = 'w-full rounded-xl bg-[#8B7CFF] py-3 text-sm font-bold text-[#050608] disabled:opacity-50';
const enlace = 'w-full py-1 text-xs font-semibold text-[#8B7CFF]';

const traducir = (m = '') =>
  /invalid login/i.test(m) ? 'Correo o contraseña incorrectos.'
    : /already registered/i.test(m) ? 'Ese correo ya tiene cuenta.'
    : /fetch|network/i.test(m) ? 'Sin conexión. Revisa tu internet.'
    : /rate limit/i.test(m) ? 'Demasiados intentos. Espera un momento.'
    : /expired|invalid.*token|token.*invalid/i.test(m) ? 'El código no es válido o venció.'
    : 'No se pudo completar. Inténtalo de nuevo.';

export default function Puerta({ children }) {
  const [usuario, setUsuario] = useState(undefined); // undefined = comprobando
  const [modo, setModo] = useState('entrar');
  const [f, setF] = useState({ correo: '', clave: '', codigo: '' });
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setUsuario(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento !== 'INITIAL_SESSION') setUsuario(s?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) return children; // sin .env la app sigue funcionando sin cuentas
  const dueno = localStorage.getItem(DUENO);
  // Sin internet entra quien ya había iniciado sesión en este teléfono y no la cerró.
  if (usuario === null && dueno && !navigator.onLine && !localStorage.getItem('valuo:fuera')) return children;
  if (usuario === undefined) return null;

  const enviar = async (e) => {
    e.preventDefault();
    setAviso(''); setOcupado(true);
    const email = f.correo.trim();
    const auth = supabase.auth;
    let r = {};
    try {
      if (modo === 'entrar') r = await auth.signInWithPassword({ email, password: f.clave });
      else if (modo === 'crear') {
        r = await auth.signUp({ email, password: f.clave });
        if (!r.error && !r.data.session) { setModo('entrar'); setAviso('Revisa tu correo para confirmar la cuenta y luego entra.'); }
      } else if (modo === 'olvido') {
        r = await auth.resetPasswordForEmail(email);
        if (!r.error) { setModo('codigo'); setF({ ...f, clave: '' }); setAviso('Te enviamos un código al correo.'); }
      } else {
        if (!usuario) r = await auth.verifyOtp({ email, token: f.codigo.trim(), type: 'recovery' });
        if (!r.error) r = await auth.updateUser({ password: f.clave });
        if (!r.error) setModo('entrar');
      }
    } catch (err) { r = { error: err }; }
    if (r.error) setAviso(traducir(r.error.message));
    setOcupado(false);
  };

  if (usuario && (!dueno || dueno === usuario.id) && modo !== 'codigo') {
    localStorage.setItem(DUENO, usuario.id);
    localStorage.removeItem('valuo:fuera');
    return children;
  }

  if (usuario && modo !== 'codigo') {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-3 p-6 text-center">
        <p className="text-sm text-slate-300">Este teléfono guarda los datos de otra cuenta.</p>
        <button type="button" className={primario} onClick={() => supabase.auth.signOut()}>Entrar con la otra cuenta</button>
        <button type="button" className="py-2 text-sm font-semibold text-[#ef4444]"
          onClick={() => { if (!confirmar) { setConfirmar(true); return; } DATOS.forEach((k) => localStorage.removeItem(k)); localStorage.setItem(DUENO, usuario.id); setConfirmar(false); }}>
          {confirmar ? 'Toca otra vez para borrar esos datos' : 'Borrar esos datos y usar esta cuenta'}
        </button>
      </main>
    );
  }

  const input = (clave, props) => <input required {...props} aria-label={props.placeholder} value={f[clave]} onChange={(e) => setF({ ...f, [clave]: e.target.value })} className={campo} />;
  const titulo = { entrar: 'Entrar', crear: 'Crear cuenta', olvido: 'Enviar código', codigo: 'Cambiar contraseña' }[modo];
  const ir = (m) => { setModo(m); setAviso(''); };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6">
      <h1 className="text-4xl font-extrabold text-white">Valúo</h1>
      <p className="mb-6 text-sm text-slate-400">Tu margen de cada día, en tu moneda.</p>
      <form onSubmit={enviar} className="space-y-2.5">
        {input('correo', { type: 'email', placeholder: 'Correo', autoComplete: 'email' })}
        {modo === 'codigo' && input('codigo', { inputMode: 'numeric', placeholder: 'Código del correo' })}
        {modo !== 'olvido' && input('clave', { type: 'password', minLength: 8, placeholder: modo === 'codigo' ? 'Contraseña nueva' : 'Contraseña (mínimo 8)', autoComplete: modo === 'entrar' ? 'current-password' : 'new-password' })}
        {aviso && <p role="status" className="text-xs text-slate-300">{aviso}</p>}
        <button type="submit" disabled={ocupado} className={primario}>{ocupado ? 'Un momento…' : titulo}</button>
      </form>
      <div className="mt-3">
        <button type="button" className={enlace} onClick={() => ir(modo === 'entrar' ? 'crear' : 'entrar')}>{modo === 'entrar' ? '¿No tienes cuenta? Créala' : 'Ya tengo cuenta'}</button>
        {modo === 'entrar' && <button type="button" className={enlace} onClick={() => ir('olvido')}>Olvidé mi contraseña</button>}
      </div>
    </main>
  );
}
