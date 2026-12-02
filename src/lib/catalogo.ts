import type { ReceitaBase, FotoExemplo, Ingrediente } from './types';
import { db } from './db';
import { sb } from './supabase';
import { normalizar, semAcento } from './util';
import { ingredienteDeMealDB } from './medidas';
import { traduzir, ingredientePt, areaPt, areaEn, CATEGORIAS } from './traducao';

export const TIPOS = ['Entradas', 'Principais', 'Massas', 'Carnes', 'Aves', 'Peixes', 'Vegetariano', 'Acompanhamentos', 'Sobremesas', 'Petiscos', 'Café da manhã'];
export const PAISES = ['Brasil', 'Itália', 'México', 'Japão', 'França', 'Índia', 'Portugal', 'Estados Unidos', 'Tailândia', 'China', 'Espanha', 'Grécia'];

const CHIP_TIPO: Record<string, (r: ReceitaBase) => boolean> = {
  Entradas: (r) => r.tipo === 'Entrada', Principais: (r) => r.tipo === 'Principal', Massas: (r) => r.tipo === 'Massa',
  Carnes: (r) => !!r.tags?.includes('carne'), Aves: (r) => !!r.tags?.includes('ave'), Peixes: (r) => !!r.tags?.includes('peixe'),
  Vegetariano: (r) => !!r.tags?.includes('vegetariano'), Acompanhamentos: (r) => r.tipo === 'Acompanhamento',
  Sobremesas: (r) => r.tipo === 'Sobremesa', Petiscos: (r) => r.tipo === 'Petisco', 'Café da manhã': (r) => r.tipo === 'Café da manhã'
};
const CHIP_MEALDB_CAT: Record<string, string> = { Entradas: 'Starter', Massas: 'Pasta', Carnes: 'Beef', Aves: 'Chicken', Peixes: 'Seafood', Vegetariano: 'Vegetarian', Acompanhamentos: 'Side', Sobremesas: 'Dessert', 'Café da manhã': 'Breakfast' };

let base: ReceitaBase[] | null = null;
export async function receitasBase(): Promise<ReceitaBase[]> {
  if (base) return base;
  const r = await fetch('./data/receitas.json');
  base = await r.json();
  return base!;
}

export async function obterDoCatalogo(id: string): Promise<ReceitaBase | undefined> {
  if (id.startsWith('base-')) return (await receitasBase()).find((r) => r.id === id);
  const local = await db.repo.get(id);
  if (local) return local;
  if (sb) {
    const { data } = await sb.from('repo_recipes').select('data').eq('id', id).maybeSingle();
    if (data?.data) { await db.repo.put(data.data); return data.data; }
  }
  if (id.startsWith('mealdb-')) {
    const r = await importarMealDB(id.slice(7));
    return r ?? undefined;
  }
}

function casa(r: ReceitaBase, q: string) {
  if (!q) return true;
  const alvo = normalizar([r.titulo, r.pais, r.tipo, ...(r.tags ?? []), ...r.ingredientes.map((i) => i.nome)].join(' '));
  return normalizar(q).split(' ').every((w) => alvo.includes(w));
}

/** Camadas 1 e 2: base do projeto + repositório (local e nuvem). */
export async function buscarRepositorio(q: string, tipo?: string, pais?: string): Promise<ReceitaBase[]> {
  const todos = new Map<string, ReceitaBase>();
  for (const r of await receitasBase()) todos.set(r.id, r);
  for (const r of await db.repo.toArray()) todos.set(r.id, r);
  if (sb) {
    try {
      let qq = sb.from('repo_recipes').select('data').limit(200);
      if (q) qq = qq.ilike('titulo', `%${q}%`);
      if (pais) qq = qq.eq('pais', pais);
      const { data } = await qq;
      for (const d of data ?? []) if (d.data) { todos.set(d.data.id, d.data); db.repo.put(d.data); }
    } catch { /* offline */ }
  }
  return [...todos.values()].filter((r) => casa(r, q) && (!tipo || CHIP_TIPO[tipo]?.(r)) && (!pais || normalizar(r.pais) === normalizar(pais)))
    .sort((a, b) => (a.origem === 'base' ? 0 : 1) - (b.origem === 'base' ? 0 : 1) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}

export interface ResumoExterno { id: string; titulo: string; foto?: string; pais?: string }

/** Camada 3: TheMealDB ao vivo. */
export async function buscarMealDB(q: string, tipo?: string, pais?: string): Promise<ResumoExterno[]> {
  const API = 'https://www.themealdb.com/api/json/v1/1';
  let url = '';
  if (q) {
    const en = await traduzir(q, 'pt-BR', 'en');
    url = `${API}/search.php?s=${encodeURIComponent(semAcento(en))}`;
  } else if (pais && areaEn(pais)) url = `${API}/filter.php?a=${areaEn(pais)}`;
  else if (tipo && CHIP_MEALDB_CAT[tipo]) url = `${API}/filter.php?c=${CHIP_MEALDB_CAT[tipo]}`;
  else return [];
  const buscar = async (u: string) => ((await (await fetch(u)).json())?.meals ?? []) as any[];
  let meals = await buscar(url);
  if (!meals.length && q) {
    // TheMealDB procura a frase inteira no nome; sem resultado, tenta cada palavra (as mais longas primeiro)
    const en = semAcento(await traduzir(q, 'pt-BR', 'en')).toLowerCase();
    const palavras = [...new Set(en.split(/[^a-z]+/).filter((w) => w.length > 3))].sort((a, b) => b.length - a.length);
    const vistos = new Set<string>();
    for (const w of palavras) {
      for (const m of await buscar(`${API}/search.php?s=${encodeURIComponent(w)}`)) if (!vistos.has(m.idMeal)) { vistos.add(m.idMeal); meals.push(m); }
      if (meals.length >= 12) break;
    }
  }
  const jaTem = new Set((await db.repo.toArray()).map((x) => x.idOrigem));
  return meals.filter((m) => !jaTem.has(m.idMeal)).slice(0, 24).map((m) => ({ id: 'mealdb-' + m.idMeal, titulo: m.strMeal, foto: m.strMealThumb ? m.strMealThumb + '/medium' : undefined, pais: m.strArea ? areaPt(m.strArea) : pais }));
}

/** Importa do TheMealDB: traduz, converte medidas e grava no repositório. */
export async function importarMealDB(idMeal: string): Promise<ReceitaBase | null> {
  const r = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${idMeal}`);
  const m = (await r.json())?.meals?.[0];
  if (!m) return null;
  const cat = CATEGORIAS[m.strCategory] ?? { tipo: 'Principal' };
  const ings: Ingrediente[] = [];
  for (let i = 1; i <= 20; i++) {
    const nome = (m['strIngredient' + i] || '').trim();
    if (!nome) continue;
    const pt = ingredientePt(nome) ?? (await traduzir(nome)).toLowerCase();
    ings.push(ingredienteDeMealDB(pt, (m['strMeasure' + i] || '').trim()));
  }
  const instr = String(m.strInstructions || '').replace(/\r/g, '').split(/\n+/).map((s) => s.replace(/^(step\s*\d+[:.)]?|\d+[.)])\s*/i, '').trim()).filter((s) => s.length > 3);
  const passos: string[] = [];
  for (const p of instr) passos.push(await traduzir(p));
  const titulo = await traduzir(m.strMeal);
  const rec: ReceitaBase = {
    id: 'mealdb-' + idMeal, origem: 'themealdb', idOrigem: idMeal, linkFonte: m.strSource || `https://www.themealdb.com/meal/${idMeal}`,
    titulo, tipo: cat.tipo, pais: areaPt(m.strArea || ''), tags: cat.tag ? [cat.tag] : [], rendimento: 4, ingredientes: ings, passos, busca: m.strMeal,
    fotoExemplo: m.strMealThumb ? { url: m.strMealThumb, credito: 'TheMealDB', link: `https://www.themealdb.com/meal/${idMeal}` } : undefined
  };
  await db.repo.put(rec);
  if (sb) { try { await sb.from('repo_recipes').upsert({ id: rec.id, origem: rec.origem, id_origem: idMeal, titulo: rec.titulo, tipo: rec.tipo, pais: rec.pais, data: rec }); } catch { /* sem conexão */ } }
  return rec;
}

/** Foto de exemplo pelo Wikimedia Commons, com crédito. */
export async function fotoExemplo(termo: string): Promise<FotoExemplo | null> {
  const k = normalizar(termo);
  const c = await db.cacheImg.get(k);
  if (c && (c.foto || Date.now() - c.at < 7 * 864e5)) return c.foto;
  try {
    const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(termo + ' food')}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json&origin=*`;
    const j = await (await fetch(u)).json();
    const pages = Object.values(j?.query?.pages ?? {}) as any[];
    pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    const p = pages.find((x) => /\.(jpe?g|png|webp)$/i.test(x.title) && x.imageinfo?.[0]?.thumburl);
    let foto: FotoExemplo | null = null;
    if (p) {
      const ii = p.imageinfo[0];
      const autor = String(ii.extmetadata?.Artist?.value ?? '').replace(/<[^>]+>/g, '').trim();
      const lic = String(ii.extmetadata?.LicenseShortName?.value ?? '').trim();
      foto = { url: ii.thumburl, credito: [autor, lic].filter(Boolean).join(' · ') || 'Wikimedia Commons', link: ii.descriptionurl };
    }
    await db.cacheImg.put({ termo: k, foto, at: Date.now() });
    return foto;
  } catch { return null; }
}
