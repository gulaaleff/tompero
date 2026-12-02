import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Chave publicável (pública por definição): o acesso aos dados é protegido pelas regras de acesso por linha no banco.
const PADRAO_URL = 'https://sglyrnsuotgsrscpmmsb.supabase.co';
const PADRAO_KEY = 'sb_publishable_9XLFXNr1ynkKUpoXwqVaTA_t9EpeYcx';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || PADRAO_URL;
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || PADRAO_KEY;
const desligado = import.meta.env.VITE_SEM_NUVEM === '1';

export const sb: SupabaseClient | null = !desligado && url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } }) : null;
export const temNuvem = !!sb;
