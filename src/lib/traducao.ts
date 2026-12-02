import { db } from './db';
import { normalizar } from './util';

const ING: Record<string, string> = {
  chicken: 'frango', 'chicken breast': 'peito de frango', 'chicken breasts': 'peito de frango', 'chicken thighs': 'sobrecoxa de frango', beef: 'carne bovina', 'minced beef': 'carne moída', 'ground beef': 'carne moída', pork: 'carne de porco', lamb: 'cordeiro', bacon: 'bacon', sausage: 'linguiça', sausages: 'linguiças', ham: 'presunto', salmon: 'salmão', prawns: 'camarão', shrimp: 'camarão', tuna: 'atum', cod: 'bacalhau', 'white fish': 'peixe branco', egg: 'ovo', eggs: 'ovos', 'egg yolks': 'gemas', 'egg white': 'clara de ovo',
  onion: 'cebola', onions: 'cebolas', 'red onion': 'cebola roxa', 'red onions': 'cebolas roxas', 'spring onions': 'cebolinha', shallots: 'echalotas', garlic: 'alho', 'garlic clove': 'alho', 'garlic cloves': 'alho', tomato: 'tomate', tomatoes: 'tomates', 'chopped tomatoes': 'tomate pelado picado', 'tomato puree': 'extrato de tomate', 'tomato paste': 'extrato de tomate', potato: 'batata', potatoes: 'batatas', carrot: 'cenoura', carrots: 'cenouras', celery: 'salsão', 'red pepper': 'pimentão vermelho', 'green pepper': 'pimentão verde', 'yellow pepper': 'pimentão amarelo', 'bell pepper': 'pimentão', mushrooms: 'cogumelos', spinach: 'espinafre', cabbage: 'repolho', broccoli: 'brócolis', zucchini: 'abobrinha', courgettes: 'abobrinhas', aubergine: 'berinjela', eggplant: 'berinjela', peas: 'ervilhas', lettuce: 'alface', cucumber: 'pepino', avocado: 'abacate', lemon: 'limão-siciliano', lime: 'limão', 'lemon juice': 'suco de limão', 'lime juice': 'suco de limão', ginger: 'gengibre', chilli: 'pimenta', 'red chilli': 'pimenta vermelha', 'green chilli': 'pimenta verde', coriander: 'coentro', cilantro: 'coentro', parsley: 'salsa', basil: 'manjericão', thyme: 'tomilho', rosemary: 'alecrim', oregano: 'orégano', 'bay leaf': 'louro', 'bay leaves': 'folhas de louro', mint: 'hortelã', dill: 'endro',
  salt: 'sal', pepper: 'pimenta-do-reino', 'black pepper': 'pimenta-do-reino', cumin: 'cominho', paprika: 'páprica', turmeric: 'açafrão-da-terra', cinnamon: 'canela', nutmeg: 'noz-moscada', 'curry powder': 'curry em pó', 'garam masala': 'garam masala', 'chilli powder': 'pimenta em pó', 'cayenne pepper': 'pimenta-caiena',
  'olive oil': 'azeite', oil: 'óleo', 'vegetable oil': 'óleo vegetal', 'sunflower oil': 'óleo de girassol', butter: 'manteiga', milk: 'leite', 'double cream': 'creme de leite fresco', 'heavy cream': 'creme de leite fresco', cream: 'creme de leite', 'sour cream': 'creme azedo', yogurt: 'iogurte', 'greek yogurt': 'iogurte grego', cheese: 'queijo', parmesan: 'queijo parmesão', 'parmesan cheese': 'queijo parmesão', mozzarella: 'mussarela', cheddar: 'queijo cheddar', 'cheddar cheese': 'queijo cheddar', 'feta': 'queijo feta',
  flour: 'farinha de trigo', 'plain flour': 'farinha de trigo', 'self-raising flour': 'farinha com fermento', sugar: 'açúcar', 'caster sugar': 'açúcar refinado', 'brown sugar': 'açúcar mascavo', 'icing sugar': 'açúcar de confeiteiro', honey: 'mel', 'baking powder': 'fermento em pó', 'bicarbonate of soda': 'bicarbonato de sódio', yeast: 'fermento biológico', 'dark chocolate': 'chocolate meio amargo', 'cocoa': 'cacau em pó', vanilla: 'baunilha', 'vanilla extract': 'essência de baunilha',
  rice: 'arroz', 'basmati rice': 'arroz basmati', 'jasmine rice': 'arroz jasmim', pasta: 'massa', spaghetti: 'espaguete', penne: 'penne', noodles: 'macarrão oriental', 'egg noodles': 'macarrão de ovos', bread: 'pão', breadcrumbs: 'farinha de rosca', 'soy sauce': 'shoyu', 'fish sauce': 'molho de peixe', 'oyster sauce': 'molho de ostra', vinegar: 'vinagre', 'white wine vinegar': 'vinagre de vinho branco', 'red wine': 'vinho tinto', 'white wine': 'vinho branco', 'chicken stock': 'caldo de frango', 'beef stock': 'caldo de carne', 'vegetable stock': 'caldo de legumes', water: 'água', 'coconut milk': 'leite de coco', 'chickpeas': 'grão-de-bico', lentils: 'lentilhas', 'kidney beans': 'feijão-vermelho', 'black beans': 'feijão-preto', 'tomato sauce': 'molho de tomate', mustard: 'mostarda', 'dijon mustard': 'mostarda dijon', mayonnaise: 'maionese', ketchup: 'ketchup', 'sesame oil': 'óleo de gergelim', 'sesame seeds': 'gergelim', peanuts: 'amendoim', almonds: 'amêndoas', walnuts: 'nozes', raisins: 'uvas-passas', apple: 'maçã', apples: 'maçãs', banana: 'banana', bananas: 'bananas', orange: 'laranja', strawberries: 'morangos', 'corn': 'milho', sweetcorn: 'milho verde'
};

export function ingredientePt(en: string) {
  const k = en.trim().toLowerCase();
  return ING[k] ?? ING[k.replace(/s$/, '')] ?? null;
}

const AREAS: Record<string, string> = {
  American: 'Estados Unidos', British: 'Reino Unido', Canadian: 'Canadá', Chinese: 'China', Croatian: 'Croácia', Dutch: 'Holanda', Egyptian: 'Egito', Filipino: 'Filipinas', French: 'França', Greek: 'Grécia', Indian: 'Índia', Irish: 'Irlanda', Italian: 'Itália', Jamaican: 'Jamaica', Japanese: 'Japão', Kenyan: 'Quênia', Malaysian: 'Malásia', Mexican: 'México', Moroccan: 'Marrocos', Polish: 'Polônia', Portuguese: 'Portugal', Russian: 'Rússia', Spanish: 'Espanha', Thai: 'Tailândia', Tunisian: 'Tunísia', Turkish: 'Turquia', Ukrainian: 'Ucrânia', Vietnamese: 'Vietnã', Argentinian: 'Argentina', Australian: 'Austrália', Norwegian: 'Noruega', Saudi: 'Arábia Saudita', Slovakian: 'Eslováquia', Syrian: 'Síria', Venezulan: 'Venezuela', Uruguayan: 'Uruguai', Algerian: 'Argélia'
};
export function areaPt(a: string) { return AREAS[a] ?? a; }
export function areaEn(pt: string) { return Object.entries(AREAS).find(([, v]) => normalizar(v) === normalizar(pt))?.[0]; }

export const CATEGORIAS: Record<string, { tipo: string; tag?: string }> = {
  Beef: { tipo: 'Principal', tag: 'carne' }, Chicken: { tipo: 'Principal', tag: 'ave' }, Dessert: { tipo: 'Sobremesa' }, Lamb: { tipo: 'Principal', tag: 'carne' },
  Miscellaneous: { tipo: 'Principal' }, Pasta: { tipo: 'Massa' }, Pork: { tipo: 'Principal', tag: 'carne' }, Seafood: { tipo: 'Principal', tag: 'peixe' },
  Side: { tipo: 'Acompanhamento' }, Starter: { tipo: 'Entrada' }, Vegan: { tipo: 'Principal', tag: 'vegetariano' }, Vegetarian: { tipo: 'Principal', tag: 'vegetariano' },
  Breakfast: { tipo: 'Café da manhã' }, Goat: { tipo: 'Principal', tag: 'carne' }
};

/** Tradução automática (MyMemory), com cache local. */
export async function traduzir(texto: string, de = 'en', para = 'pt-BR'): Promise<string> {
  const t = texto.trim();
  if (!t) return t;
  const ck = `tr:${de}:${para}:${t.slice(0, 200)}:${t.length}`;
  const c = await db.meta.get(ck);
  if (c) return c.v;
  const partes: string[] = [];
  let atual = '';
  for (const frase of t.split(/(?<=[.!?])\s+/)) {
    if ((atual + ' ' + frase).length > 450) { if (atual) partes.push(atual); atual = frase; } else atual = atual ? atual + ' ' + frase : frase;
  }
  if (atual) partes.push(atual);
  const out: string[] = [];
  for (const p of partes) {
    try {
      const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(p)}&langpair=${de}|${para}`);
      const j = await r.json();
      const tr = j?.responseData?.translatedText;
      if (!tr || j.responseStatus !== 200 || /MYMEMORY WARNING|QUOTA/i.test(tr)) throw new Error('quota');
      out.push(tr);
    } catch { out.push(p); }
  }
  const res = out.join(' ');
  if (res !== t) await db.meta.put({ k: ck, v: res });
  return res;
}
