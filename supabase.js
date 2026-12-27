import { createClient } from '@supabase/supabase-js';

// Solo la clave pública (anon/publishable). La service_role NUNCA va en la app.
const url = import.meta.env.VITE_SUPABASE_URL;
const clave = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && clave ? createClient(url, clave) : null;
