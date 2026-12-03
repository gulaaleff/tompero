import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Chave publicável (pública por definição): o acesso aos dados é protegido pelas regras de acesso por linha no banco.
const PADRAO_URL = 'https://sglyrnsuotgsrscpmmsb.supabase.co';
const PADRAO_KEY = 'sb_publishable_9XLFXNr1ynkKUpoXwqVaTA_t9EpeYcx';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || PADRAO_URL;
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || PADRAO_KEY;
const desligado = import.meta.env.VITE_SEM_NUVEM === '1';

// Link de "Esqueci a senha": marca antes de o cliente ler e limpar o endereço.
// Fica na sessionStorage para sobreviver a um recarregamento (ex.: atualização do app).
const CHAVE_REC = 'tompero:recuperacao';
if (typeof location !== 'undefined' && /type=recovery/.test(location.hash)) sessionStorage.setItem(CHAVE_REC, String(Date.now()));
export function emRecuperacao() {
  const t = Number(sessionStorage.getItem(CHAVE_REC) || 0);
  return t > 0 && Date.now() - t < 60 * 60 * 1000;
}
export function fimRecuperacao() { sessionStorage.removeItem(CHAVE_REC); }

export const sb: SupabaseClient | null = !desligado && url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } }) : null;
export const temNuvem = !!sb;
