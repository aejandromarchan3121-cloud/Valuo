import { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase';
import { estadoInicial, importarJSON } from './storageSync';

const leer = (k) => localStorage.getItem(`valuo:${k}`);
const poner = (k, v) => localStorage.setItem(`valuo:${k}`, v);

export default function useNube(estado, setEstado) {
  const [uid, setUid] = useState(null);
  const [intento, setIntento] = useState(0);
  const previo = useRef(estado);
  const listo = useRef(false);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setUid(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUid(s?.user.id ?? null));
    const reintentar = () => setIntento((n) => n + 1);
    window.addEventListener('online', reintentar);
    return () => { data.subscription.unsubscribe(); window.removeEventListener('online', reintentar); };
  }, []);

  // Al entrar: decide si manda la nube o este teléfono.
  useEffect(() => {
    listo.current = false;
    if (!uid) return;
    supabase.from('valuo_estados').select('data').eq('user_id', uid).maybeSingle().then(({ data, error }) => {
      if (error) return;
      const dueno = leer('dueno');
      const ajeno = dueno && dueno !== uid;
      const nube = data && importarJSON(JSON.stringify(data.data));
      if (data && !nube.ok) return;
      let nuevo = null;
      if (data && (ajeno || (data.data.mod || 0) > Number(leer('mod') || 0))) {
        nuevo = nube.estado;
        poner('mod', data.data.mod || 0);
      } else if (ajeno) nuevo = estadoInicial();
      poner('dueno', uid);
      listo.current = true;
      if (nuevo) { previo.current = nuevo; setEstado(nuevo); }
      else setEstado((e) => { const copia = { ...e }; previo.current = copia; return copia; });
      setTimeout(() => setIntento((n) => n + 0.5), 0);
    });
  }, [uid, Math.floor(intento)]);

  // Cada cambio se guarda en la nube tras una pausa corta.
  useEffect(() => {
    if (previo.current !== estado) { previo.current = estado; poner('mod', Date.now()); }
    if (!listo.current) return undefined;
    const t = setTimeout(() => {
      const mod = Number(leer('mod') || Date.now());
      supabase.from('valuo_estados')
        .upsert({ user_id: uid, data: { ...estado, mod }, actualizado: new Date().toISOString() })
        .then(({ error }) => error && console.warn('Sin sincronizar:', error.message));
    }, 1200);
    return () => clearTimeout(t);
  }, [estado, intento, uid]);
}
