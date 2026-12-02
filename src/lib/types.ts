export type Unidade = 'g' | 'kg' | 'ml' | 'l' | 'xic' | 'cs' | 'cc' | 'un' | 'dente' | 'lata' | 'pitada' | 'maco' | 'fatia' | 'agosto';
export const UNIDADES: { v: Unidade; nome: string }[] = [
  { v: 'g', nome: 'g' }, { v: 'kg', nome: 'kg' }, { v: 'ml', nome: 'ml' }, { v: 'l', nome: 'L' },
  { v: 'xic', nome: 'xícara' }, { v: 'cs', nome: 'colher (sopa)' }, { v: 'cc', nome: 'colher (chá)' },
  { v: 'un', nome: 'unidade' }, { v: 'dente', nome: 'dente' }, { v: 'lata', nome: 'lata' },
  { v: 'maco', nome: 'maço' }, { v: 'fatia', nome: 'fatia' }, { v: 'pitada', nome: 'pitada' }, { v: 'agosto', nome: 'a gosto' }
];

export interface Ingrediente {
  nome: string;
  qtd: number | null;
  unidade: Unidade;
  grupo?: string;
  original?: string;
  revisar?: boolean;
}

export type Origem = 'base' | 'themealdb' | 'propria';

export interface FotoExemplo { url: string; credito?: string; link?: string }

export interface ReceitaBase {
  id: string;
  origem: Origem;
  idOrigem?: string;
  linkFonte?: string;
  titulo: string;
  tipo: string;
  pais: string;
  tags?: string[];
  rendimento: number;
  tempoMin?: number;
  ingredientes: Ingrediente[];
  passos: string[];
  busca?: string;
  fotoExemplo?: FotoExemplo;
  catalogoId?: string;
}

export interface Receita extends ReceitaBase {
  fotoCapaId?: string;
  jaFiz: boolean;
  vezes: number;
  ultimaVez?: number;
  nota?: number;
  obs?: string;
  favorita: boolean;
  criadaEm: number;
  alteradoEm: number;
}

export interface Foto {
  id: string;
  receitaId: string;
  blob?: Blob;
  w: number;
  h: number;
  capa: boolean;
  criadaEm: number;
  alteradoEm: number;
  remoto?: string;
}

export interface Colecao { id: string; nome: string; cor: string; ordem: number; receitas: string[]; alteradoEm: number }

export type Papel = 'principal' | 'acompanhamento' | 'entrada' | 'sobremesa' | 'petisco';
export type Contexto = 'so' | 'acomp' | 'festa';

export interface ItemEvento { receitaId: string; papel: Papel; fatorManual?: number | null }
export interface Evento {
  id: string; nome: string; data?: string; adultos: number; criancas: number;
  tipo: 'refeicao' | 'festa'; itens: ItemEvento[]; listaId?: string; alteradoEm: number;
}

export interface ItemLista {
  id: string; nome: string; qtd: number | null; unidade: Unidade; secao: string;
  receitas: string[]; comprado: boolean; jaTenho: boolean; manual?: boolean;
}
export interface Lista {
  id: string; nome: string; origem: { tipo: 'receita' | 'evento' | 'avulsa'; id?: string };
  itens: ItemLista[]; criadaEm: number; alteradoEm: number;
}

export interface Ajustes {
  id: 'ajustes';
  fatores: Record<string, Record<Papel, number>>;
  pesoCrianca: number;
  secoes: Record<string, string>;
  ultimoBackup?: number;
  alteradoEm: number;
}

export interface Perfil { id: 'perfil'; nome: string; email?: string; fotoId?: string; alteradoEm: number }

export interface Compartilhado { code: string; tipo: 'receita' | 'lista'; titulo: string; itemId: string; ativo: boolean; criadoEm: number; alteradoEm: number }
