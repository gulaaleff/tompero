import type { Receita, ReceitaBase, Lista, Ingrediente } from './types';
import { fmtIngrediente, fmtItemLista, SECOES } from './porcoes';
import { sb } from './supabase';
import { db, salvar } from './db';
import { uid } from './util';

export function linkApp(hash: string) {
  return `${location.origin}${location.pathname}#${hash}`;
}

export function textoReceita(r: ReceitaBase, ings?: Ingrediente[], rend?: string, link?: string) {
  const L: string[] = [`*${r.titulo}*`, `${r.tipo} · ${r.pais}${rend ? ' · ' + rend : ` · rende ${r.rendimento} porções`}`, '', '*Ingredientes*'];
  for (const i of ings ?? r.ingredientes) L.push(`• ${fmtIngrediente(i)}`);
  L.push('', '*Modo de preparo*');
  r.passos.forEach((p, n) => L.push(`${n + 1}. ${p}`));
  if (link) L.push('', link);
  L.push('', '_Enviado pelo Tômpero_');
  return L.join('\n');
}

export function textoLista(l: Lista, link?: string) {
  const L: string[] = [`*${l.nome}*`, ''];
  for (const s of SECOES) {
    const itens = l.itens.filter((i) => i.secao === s && !i.comprado && !i.jaTenho);
    if (!itens.length) continue;
    L.push(`*${s}*`);
    for (const i of itens) L.push(`☐ ${i.nome} — ${fmtItemLista(i)}`);
    L.push('');
  }
  if (link) L.push(link, '');
  L.push('_Enviado pelo Tômpero_');
  return L.join('\n');
}

export function abrirWhatsApp(texto: string) {
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
}

export async function copiar(texto: string) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}

export async function compartilharNativo(titulo: string, texto: string) {
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); return true; } catch { return false; } }
  return false;
}

/** Cria link só leitura. Requer conta. */
export async function criarLink(tipo: 'receita' | 'lista', item: Receita | Lista): Promise<string> {
  if (!sb) throw new Error('Configure a conta para gerar links.');
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw new Error('Entre na sua conta para gerar links.');
  const existente = (await db.compartilhados.where('itemId').equals(item.id).toArray()).find((c) => c.ativo);
  const code = existente?.code ?? uid(14);
  const titulo = tipo === 'receita' ? (item as Receita).titulo : (item as Lista).nome;
  const data: any = { ...item };
  if (tipo === 'receita') {
    const capa = await db.fotos.where('receitaId').equals(item.id).filter((f) => f.capa).first();
    if (capa?.blob) {
      const path = `${session.user.id}/${code}.webp`;
      const up = await sb.storage.from('publico').upload(path, capa.blob, { upsert: true, contentType: capa.blob.type });
      if (!up.error) data.fotoPublica = sb.storage.from('publico').getPublicUrl(path).data.publicUrl;
    }
  }
  const { error } = await sb.from('shares').upsert({ code, tipo, titulo, data, ativo: true });
  if (error) throw error;
  await salvar('compartilhados', { code, tipo, titulo, itemId: item.id, ativo: true, criadoEm: existente?.criadoEm ?? Date.now(), alteradoEm: Date.now() });
  return linkApp('/s/' + code);
}

export async function desativarLink(code: string) {
  if (sb) await sb.from('shares').update({ ativo: false }).eq('code', code);
  const c = await db.compartilhados.get(code);
  if (c) await salvar('compartilhados', { ...c, ativo: false });
}

export async function abrirCompartilhado(code: string) {
  if (!sb) return null;
  const { data } = await sb.from('shares').select('tipo,titulo,data,ativo').eq('code', code).maybeSingle();
  return data;
}
