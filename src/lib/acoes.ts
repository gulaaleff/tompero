import { db, salvar, apagar } from './db';
import type { Receita, ReceitaBase, Lista, Evento, Colecao } from './types';
import { uid } from './util';
import { calcularFator, escalar, consolidar } from './porcoes';
import { lerAjustes } from './hooks';
import { agendarSync } from './sync';

export async function noCaderno(catalogoId: string) {
  return db.receitas.filter((r) => r.catalogoId === catalogoId).first();
}

export async function adicionarAoCaderno(b: ReceitaBase): Promise<Receita> {
  const ja = await noCaderno(b.id);
  if (ja) return ja;
  const r: Receita = { ...JSON.parse(JSON.stringify(b)), id: uid(), catalogoId: b.id, jaFiz: false, vezes: 0, favorita: false, criadaEm: Date.now(), alteradoEm: Date.now() };
  await salvar('receitas', r); agendarSync();
  return r;
}

export function receitaVazia(): Receita {
  return { id: uid(), origem: 'propria', titulo: '', tipo: 'Principal', pais: 'Brasil', tags: [], rendimento: 4, ingredientes: [{ nome: '', qtd: null, unidade: 'g' }], passos: [''], jaFiz: false, vezes: 0, favorita: false, criadaEm: Date.now(), alteradoEm: Date.now() };
}

export async function gravarReceita(r: Receita) { await salvar('receitas', r); agendarSync(); }

export async function removerReceita(id: string) {
  for (const f of await db.fotos.where('receitaId').equals(id).toArray()) await apagar('fotos', f.id);
  for (const c of await db.colecoes.toArray()) if (c.receitas.includes(id)) await salvar('colecoes', { ...c, receitas: c.receitas.filter((x) => x !== id) });
  await apagar('receitas', id); agendarSync();
}

export async function marcarFeita(r: Receita, nota?: number) {
  await salvar('receitas', { ...r, jaFiz: true, vezes: (r.vezes || 0) + 1, ultimaVez: Date.now(), nota: nota ?? r.nota }); agendarSync();
}

export async function listaDaReceita(r: Receita, fator: number, rotulo: string): Promise<Lista> {
  const aj = await lerAjustes();
  const itens = consolidar([{ receita: r.titulo, ingredientes: escalar(r.ingredientes, fator) }], aj.secoes);
  const l: Lista = { id: uid(), nome: `${r.titulo} · ${rotulo}`, origem: { tipo: 'receita', id: r.id }, itens, criadaEm: Date.now(), alteradoEm: Date.now() };
  await salvar('listas', l); agendarSync();
  return l;
}

export async function fatorDoItem(ev: Evento, i: Evento['itens'][number], rendimento: number) {
  if (i.fatorManual != null) return i.fatorManual;
  const aj = await lerAjustes();
  return calcularFator({ adultos: ev.adultos, criancas: ev.criancas, rendimento, papel: i.papel, contexto: ev.tipo === 'festa' ? 'festa' : (ev.itens.length > 1 ? 'acomp' : 'so'), outras: Math.max(0, ev.itens.length - 1), fatores: aj.fatores, pesoCrianca: aj.pesoCrianca });
}

export async function listaDoEvento(ev: Evento): Promise<Lista> {
  const aj = await lerAjustes();
  const entradas = [];
  for (const i of ev.itens) {
    const r = await db.receitas.get(i.receitaId);
    if (!r) continue;
    entradas.push({ receita: r.titulo, ingredientes: escalar(r.ingredientes, await fatorDoItem(ev, i, r.rendimento)) });
  }
  const itens = consolidar(entradas, aj.secoes);
  const antiga = ev.listaId ? await db.listas.get(ev.listaId) : undefined;
  if (antiga) { // preserva marcações
    for (const it of itens) { const o = antiga.itens.find((x) => x.nome === it.nome); if (o) { it.comprado = o.comprado; it.jaTenho = o.jaTenho; } }
    for (const m of antiga.itens.filter((x) => x.manual)) itens.push(m);
  }
  const l: Lista = { id: antiga?.id ?? uid(), nome: ev.nome, origem: { tipo: 'evento', id: ev.id }, itens, criadaEm: antiga?.criadaEm ?? Date.now(), alteradoEm: Date.now() };
  await salvar('listas', l);
  await salvar('eventos', { ...ev, listaId: l.id }); agendarSync();
  return l;
}

export async function novaColecao(nome: string, cor: string): Promise<Colecao> {
  const n = await db.colecoes.count();
  const c: Colecao = { id: uid(), nome, cor, ordem: n, receitas: [], alteradoEm: Date.now() };
  await salvar('colecoes', c); agendarSync(); return c;
}
