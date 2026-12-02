import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../components/Icone';
import { Nav, Topo, Stepper, FotoReceita, Folha, Vazio } from '../components/ui';
import { useLive, useAjustes, ir, avisar } from '../lib/hooks';
import { db, salvar, apagar } from '../lib/db';
import { PAPEIS, calcularFator, pessoasEquivalentes } from '../lib/porcoes';
import { listaDoEvento } from '../lib/acoes';
import { fmtNum, uid, MESES, normalizar } from '../lib/util';
import { agendarSync } from '../lib/sync';
import type { Evento, Papel } from '../lib/types';

export function Banquetes() {
  const evs = useLive(() => db.eventos.toArray(), []);
  const hoje = new Date().toISOString().slice(0, 10);
  const ord = (evs ?? []).sort((a, b) => (a.data ?? '9') < (b.data ?? '9') ? -1 : 1);
  const futuros = ord.filter((e) => !e.data || e.data >= hoje); const passados = ord.filter((e) => e.data && e.data < hoje).reverse();
  async function novo() { const e: Evento = { id: uid(), nome: 'Novo evento', adultos: 10, criancas: 0, tipo: 'festa', itens: [], alteradoEm: Date.now() }; await salvar('eventos', e); agendarSync(); ir(`/banquete/${e.id}`); }
  const card = (e: Evento) => <a class="card item" href={`#/banquete/${e.id}`}>
    <div style={{ width: 52, height: 52, borderRadius: 12, background: 'var(--pri-suave)', color: 'var(--pri)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {e.data ? <><span style={{ fontSize: 10, fontWeight: 600 }}>{MESES[Number(e.data.slice(5, 7)) - 1]}</span><span style={{ fontFamily: 'var(--disp)', fontWeight: 800, fontSize: 20, lineHeight: 1 }}>{e.data.slice(8, 10)}</span></> : <Icone n="cal" />}</div>
    <div class="info"><span class="tit">{e.nome}</span><span class="peq mudo">{e.adultos} adultos · {e.criancas} crianças · {e.itens.length} receitas</span></div><Icone n="chev" s={20} cor="var(--mudo)" /></a>;
  return <>
    <main class="tela">
      <header class="topo"><h1>Banquete</h1><button class="btn pequeno" onClick={novo}><Icone n="plus" s={18} cor="#fff" w={2.2} />Novo evento</button></header>
      {evs && !evs.length && <Vazio titulo="Nenhum evento ainda" texto="Monte o cardápio de uma festa ou almoço e gere uma lista de compras única."><button class="btn" onClick={novo}>Criar evento</button></Vazio>}
      {futuros.length > 0 && <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><h2>Próximos</h2>{futuros.map(card)}</section>}
      {passados.length > 0 && <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><h2>Já aconteceram</h2>{passados.map(card)}</section>}
    </main>
    <Nav ativo="/banquete" />
  </>;
}

export function Banquete({ id }: { id: string }) {
  const ev = useLive(() => db.eventos.get(id), [id]);
  const receitas = useLive(() => db.receitas.toArray(), []);
  const aj = useAjustes();
  const [folha, setFolha] = useState<'' | 'add' | 'dados'>('');
  const [q, setQ] = useState('');
  const [nome, setNome] = useState(''); const [data, setData] = useState('');
  useEffect(() => { if (ev) { setNome(ev.nome); setData(ev.data ?? ''); if (ev.nome === 'Novo evento' && !ev.itens.length) setFolha('dados'); } }, [ev?.id]);
  if (ev === undefined || !aj) return <main class="tela sem-nav" />;
  if (!ev) return <main class="tela sem-nav"><Vazio titulo="Evento não encontrado"><a class="btn" href="#/banquete">Voltar</a></Vazio></main>;
  const e = ev;
  const up = async (p: Partial<Evento>) => { await salvar('eventos', { ...e, ...p }); agendarSync(); };
  const pessoas = pessoasEquivalentes(e.adultos, e.criancas, aj.pesoCrianca);
  const outras = Math.max(0, e.itens.length - 1);
  const ctx = e.tipo === 'festa' ? 'festa' : (e.itens.length > 1 ? 'acomp' : 'so');
  const porcoes = (papel: Papel) => calcularFator({ adultos: e.adultos, criancas: e.criancas, rendimento: 1, papel, contexto: ctx, outras, fatores: aj.fatores, pesoCrianca: aj.pesoCrianca });
  const disponiveis = (receitas ?? []).filter((r) => !e.itens.some((i) => i.receitaId === r.id) && (!q || normalizar(r.titulo).includes(normalizar(q))));
  return <main class="tela sem-nav">
    <Topo titulo="Evento" padrao="/banquete" direita={<button class="ico-btn" aria-label="Apagar evento" onClick={async () => { if (confirm(`Apagar o evento “${e.nome}”?`)) { await apagar('eventos', e.id); agendarSync(); ir('/banquete'); } }}><Icone n="trash" /></button>} />
    <section style={{ background: 'var(--pri-suave)', borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div><div class="sobre" style={{ color: 'var(--pri)' }}>{e.data ? new Date(e.data + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }) : 'Sem data'}</div><h2 style={{ fontSize: 24, marginTop: 4 }}>{e.nome}</h2></div>
        <button class="ico-btn claro" aria-label="Editar nome e data" onClick={() => setFolha('dados')}><Icone n="edit" s={20} /></button>
      </div>
      <div class="card" style={{ padding: '4px 14px' }}>
        <Stepper rotulo="Adultos" valor={e.adultos} onChange={(n) => up({ adultos: n })} />
        <div style={{ height: 1, background: 'var(--linha)' }} />
        <Stepper rotulo="Crianças" valor={e.criancas} onChange={(n) => up({ criancas: n })} />
      </div>
      <div class="chips"><button class="chip" aria-pressed={e.tipo === 'refeicao'} onClick={() => up({ tipo: 'refeicao' })}>Refeição</button><button class="chip" aria-pressed={e.tipo === 'festa'} onClick={() => up({ tipo: 'festa' })}>Festa</button></div>
      <p class="peq" style={{ margin: 0 }}>{fmtNum(pessoas)} porções equivalentes{e.itens.length > 1 ? ` · cada prato considera as outras ${outras} comida${outras > 1 ? 's' : ''} do cardápio` : ''}</p>
    </section>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><h2>Cardápio</h2><span class="peq mudo">{e.itens.length} receita{e.itens.length === 1 ? '' : 's'}</span></div>
      {e.itens.map((i, n) => { const r = receitas?.find((x) => x.id === i.receitaId); if (!r) return null; const pr = i.fatorManual != null ? i.fatorManual * r.rendimento : porcoes(i.papel);
        return <div class="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <a href={`#/receita/${r.id}`} style={{ display: 'contents', color: 'var(--txt)', textDecoration: 'none' }}><FotoReceita r={r} h={52} w={52} raio={10} /><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600 }}>{r.titulo}</div><div class="peq mudo">rende {r.rendimento} · ×{fmtNum(pr / r.rendimento)}</div></div></a>
            <div style={{ textAlign: 'right' }}><div style={{ fontFamily: 'var(--disp)', fontWeight: 600, fontSize: 18 }}>{fmtNum(pr, 1)}</div><div style={{ fontSize: 11 }} class="mudo">porções</div></div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label class="sr" for={`papel-${n}`}>Papel de {r.titulo}</label>
            <select id={`papel-${n}`} value={i.papel} onChange={(ev2) => up({ itens: e.itens.map((x, k) => (k === n ? { ...x, papel: (ev2.target as HTMLSelectElement).value as Papel, fatorManual: null } : x)) })} style={{ flex: 1, minHeight: 40, border: '1px solid var(--linha)', borderRadius: 10, padding: '0 8px', background: '#fff' }}>{PAPEIS.map((p) => <option value={p.v}>{p.nome}</option>)}</select>
            <button class="ico-btn" aria-label={`Tirar ${r.titulo} do cardápio`} onClick={() => up({ itens: e.itens.filter((_, k) => k !== n) })}><Icone n="x" s={20} /></button>
          </div>
        </div>; })}
      <button onClick={() => setFolha('add')} style={{ minHeight: 52, border: '1.5px dashed var(--linha)', borderRadius: 14, background: 'transparent', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}><Icone n="plus" s={18} />Adicionar receita</button>
    </section>
    <button class="btn" disabled={!e.itens.length} onClick={async () => { const l = await listaDoEvento(e); avisar('Lista única pronta'); ir(`/feira/${l.id}`); }}><Icone n="cart" s={20} />{e.listaId ? 'Atualizar lista única' : 'Gerar lista única'}</button>
    {e.listaId && <a class="btn ghost" href={`#/feira/${e.listaId}`}>Abrir lista de compras</a>}
    <Folha aberta={folha === 'add'} fechar={() => setFolha('')} titulo="Adicionar receita">
      <label class="busca" style={{ height: 44 }}><Icone n="search" s={18} /><span class="sr">Buscar no caderno</span><input type="search" placeholder="Buscar no caderno" value={q} onInput={(x) => setQ((x.target as HTMLInputElement).value)} /></label>
      {!receitas?.length && <p class="mudo">Seu caderno está vazio. Guarde receitas em Explorar primeiro.</p>}
      {disponiveis.map((r) => <button class="card item" style={{ cursor: 'pointer', textAlign: 'left' }} onClick={() => { const papel: Papel = r.tipo === 'Acompanhamento' ? 'acompanhamento' : r.tipo === 'Entrada' ? 'entrada' : r.tipo === 'Sobremesa' ? 'sobremesa' : r.tipo === 'Petisco' ? 'petisco' : 'principal'; up({ itens: [...e.itens, { receitaId: r.id, papel }] }); setFolha(''); setQ(''); }}>
        <FotoReceita r={r} h={48} w={48} raio={10} /><div class="info"><span class="tit">{r.titulo}</span><span class="peq mudo">{r.tipo}</span></div><Icone n="plus" s={20} /></button>)}
    </Folha>
    <Folha aberta={folha === 'dados'} fechar={() => setFolha('')} titulo="Dados do evento">
      <label class="campo"><span>Nome</span><input value={nome} onInput={(x) => setNome((x.target as HTMLInputElement).value)} placeholder="Ex.: Churrasco de domingo" /></label>
      <label class="campo"><span>Data</span><input type="date" value={data} onInput={(x) => setData((x.target as HTMLInputElement).value)} /></label>
      <button class="btn" onClick={async () => { await up({ nome: nome.trim() || 'Evento', data: data || undefined }); setFolha(''); }}>Salvar</button>
    </Folha>
  </main>;
}
