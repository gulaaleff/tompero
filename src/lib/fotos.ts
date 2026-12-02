import { db, salvar } from './db';
import type { Foto } from './types';
import { uid } from './util';

export async function comprimir(file: Blob, max = 1280, qualidade = 0.82): Promise<{ blob: Blob; w: number; h: number }> {
  const bmp = await createImageBitmap(file);
  const esc = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * esc), h = Math.round(bmp.height * esc);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  let blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/webp', qualidade));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', qualidade));
  return { blob: blob!, w, h };
}

export async function adicionarFoto(receitaId: string, file: File, capa: boolean) {
  const { blob, w, h } = await comprimir(file);
  if (capa) {
    const outras = await db.fotos.where('receitaId').equals(receitaId).toArray();
    for (const o of outras) if (o.capa) await salvar('fotos', { ...o, capa: false });
  }
  const f: Foto = { id: uid(), receitaId, blob, w, h, capa, criadaEm: Date.now(), alteradoEm: Date.now() };
  await salvar('fotos', f);
  return f;
}

const urls = new Map<string, string>();
export function urlDaFoto(f?: Foto | null) {
  if (!f?.blob) return undefined;
  const k = f.id + ':' + f.alteradoEm;
  if (!urls.has(k)) urls.set(k, URL.createObjectURL(f.blob));
  return urls.get(k);
}
