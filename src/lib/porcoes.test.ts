import { describe, it, expect } from 'vitest';
import { calcularFator, escalar, consolidar, arredondar, secaoDe, chaveIngrediente, fmtIngrediente } from './porcoes';
import { parseMedida } from './medidas';

describe('fator (RN-01, RN-02)', () => {
  it('exemplo do documento: 12 adultos, 4 crianças, festa com 3 outras, principal, rende 4 → 2,1', () => {
    const f = calcularFator({ adultos: 12, criancas: 4, rendimento: 4, papel: 'principal', contexto: 'festa', outras: 3 });
    expect(f).toBeCloseTo(2.1, 5);
  });
  it('refeição só com o prato mantém porção cheia', () => {
    expect(calcularFator({ adultos: 4, criancas: 0, rendimento: 4, papel: 'principal', contexto: 'so', outras: 0 })).toBe(1);
  });
  it('festa com 4 ou mais outras usa a faixa menor', () => {
    expect(calcularFator({ adultos: 10, criancas: 0, rendimento: 10, papel: 'principal', contexto: 'festa', outras: 5 })).toBeCloseTo(0.4);
  });
  it('banquete do protótipo: 20 adultos + 5 crianças = 22,5; principal festa 0,6 → 13,5 porções', () => {
    expect(calcularFator({ adultos: 20, criancas: 5, rendimento: 1, papel: 'principal', contexto: 'festa', outras: 3 })).toBeCloseTo(13.5);
  });
});

describe('arredondamento (RN-04)', () => {
  it('contáveis sobem para o inteiro', () => { expect(arredondar(4.2, 'un')).toBe(5); expect(arredondar(2, 'un')).toBe(2); });
  it('g e ml em múltiplos de 10', () => { expect(arredondar(94.5, 'ml')).toBe(90); expect(arredondar(2105, 'g')).toBe(2110); });
  it('colheres em quartos', () => { expect(arredondar(6.3, 'cs')).toBe(6.25); });
});

describe('escalar', () => {
  it('moqueca × 2,1', () => {
    const r = escalar([
      { nome: 'peixe', qtd: 1, unidade: 'kg' },
      { nome: 'leite de coco', qtd: 400, unidade: 'ml' },
      { nome: 'tomates', qtd: 2, unidade: 'un' },
      { nome: 'coentro', qtd: null, unidade: 'agosto' }
    ], 2.1);
    expect(r[0].qtd).toBe(2.1); expect(r[1].qtd).toBe(840); expect(r[2].qtd).toBe(5); expect(r[3].qtd).toBeNull();
  });
});

describe('consolidação (RN-05 a RN-07)', () => {
  it('soma o mesmo ingrediente e converte para unidade de compra', () => {
    const l = consolidar([
      { receita: 'Vinagrete', ingredientes: [{ nome: 'cebola', qtd: 500, unidade: 'g' }, { nome: 'tomates', qtd: 3, unidade: 'un' }] },
      { receita: 'Farofa', ingredientes: [{ nome: 'cebola picada', qtd: 0.75, unidade: 'kg' }, { nome: 'sal', qtd: null, unidade: 'agosto' }] }
    ]);
    const ceb = l.find((i) => i.nome.toLowerCase().startsWith('cebola'))!;
    expect(ceb.qtd).toBe(1.25); expect(ceb.unidade).toBe('kg'); expect(ceb.receitas).toEqual(['Vinagrete', 'Farofa']);
    expect(l.find((i) => i.nome === 'Sal')!.unidade).toBe('agosto');
  });
  it('não converte volume em peso: linhas separadas', () => {
    const l = consolidar([{ receita: 'A', ingredientes: [{ nome: 'farinha de trigo', qtd: 2, unidade: 'xic' }, { nome: 'farinha de trigo', qtd: 100, unidade: 'g' }] }]);
    expect(l.length).toBe(2);
  });
  it('volume vira litros acima de 1000 ml', () => {
    const l = consolidar([{ receita: 'A', ingredientes: [{ nome: 'leite', qtd: 2, unidade: 'xic' }, { nome: 'leite', qtd: 2, unidade: 'l' }] }]);
    expect(l[0].qtd).toBe(2.48); expect(l[0].unidade).toBe('l');
  });
});

describe('seções do mercado (RN-08)', () => {
  it('classifica', () => {
    expect(secaoDe('Picanha')).toBe('Açougue e peixaria');
    expect(secaoDe('Leite condensado')).toBe('Mercearia');
    expect(secaoDe('Farinha de mandioca')).toBe('Mercearia');
    expect(secaoDe('Tomate')).toBe('Hortifrúti');
    expect(secaoDe('Queijo parmesão')).toBe('Laticínios e ovos');
    expect(secaoDe('Sal grosso')).toBe('Temperos');
  });
  it('normaliza plural e preparo', () => { expect(chaveIngrediente('Tomates maduros picados')).toBe('tomate'); });
});

describe('conversor de medidas (TheMealDB)', () => {
  it.each([
    ['1 cup', 1, 'xic'], ['2 tbs', 2, 'cs'], ['1/2 tsp', 0.5, 'cc'], ['400g', 400, 'g'], ['1 lb', 455, 'g'],
    ['3 cloves', 3, 'dente'], ['1 1/2 cups', 1.5, 'xic'], ['2', 2, 'un'], ['1 can', 1, 'lata'], ['500ml', 500, 'ml'], ['8 oz', 225, 'g']
  ])('%s', (m, q, u) => { const p = parseMedida(m as string); expect(p.qtd).toBeCloseTo(q as number); expect(p.unidade).toBe(u); });
  it('a gosto', () => { expect(parseMedida('to taste').unidade).toBe('agosto'); expect(parseMedida('').unidade).toBe('agosto'); });
  it('marca para revisar o que não entende', () => { expect(parseMedida('1 knob').revisar).toBe(true); });
});

describe('texto', () => {
  it('formata ingrediente', () => {
    expect(fmtIngrediente({ nome: 'azeite de dendê', qtd: 3, unidade: 'cs' })).toBe('3 colheres (sopa) de azeite de dendê');
    expect(fmtIngrediente({ nome: 'tomates', qtd: 2, unidade: 'un' })).toBe('2 tomates');
    expect(fmtIngrediente({ nome: 'limão', qtd: 3, unidade: 'un' })).toBe('3 limões');
    expect(fmtIngrediente({ nome: 'cenouras', qtd: 1, unidade: 'un' })).toBe('1 cenoura');
    expect(fmtIngrediente({ nome: 'pimentão vermelho em tiras', qtd: 3, unidade: 'un' })).toBe('3 pimentões vermelhos em tiras');
    expect(fmtIngrediente({ nome: 'cebola em rodelas', qtd: 3, unidade: 'un' })).toBe('3 cebolas em rodelas');
  });
});

import { nomeDeCompra } from './porcoes';
describe('nome de compra', () => {
  it.each([['bacon em cubos', 'bacon'], ['tomates picados', 'tomates'], ['cebola em rodelas', 'cebola'], ['couve fatiada bem fina', 'couve'], ['carne-seca dessalgada', 'carne-seca'], ['queijo coalho ralado', 'queijo coalho']])('%s', (a, b) => expect(nomeDeCompra(a)).toBe(b));
});

import { problemaSenha } from './senha';
describe('regra de senha', () => {
  it('exige 8+ com letras e números', () => {
    expect(problemaSenha('abc123')).not.toBeNull();
    expect(problemaSenha('abcdefgh')).not.toBeNull();
    expect(problemaSenha('12345678')).not.toBeNull();
    expect(problemaSenha('tempero2026')).toBeNull();
  });
});
