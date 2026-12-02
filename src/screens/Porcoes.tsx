import { useState } from 'preact/hooks';
import { Topo, Stepper, FotoReceita, Folha } from '../components/ui';
import { Icone } from '../components/Icone';
import { Ingredientes } from '../components/VisaoReceita';
import { useLive, useAjustes, ir, avisar } from '../lib/hooks';
import { db, salvar } from '../lib/db';
import { calcularFator, escalar, PAPEIS, fatorContexto } from '../lib/porcoes';
import { listaDaReceita } from '../lib/acoes';
import { fmtNum, uid } from '../lib/util';
import { agendarSync } from '../lib/sync';
import type { Papel, Contexto, Evento } from '../lib/types';

function papelPadrao(tipo: string): Papel {
  if (tipo === 'Acompanhamento') return 'acompanhamento';
  if (tipo === 'Entrada') return 'entrada';
  if (tipo === 'Sobremesa') return 'sobremesa';
  if (tipo === 'Petisco') return 'petisco';
  return 'principal';
}

export function Porcoes({ id }: { id: string }) {
  const r = useLive(() => db.receitas.get(id), [id]);
  const aj = useAjustes();
  const eventos = useLive(() => db.eventos.orderBy('data').reverse().toArray(), []);
  const [adultos, setAdultos] = useState(4);
  const [criancas, setCriancas] = useState(0);
  const [ctx, setCtx] = useState<Contexto>('so');
  const [outras, setOutras] = useState(2);
  const [papel, setPapel] = useState<Papel | null>(null);
  const [manual, setManual] = useState<number | null>(null);
  const [folha, setFolha] = useState<'' | 'manual' | 'evento'>('');
  const [txtManual, setTxtManual] = useState('');
  if (!r || !aj) return <main class="tela sem-nav"><Topo titulo="Porções" /></main>;
  const p = papel ?? papelPadrao(r.tipo);
  const fc = fatorContexto({ adultos, criancas, rendimento: r.rendimento, papel: p, contexto: ctx, outras, fatores: aj.fatores });
  const auto = calcularFator({ adultos, criancas, rendimento: r.rendimento, papel: p, contexto: ctx, outras, fatores: aj.fatores, pesoCrianca: aj.pesoCrianca });
  const fator = manual ?? auto;
  const ings = escalar(r.ingredientes, fator);
  const rot = `${adultos} adulto${adultos === 1 ? '' : 's'}${criancas ? ` e ${criancas} criança${criancas === 1 ? '' : 's'}` : ''}`;
  const radio = (v: Contexto, t: string, d: string) => <label class={'radio' + (ctx === v ? ' on' : '')}><input type="radio" name="ctx" checked={ctx === v} onChange={() => setCtx(v)} /><span><span style={{ display: 'block', fontWeight: 600 }}>{t}</span><span class="peq mudo">{d}</span></span></label>;
  async function addEvento(ev?: Evento) {
    const e: Evento = ev ?? { id: uid(), nome: 'Novo evento', adultos, criancas, tipo: ctx === 'festa' ? 'festa' : 'refeicao', itens: [], alteradoEm: Date.now() };
    if (!e.itens.some((i) => i.receitaId === r!.id)) e.itens = [...e.itens, { receitaId: r!.id, papel: p, fatorManual: manual }];
    await salvar('eventos', e); agendarSync(); ir(`/banquete/${e.id}`);
  }
  return <main class="tela sem-nav">
    <Topo titulo="Porções" padrao={`/receita/${id}`} />
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><FotoReceita r={r} h={56} w={56} raio={12} /><div><div style={{ fontWeight: 600, fontSize: 16 }}>{r.titulo}</div><div class="peq mudo">Receita base: {r.rendimento} porções</div></div></div>
    <section class="card" style={{ padding: '8px 14px' }}>
      <Stepper rotulo="Adultos" valor={adultos} onChange={(n) => { setAdultos(n); setManual(null); }} />
      <div style={{ height: 1, background: 'var(--linha)' }} />
      <Stepper rotulo="Crianças" valor={criancas} onChange={(n) => { setCriancas(n); setManual(null); }} sub={`contam como ${fmtNum(aj.pesoCrianca)} porção`} />
    </section>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><h2>Contexto</h2>
      {radio('so', 'Refeição só com este prato', 'Porção cheia')}
      {radio('acomp', 'Refeição com acompanhamentos', 'Arroz, salada, guarnições')}
      {radio('festa', 'Festa com outras comidas', 'A porção de cada prato diminui')}
      {ctx === 'festa' && <div class="card" style={{ padding: '4px 14px' }}><Stepper rotulo="Outras comidas" valor={outras} onChange={(n) => { setOutras(n); setManual(null); }} min={1} sub="além desta receita" /></div>}
    </section>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><h2>Papel no cardápio</h2>
      <div class="chips">{PAPEIS.map((x) => <button class="chip" aria-pressed={p === x.v} onClick={() => { setPapel(x.v); setManual(null); }}>{x.nome}</button>)}</div></section>
    <section style={{ background: 'var(--pri)', color: '#fff', borderRadius: 18, padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      <div><div class="sobre" style={{ color: '#fff', opacity: .9 }}>Multiplicar a receita por</div>
        <div style={{ fontFamily: 'var(--disp)', fontWeight: 800, fontSize: 40, lineHeight: 1.1 }} aria-live="polite">{fmtNum(fator)}</div>
        <div class="peq" style={{ opacity: .9 }}>{manual != null ? 'ajustado à mão' : `(${adultos} + ${fmtNum(aj.pesoCrianca)} × ${criancas}) × ${fmtNum(fc)} ÷ ${r.rendimento}`}</div></div>
      <button class="btn pequeno" style={{ background: 'transparent', borderColor: '#fff' }} onClick={() => { setTxtManual(fmtNum(fator)); setFolha('manual'); }}>Ajustar</button>
    </section>
    <Ingredientes ings={ings} titulo="Receita ajustada" direita={rot} />
    {r.ingredientes.some((i) => i.revisar) && <p class="aviso" style={{ margin: 0 }}>Há ingredientes marcados para revisar; eles ficam fora da lista de compras até você ajustar a receita.</p>}
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <button class="btn" onClick={async () => { const l = await listaDaReceita(r, fator, rot); avisar('Lista de compras criada'); ir(`/feira/${l.id}`); }}><Icone n="cart" s={20} />Gerar lista de compras</button>
      <button class="btn ghost" onClick={() => setFolha('evento')}><Icone n="cal" s={20} />Adicionar a um evento</button>
    </div>
    <Folha aberta={folha === 'manual'} fechar={() => setFolha('')} titulo="Ajustar fator">
      <label class="campo"><span>Multiplicar por</span><input inputMode="decimal" value={txtManual} onInput={(e) => setTxtManual((e.target as HTMLInputElement).value)} /></label>
      <button class="btn" onClick={() => { const n = Number(txtManual.replace(',', '.')); if (n > 0) setManual(n); setFolha(''); }}>Aplicar</button>
      {manual != null && <button class="btn txt" onClick={() => { setManual(null); setFolha(''); }}>Voltar ao cálculo automático</button>}
    </Folha>
    <Folha aberta={folha === 'evento'} fechar={() => setFolha('')} titulo="Adicionar a um evento">
      <button class="btn" onClick={() => addEvento()}><Icone n="plus" s={18} />Novo evento</button>
      {eventos?.map((e) => <button class="card item" style={{ cursor: 'pointer', textAlign: 'left' }} onClick={() => addEvento(e)}><div class="info"><span class="tit">{e.nome}</span><span class="peq mudo">{e.itens.length} receitas · {e.adultos} adultos</span></div><Icone n="chev" s={20} /></button>)}
    </Folha>
  </main>;
}
