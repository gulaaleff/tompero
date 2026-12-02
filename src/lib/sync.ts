import { db, SYNC_TABLES, getMeta, setMeta, type SyncKind } from './db';
import { sb } from './supabase';

let rodando = false;
const ouvintes = new Set<(s: EstadoSync) => void>();
export interface EstadoSync { status: 'local' | 'ok' | 'sincronizando' | 'offline' | 'erro'; ultima?: number; erro?: string }
let estado: EstadoSync = { status: sb ? 'ok' : 'local' };
export function onSync(fn: (s: EstadoSync) => void) { ouvintes.add(fn); fn(estado); return () => ouvintes.delete(fn); }
function set(s: EstadoSync) { estado = s; ouvintes.forEach((f) => f(s)); }

const chave = (k: SyncKind, o: any) => (k === 'compartilhados' ? o.code : o.id);

export async function sincronizar() {
  if (!sb || rodando) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  if (!navigator.onLine) { set({ ...estado, status: 'offline' }); return; }
  rodando = true; set({ ...estado, status: 'sincronizando' });
  const uid = session.user.id;
  try {
    // ENVIAR
    const pend = await db.outbox.toArray();
    const ultimos = new Map<string, { kind: SyncKind; key: string; ids: number[] }>();
    for (const p of pend) {
      const k = `${p.kind}|${p.key}`;
      const e = ultimos.get(k) ?? { kind: p.kind as SyncKind, key: p.key, ids: [] };
      e.ids.push(p.id!); ultimos.set(k, e);
    }
    for (const e of ultimos.values()) {
      const obj: any = await (db as any)[e.kind].get(e.key);
      let data: any = null;
      if (obj) {
        if (e.kind === 'fotos' && obj.blob && !obj.remoto) {
          const path = `${uid}/${obj.id}.webp`;
          const up = await sb.storage.from('fotos').upload(path, obj.blob, { upsert: true, contentType: obj.blob.type || 'image/webp' });
          if (up.error) throw up.error;
          obj.remoto = path;
          await db.fotos.update(obj.id, { remoto: path });
        }
        data = { ...obj }; delete data.blob;
      }
      const { error } = await sb.from('user_docs').upsert({
        user_id: uid, kind: e.kind, id: e.key, data, deleted: !obj,
        updated_at: new Date(obj?.alteradoEm ?? Date.now()).toISOString()
      });
      if (error) throw error;
      await db.outbox.bulkDelete(e.ids);
    }
    // RECEBER
    const desde = await getMeta<string>(`pull:${uid}`, '1970-01-01T00:00:00Z');
    let maior = desde;
    for (;;) {
      const { data, error } = await sb.from('user_docs').select('kind,id,data,updated_at,deleted').gt('updated_at', maior).order('updated_at').limit(500);
      if (error) throw error;
      if (!data?.length) break;
      for (const row of data) {
        if (!(SYNC_TABLES as readonly string[]).includes(row.kind)) continue;
        const tabela = (db as any)[row.kind];
        const remoto = Date.parse(row.updated_at);
        const local: any = await tabela.get(row.id);
        const pendente = await db.outbox.where('key').equals(row.id).filter((o) => o.kind === row.kind).count();
        if (pendente) continue;
        if (row.deleted) { if (local && (local.alteradoEm ?? 0) <= remoto) await tabela.delete(row.id); continue; }
        if (!local || (local.alteradoEm ?? 0) < remoto) {
          const obj = { ...row.data };
          if (row.kind === 'fotos') {
            obj.blob = local?.blob;
            if (!obj.blob && obj.remoto) {
              const dl = await sb.storage.from('fotos').download(obj.remoto);
              if (!dl.error) obj.blob = dl.data;
            }
          }
          await tabela.put(obj);
        }
        maior = row.updated_at;
      }
      if (data.length < 500) break;
    }
    await setMeta(`pull:${uid}`, maior);
    set({ status: 'ok', ultima: Date.now() });
  } catch (err: any) {
    set({ ...estado, status: navigator.onLine ? 'erro' : 'offline', erro: String(err?.message ?? err) });
  } finally { rodando = false; }
}

export function iniciarSync() {
  if (!sb) return;
  sincronizar();
  window.addEventListener('online', () => sincronizar());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincronizar(); });
  setInterval(() => { if (document.visibilityState === 'visible') sincronizar(); }, 60_000);
}

let timer: any;
export function agendarSync() { clearTimeout(timer); timer = setTimeout(sincronizar, 1500); }

export { chave };
