import type { Ingrediente, Unidade } from './types';

const UNI: [RegExp, Unidade, number][] = [
  [/^(cups?|c\.)$/i, 'xic', 1],
  [/^(tbsp?s?|tbls?|tablespoons?|tblsp|tbs\.?)$/i, 'cs', 1],
  [/^(tsp?s?|teaspoons?|tsp\.?)$/i, 'cc', 1],
  [/^(g|grams?|gr)$/i, 'g', 1],
  [/^(kg|kilos?|kilograms?)$/i, 'kg', 1],
  [/^(ml|millilitres?|milliliters?)$/i, 'ml', 1],
  [/^(cl)$/i, 'ml', 10],
  [/^(dl)$/i, 'ml', 100],
  [/^(l|litres?|liters?|ltr)$/i, 'l', 1],
  [/^(oz|ounces?)$/i, 'g', 28],
  [/^(fl\.? ?oz)$/i, 'ml', 30],
  [/^(lbs?|pounds?)$/i, 'g', 454],
  [/^(cloves?)$/i, 'dente', 1],
  [/^(cans?|tins?)$/i, 'lata', 1],
  [/^(slices?)$/i, 'fatia', 1],
  [/^(bunch(es)?)$/i, 'maco', 1],
  [/^(pinch(es)?|dash(es)?)$/i, 'pitada', 1]
];

const FRAC_UNI: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

function numero(tok: string): number | null {
  tok = tok.replace(',', '.');
  if (FRAC_UNI[tok] != null) return FRAC_UNI[tok];
  const m1 = tok.match(/^(\d+)([½¼¾⅓⅔⅛])$/);
  if (m1) return Number(m1[1]) + FRAC_UNI[m1[2]];
  const fr = tok.match(/^(\d+)\/(\d+)$/);
  if (fr) return Number(fr[1]) / Number(fr[2]);
  if (/^\d+(\.\d+)?$/.test(tok)) return Number(tok);
  return null;
}

/** Converte medida em texto livre (inglês, TheMealDB) para quantidade + unidade métrica. */
export function parseMedida(medida: string): { qtd: number | null; unidade: Unidade; revisar: boolean } {
  let s = (medida || '').trim().toLowerCase();
  if (!s || /to taste|as needed|as required|garnish|to serve|for frying|optional/.test(s)) return { qtd: null, unidade: 'agosto', revisar: false };
  s = s.replace(/(\d)([a-z½¼¾])/g, '$1 $2').replace(/([½¼¾⅓⅔⅛])([a-z])/g, '$1 $2').replace(/-/g, ' ');
  const toks = s.split(/\s+/);
  let qtd: number | null = null; let idx = 0;
  while (idx < toks.length) {
    const n = numero(toks[idx]);
    if (n == null) break;
    qtd = (qtd ?? 0) + n; idx++;
  }
  const resto = toks.slice(idx).filter((t) => !/^(large|medium|small|heaped|level|whole|of|fresh|finely|chopped|x)$/.test(t));
  const u = resto[0] ?? '';
  for (const [re, uni, mult] of UNI) {
    if (re.test(u)) {
      if (uni === 'pitada') return { qtd: 1, unidade: 'pitada', revisar: false };
      if (qtd == null) qtd = 1;
      let q = qtd * mult; let un = uni;
      if (un === 'g' && mult > 1) q = Math.round(q / 5) * 5;
      return { qtd: q, unidade: un, revisar: false };
    }
  }
  if (qtd != null && (u === '' || !/^[a-z]+$/.test(u) || resto.length <= 2)) return { qtd, unidade: 'un', revisar: u !== '' && !/^(pieces?|whole|large|medium|small)$/.test(u) };
  return { qtd, unidade: 'un', revisar: true };
}

export function ingredienteDeMealDB(nomePt: string, medida: string): Ingrediente {
  const p = parseMedida(medida);
  return { nome: nomePt, qtd: p.qtd, unidade: p.unidade, original: medida, revisar: p.revisar };
}
