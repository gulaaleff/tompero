import Dexie, { type Table } from 'dexie';
import type { Receita, Foto, Colecao, Evento, Lista, Ajustes, Perfil, Compartilhado, ReceitaBase, FotoExemplo } from './types';

export interface Outbox { id?: number; kind: string; key: string; at: number }
export interface Meta { k: string; v: any }
export interface CacheImg { termo: string; foto: FotoExemplo | null; at: number }

class TomperoDB extends Dexie {
  receitas!: Table<Receita, string>;
  fotos!: Table<Foto, string>;
  colecoes!: Table<Colecao, string>;
  eventos!: Table<Evento, string>;
  listas!: Table<Lista, string>;
  config!: Table<Ajustes | Perfil, string>;
  compartilhados!: Table<Compartilhado, string>;
  repo!: Table<ReceitaBase, string>;
  outbox!: Table<Outbox, number>;
  meta!: Table<Meta, string>;
  cacheImg!: Table<CacheImg, string>;
  constructor() {
    super('tompero');
    this.version(1).stores({
      receitas: 'id, titulo, tipo, pais, jaFiz, favorita, alteradoEm',
      fotos: 'id, receitaId, alteradoEm',
      colecoes: 'id, ordem',
      eventos: 'id, data, alteradoEm',
      listas: 'id, alteradoEm',
      config: 'id',
      compartilhados: 'code, itemId',
      repo: 'id, titulo, tipo, pais, origem',
      outbox: '++id, kind, key',
      meta: 'k',
      cacheImg: 'termo'
    });
  }
}

export const db = new TomperoDB();

export const SYNC_TABLES = ['receitas', 'fotos', 'colecoes', 'eventos', 'listas', 'config', 'compartilhados'] as const;
export type SyncKind = typeof SYNC_TABLES[number];

const listeners = new Set<() => void>();
export function onLocalChange(fn: () => void) { listeners.add(fn); return () => listeners.delete(fn); }

/** Grava localmente e marca para sincronizar. */
export async function salvar<T extends { alteradoEm: number }>(kind: SyncKind, obj: T & any) {
  obj.alteradoEm = Date.now();
  const key = kind === 'compartilhados' ? obj.code : obj.id;
  await db.transaction('rw', (db as any)[kind], db.outbox, async () => {
    await (db as any)[kind].put(obj);
    await db.outbox.add({ kind, key, at: obj.alteradoEm });
  });
  listeners.forEach((f) => f());
  return obj as T;
}

export async function apagar(kind: SyncKind, key: string) {
  await db.transaction('rw', (db as any)[kind], db.outbox, async () => {
    await (db as any)[kind].delete(key);
    await db.outbox.add({ kind, key, at: Date.now() });
  });
  listeners.forEach((f) => f());
}

export async function getMeta<T = any>(k: string, padrao?: T): Promise<T> {
  const m = await db.meta.get(k);
  return (m ? m.v : padrao) as T;
}
export async function setMeta(k: string, v: any) { await db.meta.put({ k, v }); }
