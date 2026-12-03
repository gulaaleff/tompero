import type { Ingrediente, Unidade, Papel, Contexto, ItemLista, ReceitaBase } from './types';
import { normalizar, uid, fmtNum } from './util';

export const PAPEIS: { v: Papel; nome: string }[] = [
  { v: 'principal', nome: 'Principal' }, { v: 'acompanhamento', nome: 'Acompanhamento' },
  { v: 'entrada', nome: 'Entrada' }, { v: 'sobremesa', nome: 'Sobremesa' }, { v: 'petisco', nome: 'Petisco' }
];

/** RN-01: fator de contexto por papel. Chaves: so, acomp, festa13, festa4 */
export const FATORES_PADRAO: Record<string, Record<Papel, number>> = {
  so: { principal: 1, acompanhamento: 1, entrada: 1, sobremesa: 1, petisco: 1 },
  acomp: { principal: 0.8, acompanhamento: 0.5, entrada: 0.4, sobremesa: 1, petisco: 0.5 },
  festa13: { principal: 0.6, acompanhamento: 0.4, entrada: 0.3, sobremesa: 0.6, petisco: 0.5 },
  festa4: { principal: 0.4, acompanhamento: 0.3, entrada: 0.25, sobremesa: 0.5, petisco: 0.35 }
};
export const PESO_CRIANCA = 0.5;

export function chaveContexto(ctx: Contexto, outras: number) {
  if (ctx === 'festa') return outras >= 4 ? 'festa4' : 'festa13';
  return ctx;
}

export interface EntradaFator {
  adultos: number; criancas: number; rendimento: number; papel: Papel;
  contexto: Contexto; outras: number; fatores?: Record<string, Record<Papel, number>>; pesoCrianca?: number;
}

export function pessoasEquivalentes(adultos: number, criancas: number, peso = PESO_CRIANCA) {
  return Math.max(0, adultos) + Math.max(0, criancas) * peso;
}

export function fatorContexto(e: EntradaFator) {
  const f = e.fatores ?? FATORES_PADRAO;
  return f[chaveContexto(e.contexto, e.outras)][e.papel];
}

/** fator = (adultos + peso × crianças) × fator_contexto ÷ rendimento */
export function calcularFator(e: EntradaFator) {
  const pessoas = pessoasEquivalentes(e.adultos, e.criancas, e.pesoCrianca ?? PESO_CRIANCA);
  const fc = fatorContexto(e);
  const rend = e.rendimento > 0 ? e.rendimento : 1;
  return (pessoas * fc) / rend;
}

/* ---------- unidades ---------- */
export const CONTAVEIS: Unidade[] = ['un', 'dente', 'lata', 'maco', 'fatia'];
const ML: Partial<Record<Unidade, number>> = { ml: 1, l: 1000, xic: 240, cs: 15, cc: 5 };
const G: Partial<Record<Unidade, number>> = { g: 1, kg: 1000 };

export function dimensao(u: Unidade): 'massa' | 'volume' | 'conta' | 'livre' {
  if (u in G) return 'massa';
  if (u in ML) return 'volume';
  if (CONTAVEIS.includes(u)) return 'conta';
  return 'livre';
}

/** RN-04: arredondamento de uma quantidade já escalonada, na unidade original. */
export function arredondar(q: number, u: Unidade): number {
  if (CONTAVEIS.includes(u)) return Math.max(1, Math.ceil(q - 1e-9));
  if (u === 'g' || u === 'ml') {
    if (q < 20) return Math.max(1, Math.round(q));
    return Math.round(q / 10) * 10;
  }
  if (u === 'kg' || u === 'l') return Math.round(q * 100) / 100;
  if (u === 'xic' || u === 'cs' || u === 'cc') return Math.max(0.25, Math.round(q * 4) / 4);
  return Math.round(q * 100) / 100;
}

export function escalar(ings: Ingrediente[], fator: number): Ingrediente[] {
  return ings.map((i) => {
    if (i.qtd == null || i.unidade === 'agosto' || i.unidade === 'pitada') return { ...i };
    return { ...i, qtd: arredondar(i.qtd * fator, i.unidade) };
  });
}

const FRAC: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾' };
export function fmtQtd(q: number | null, u: Unidade) {
  if (q == null || u === 'agosto') return '';
  if (u === 'xic' || u === 'cs' || u === 'cc') {
    const int = Math.floor(q); const fr = Math.round((q - int) * 100) / 100;
    const f = FRAC[String(fr)] ?? (fr ? fmtNum(fr) : '');
    return (int ? String(int) : '') + f || '0';
  }
  return fmtNum(q);
}

export function nomeUnidade(u: Unidade, q: number | null) {
  const plural = q != null && q > 1;
  switch (u) {
    case 'xic': return plural ? 'xícaras' : 'xícara';
    case 'cs': return plural ? 'colheres (sopa)' : 'colher (sopa)';
    case 'cc': return plural ? 'colheres (chá)' : 'colher (chá)';
    case 'dente': return plural ? 'dentes' : 'dente';
    case 'lata': return plural ? 'latas' : 'lata';
    case 'maco': return plural ? 'maços' : 'maço';
    case 'fatia': return plural ? 'fatias' : 'fatia';
    case 'pitada': return 'pitada';
    case 'un': return '';
    case 'agosto': return 'a gosto';
    case 'l': return 'L';
    default: return u;
  }
}

function plural1(p: string) {
  if (/s$/i.test(p)) return p;
  if (/ão$/.test(p)) return p.replace(/ão$/, 'ões');
  if (/[rz]$/.test(p)) return p + 'es';
  if (/l$/.test(p)) return p.replace(/l$/, 'is');
  if (/m$/.test(p)) return p.replace(/m$/, 'ns');
  if (/[aeiouáéíóúâêô]$/i.test(p)) return p + 's';
  return p;
}
const PREP = new Set(['de', 'em', 'para', 'sem', 'com', 'a', 'ao', 'do', 'da', 'dos', 'das', 'e', 'ou']);
export function singularizar(nome: string) {
  const [p, ...resto] = nome.split(' ');
  let w = p;
  if (/ões$/.test(w)) w = w.replace(/ões$/, 'ão');
  else if (/[aeo]s$/.test(w) && w.length > 3) w = w.slice(0, -1);
  return [w, ...resto].join(' ');
}

export function pluralizar(nome: string) {
  const ws = nome.split(' ');
  const out: string[] = [];
  let parar = false;
  for (const w of ws) { if (PREP.has(w.toLowerCase()) || /^\(/.test(w)) parar = true; out.push(parar ? w : plural1(w)); }
  return out.join(' ');
}

export function fmtIngrediente(i: Ingrediente) {
  if (i.unidade === 'agosto' || i.qtd == null) return `${i.nome} a gosto`;
  if (i.unidade === 'pitada') return `1 pitada de ${i.nome}`;
  const q = fmtQtd(i.qtd, i.unidade);
  const u = nomeUnidade(i.unidade, i.qtd);
  if (i.unidade === 'un') return `${q} ${i.qtd > 1 ? pluralizar(i.nome) : singularizar(i.nome)}`;
  return `${q} ${u} de ${i.nome}`;
}

/* ---------- consolidação (RN-05, RN-06, RN-07) ---------- */
export const SINONIMOS: Record<string, string> = {
  'tomate italiano': 'tomate', 'tomates italianos': 'tomate', 'cebola branca': 'cebola', 'alho picado': 'alho',
  'azeite extravirgem': 'azeite', 'azeite de oliva': 'azeite', 'oleo de soja': 'oleo', 'oleo vegetal': 'oleo',
  'acucar refinado': 'acucar', 'farinha de trigo peneirada': 'farinha de trigo', 'ovo': 'ovos', 'sal refinado': 'sal',
  'cheiro verde': 'cheiro verde', 'salsinha': 'salsa', 'coentro fresco': 'coentro', 'cebolinha verde': 'cebolinha'
};

export function chaveIngrediente(nome: string) {
  let n = normalizar(nome).replace(/\b(picad[oa]s?|em cubos|em rodelas|em tiras|ralad[oa]s?|fatiad[oa]s?|maduros?|grandes?|medios?|pequen[oa]s?|frescos?)\b/g, '').replace(/\s+/g, ' ').trim();
  if (SINONIMOS[n]) return SINONIMOS[n];
  const singular = n.split(' ').map((w, i) => (i === 0 && w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.replace(/(oes|aes)$/, 'ao').replace(/s$/, '') : w)).join(' ');
  return SINONIMOS[singular] ?? singular;
}

export const SECOES = ['Açougue e peixaria', 'Hortifrúti', 'Laticínios e ovos', 'Padaria', 'Mercearia', 'Temperos', 'Bebidas', 'Outros'];
const PALAVRAS: [string, string[]][] = [
  ['Mercearia', ['farinha', 'leite condensado', 'leite de coco', 'polvilho', 'amido', 'fuba', 'acucar', 'azeite', 'oleo', 'arroz', 'feijao', 'macarrao', 'espaguete', 'massa', 'lasanha', 'molho', 'extrato', 'chocolate', 'achocolatado', 'cacau', 'gelatina', 'fermento', 'maionese', 'mostarda', 'ketchup', 'shoyu', 'molho de soja', 'vinagre', 'caldo', 'lentilha', 'grao de bico', 'tapioca', 'goma', 'aveia', 'coco ralado', 'mel', 'azeitona', 'milho em conserva', 'ervilha em conserva', 'palmito', 'tomate pelado', 'passata']],
  ['Açougue e peixaria', ['carne', 'frango', 'peito', 'coxa', 'sobrecoxa', 'picanha', 'alcatra', 'patinho', 'acem', 'costela', 'linguica', 'bacon', 'calabresa', 'paio', 'charque', 'carne seca', 'lombo', 'pernil', 'file', 'peixe', 'bacalhau', 'camarao', 'salmao', 'tilapia', 'presunto', 'pancetta', 'guanciale', 'moida', 'porco', 'cordeiro', 'atum']],
  ['Laticínios e ovos', ['leite', 'queijo', 'manteiga', 'creme de leite', 'requeijao', 'iogurte', 'ovos', 'ovo', 'nata', 'parmesao', 'mussarela', 'muçarela', 'ricota', 'cream cheese']],
  ['Padaria', ['pao', 'baguete', 'torrada']],
  ['Temperos', ['sal', 'pimenta do reino', 'oregano', 'cominho', 'paprica', 'louro', 'curry', 'acafrao', 'canela', 'noz moscada', 'cravo', 'colorau', 'garam masala', 'gengibre em po']],
  ['Bebidas', ['vinho', 'cerveja', 'cachaca', 'refrigerante', 'suco']],
  ['Hortifrúti', ['tomate', 'cebola', 'alho', 'pimentao', 'limao', 'batata', 'cenoura', 'coentro', 'salsa', 'cebolinha', 'cheiro verde', 'alface', 'banana', 'mandioca', 'aipim', 'abobora', 'abobrinha', 'berinjela', 'couve', 'repolho', 'brocolis', 'espinafre', 'manjericao', 'hortela', 'maracuja', 'laranja', 'maca', 'abacate', 'pimenta', 'gengibre', 'milho verde', 'quiabo', 'chuchu', 'pepino', 'cogumelo', 'shimeji', 'vagem', 'ervilha fresca', 'morango', 'mamao', 'manga', 'ervas']]
];

export function secaoDe(nome: string, custom: Record<string, string> = {}) {
  const k = chaveIngrediente(nome);
  if (custom[k]) return custom[k];
  const n = ' ' + normalizar(nome) + ' ';
  for (const [sec, pals] of PALAVRAS) {
    for (const p of pals) if (n.includes(' ' + p + ' ') || n.includes(' ' + p + 's ')) return sec;
  }
  return 'Mercearia';
}

interface Acum { nome: string; dim: string; unidade: Unidade; total: number | null; receitas: Set<string>; aGosto: boolean }

/** Junta ingredientes de várias receitas escalonadas numa lista única. */
export function consolidar(entradas: { receita: string; ingredientes: Ingrediente[] }[], custom: Record<string, string> = {}): ItemLista[] {
  const mapa = new Map<string, Acum>();
  for (const e of entradas) {
    for (const i of e.ingredientes) {
      if (i.revisar) continue;
      const k = chaveIngrediente(i.nome);
      const aGosto = i.qtd == null || i.unidade === 'agosto' || i.unidade === 'pitada';
      const dim = aGosto ? 'livre' : dimensao(i.unidade);
      const uKey = dim === 'conta' ? i.unidade : dim;
      let chave = `${k}|${uKey}`;
      if (aGosto) {
        // se o mesmo ingrediente já tem quantidade, não repete como "a gosto"
        const existente = [...mapa.entries()].find(([kk]) => kk.startsWith(k + '|'));
        chave = existente ? existente[0] : `${k}|livre`;
      }
      let a = mapa.get(chave);
      if (!a) {
        a = { nome: i.nome, dim, unidade: dim === 'massa' ? 'g' : dim === 'volume' ? 'ml' : i.unidade, total: aGosto ? null : 0, receitas: new Set(), aGosto };
        mapa.set(chave, a);
      }
      a.receitas.add(e.receita);
      if (!aGosto && i.qtd != null) {
        const base = dim === 'massa' ? i.qtd * (G[i.unidade] ?? 1) : dim === 'volume' ? i.qtd * (ML[i.unidade] ?? 1) : i.qtd;
        a.total = (a.total ?? 0) + base;
        a.aGosto = false;
      }
    }
  }
  const itens: ItemLista[] = [];
  for (const a of mapa.values()) {
    let qtd = a.total; let unidade = a.unidade;
    if (qtd != null && !a.aGosto) {
      if (a.dim === 'massa') { if (qtd >= 1000) { qtd = Math.round(qtd / 10) / 100; unidade = 'kg'; } else qtd = arredondar(qtd, 'g'); }
      else if (a.dim === 'volume') { if (qtd >= 1000) { qtd = Math.round(qtd / 10) / 100; unidade = 'l'; } else qtd = arredondar(qtd, 'ml'); }
      else if (a.dim === 'conta') qtd = arredondar(qtd, unidade);
    }
    itens.push({ id: uid(8), nome: capitalizar(nomeDeCompra(a.nome)), qtd: a.aGosto ? null : qtd, unidade: a.aGosto ? 'agosto' : unidade, secao: secaoDe(a.nome, custom), receitas: [...a.receitas], comprado: false, jaTenho: false });
  }
  const ordem = (s: string) => { const i = SECOES.indexOf(s); return i < 0 ? 99 : i; };
  return itens.sort((x, y) => ordem(x.secao) - ordem(y.secao) || x.nome.localeCompare(y.nome, 'pt-BR'));
}

export function capitalizar(s: string) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

/** Nome para a lista de compras: sem o modo de preparo. */
export function nomeDeCompra(nome: string) {
  return nome.replace(/\s+(em (cubos|rodelas|tiras|postas|pedaços|gomos|floretes|pétalas|fatias)|sem sementes|bem fin[oa]|fatiad[oa]s?( fin[oa])?|picad[oa]s?|ralad[oa]s?|dessalgad[oa]s?|derretid[oa]|cozid[oa]s?|hidratad[oa]|maduros?|médi[oa]s?|grandes?|pequen[oa]s?|quente|para fritar|peneirad[oa])\b/gi, '').replace(/\s+e\s*$/, '').replace(/\s{2,}/g, ' ').trim();
}

export function fmtItemLista(i: { qtd: number | null; unidade: Unidade }) {
  if (i.qtd == null || i.unidade === 'agosto') return 'a gosto';
  if (i.unidade === 'un') return `${fmtNum(i.qtd)} un.`;
  const u = nomeUnidade(i.unidade, i.qtd);
  return `${fmtQtd(i.qtd, i.unidade)} ${u}`.trim();
}

export function escalarReceita(r: ReceitaBase, fator: number) { return escalar(r.ingredientes, fator); }
