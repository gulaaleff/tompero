import { useEffect, useState } from 'preact/hooks';
import { liveQuery } from 'dexie';
import { db } from './db';
import type { Ajustes, Perfil } from './types';
import { FATORES_PADRAO, PESO_CRIANCA } from './porcoes';
import { sb } from './supabase';
import type { Session } from '@supabase/supabase-js';

export function useLive<T>(fn: () => Promise<T> | T, deps: any[] = []): T | undefined {
  const [v, setV] = useState<T | undefined>(undefined);
  useEffect(() => {
    const sub = liveQuery(fn as any).subscribe({ next: (x: any) => setV(x), error: (e) => console.error(e) });
    return () => sub.unsubscribe();
  }, deps);
  return v;
}

export function ajustesPadrao(): Ajustes {
  return { id: 'ajustes', fatores: JSON.parse(JSON.stringify(FATORES_PADRAO)), pesoCrianca: PESO_CRIANCA, secoes: {}, alteradoEm: 0 };
}
export async function lerAjustes(): Promise<Ajustes> {
  const a = (await db.config.get('ajustes')) as Ajustes | undefined;
  return a ? { ...ajustesPadrao(), ...a } : ajustesPadrao();
}
export function useAjustes() { return useLive(lerAjustes, []); }
export function usePerfil() { return useLive(async () => (await db.config.get('perfil')) as Perfil | undefined, []); }

export function useRota() {
  const [h, setH] = useState(location.hash.slice(1) || '/');
  useEffect(() => {
    const f = () => { setH(location.hash.slice(1) || '/'); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return h;
}
export function ir(path: string) { location.hash = path; }
export function voltar(padrao = '/') { if (history.length > 1) history.back(); else ir(padrao); }

let sessaoAtual: Session | null = null;
const ouv = new Set<(s: Session | null) => void>();
if (sb) {
  sb.auth.getSession().then(({ data }) => { sessaoAtual = data.session; ouv.forEach((f) => f(sessaoAtual)); });
  sb.auth.onAuthStateChange((_e, s) => { sessaoAtual = s; ouv.forEach((f) => f(s)); });
}
export function useSessao() {
  const [s, setS] = useState<Session | null | undefined>(sb ? undefined : null);
  useEffect(() => { if (!sb) return; ouv.add(setS as any); if (sessaoAtual) setS(sessaoAtual); else sb.auth.getSession().then(({ data }) => setS(data.session)); return () => { ouv.delete(setS as any); }; }, []);
  return s;
}

let toastFn: ((m: string) => void) | null = null;
export function registrarToast(f: (m: string) => void) { toastFn = f; }
export function avisar(m: string) { toastFn?.(m); }
