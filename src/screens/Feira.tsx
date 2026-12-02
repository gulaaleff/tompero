import { useState } from 'preact/hooks';
import { Icone } from '../components/Icone';
import { Nav, Topo, Folha, Vazio } from '../components/ui';
import { FolhaCompartilhar } from '../components/FolhaCompartilhar';
import { useLive, ir, useAjustes } from '../lib/hooks';
import { db, salvar, apagar } from '../lib/db';
import { SECOES, fmtItemLista, secaoDe, chaveIngrediente } from '../lib/porcoes';
import { textoLista } from '../lib/compartilhar';
import { uid } from '../lib/util';
import { agendarSync } from '../lib/sync';
import { UNIDADES, type ItemLista, type Lista, type Unidade, type Ajustes } from '../lib/types';

export function Feiras() {
  const ls = useLive(() => db.listas.orderBy('alteradoEm').reverse().toArray(), []);
  async function avulsa() { const l: Lista = { id: uid(), nome: 'Lista avulsa', origem: { tipo: 'avulsa' }, itens: [], criadaEm: Date.now(), alteradoEm: Date.now() }; await salvar('listas', l); ir(`/feira/${l.id}`); }
  return <>
    <main class="tela">
      <header class="topo"><h1>Feira</h1><button class="ico-btn claro" aria-label="Nova lista avulsa" onClick={avulsa}><Icone n="plus" /></button></header>
      {ls && !ls.length && <Vazio titulo="Nenhuma lista ainda" texto="Gere uma lista em Porções (uma receita) ou no Banquete (várias receitas)."><a class="btn" href="#/caderno">Ir para o caderno</a></Vazio>}
      {ls?.map((l) => { const f = l.itens.filter((i) => i.comprado || i.jaTenho).length; return <a class="card pad" href={`#/feira/${l.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 8, textDecoration: 'none', color: 'var(--txt)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span style={{ fontWeight: 600 }}>{l.nome}</span><span class="peq mudo">{new Date(l.criadaEm).toLocaleDateString('pt-BR')}</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div class="barra" style={{ flex: 1 }}><div style={{ width: `${l.itens.length ? (f / l.itens.length) * 100 : 0}%` }} /></div><span class="peq">{f} de {l.itens.length}</span></div></a>; })}
    </main>
    <Nav ativo="/feira" />
  </>;
}

export function Feira({ id }: { id: string }) {
  const l = useLive(() => db.listas.get(id), [id]);
  const aj = useAjustes();
  const [folha, setFolha] = useState<'' | 'add' | 'enviar' | 'item' | 'nome'>('');
  const [item, setItem] = useState<ItemLista | null>(null);
  const [novo, setNovo] = useState({ nome: '', qtd: '', unidade: 'un' as Unidade });
  const [nome, setNome] = useState('');
  if (l === undefined) return <main class="tela sem-nav" />;
  if (!l) return <main class="tela sem-nav"><Vazio titulo="Lista não encontrada"><a class="btn" href="#/feira">Voltar</a></Vazio></main>;
  const lista = l;
  const gravar = async (itens: ItemLista[]) => { await salvar('listas', { ...lista, itens }); agendarSync(); };
  const toggle = (i: ItemLista, campo: 'comprado' | 'jaTenho') => gravar(lista.itens.map((x) => (x.id === i.id ? { ...x, [campo]: !x[campo] } : x)));
  const feitos = lista.itens.filter((i) => i.comprado || i.jaTenho).length;
  const secoes = [...SECOES, ...new Set(lista.itens.map((i) => i.secao).filter((s) => !SECOES.includes(s)))];
  async function salvarItem() {
    if (!item) return;
    const it = item; await gravar(lista.itens.map((x) => (x.id === it.id ? it : x)));
    const orig = lista.itens.find((x) => x.id === it.id);
    if (aj && orig && orig.secao !== it.secao) await salvar('config', { ...(aj as Ajustes), secoes: { ...aj.secoes, [chaveIngrediente(it.nome)]: it.secao } });
    setFolha('');
  }
  return <main class="tela sem-nav">
    <Topo titulo="Feira" padrao="/feira" direita={<><button class="ico-btn" aria-label="Adicionar item" onClick={() => setFolha('add')}><Icone n="plus" /></button><button class="ico-btn" aria-label="Enviar lista" onClick={() => setFolha('enviar')}><Icone n="share" /></button></>} />
    <div class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <button class="btn txt" style={{ justifyContent: 'flex-start', padding: 0, minHeight: 0, color: 'var(--txt)', fontSize: 16 }} onClick={() => { setNome(lista.nome); setFolha('nome'); }}>{lista.nome} <Icone n="edit" s={16} /></button>
      {lista.origem.tipo === 'evento' && <a class="peq" href={`#/banquete/${lista.origem.id}`}>Abrir o evento</a>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div class="barra" style={{ flex: 1 }}><div style={{ width: `${lista.itens.length ? (feitos / lista.itens.length) * 100 : 0}%` }} /></div><span class="peq" style={{ fontWeight: 600 }}>{feitos} de {lista.itens.length}</span></div>
    </div>
    {!lista.itens.length && <p class="mudo">Lista vazia. Toque em + para incluir itens.</p>}
    {secoes.map((s) => { const its = lista.itens.filter((i) => i.secao === s && !i.jaTenho); if (!its.length) return null;
      return <section><h2 class="sobre" style={{ fontFamily: 'Inter' }}>{s}</h2>{its.map((i) => <div class={'check' + (i.comprado ? ' feito' : '')}>
        <input type="checkbox" id={`c-${i.id}`} checked={i.comprado} onChange={() => toggle(i, 'comprado')} />
        <label for={`c-${i.id}`} style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}><span class="nome" style={{ display: 'block', fontWeight: 500 }}>{i.nome}</span>{i.receitas.length > 0 && <span class="peq mudo" style={{ display: 'block' }}>{i.receitas.join(', ')}</span>}</label>
        <button class="btn txt" style={{ color: 'var(--txt)', fontWeight: 600, padding: '0 4px' }} aria-label={`Editar ${i.nome}: ${fmtItemLista(i)}`} onClick={() => { setItem({ ...i }); setFolha('item'); }}>{fmtItemLista(i)}</button>
      </div>)}</section>; })}
    {lista.itens.some((i) => i.jaTenho) && <section style={{ background: 'var(--cinza)', borderRadius: 14, padding: '12px 14px' }}><div class="sobre">Já tenho em casa</div>
      {lista.itens.filter((i) => i.jaTenho).map((i) => <button class="btn txt" style={{ color: 'var(--txt)', padding: 0, minHeight: 36, justifyContent: 'flex-start', width: '100%' }} onClick={() => toggle(i, 'jaTenho')} aria-label={`Voltar ${i.nome} para a lista`}>{i.nome} · {fmtItemLista(i)}</button>)}</section>}
    <div class="linha-btns"><button class="btn" style={{ background: 'var(--dest-txt)', borderColor: 'var(--dest-txt)' }} onClick={() => setFolha('enviar')}><Icone n="chat" s={20} />Enviar</button><button class="btn ghost" onClick={async () => { if (confirm('Apagar esta lista?')) { await apagar('listas', lista.id); agendarSync(); ir('/feira'); } }}><Icone n="trash" s={18} />Apagar</button></div>
    <Folha aberta={folha === 'add'} fechar={() => setFolha('')} titulo="Adicionar item">
      <label class="campo"><span>Item</span><input value={novo.nome} onInput={(e) => setNovo({ ...novo, nome: (e.target as HTMLInputElement).value })} placeholder="Ex.: carvão" /></label>
      <div class="grade2"><label class="campo"><span>Quantidade</span><input inputMode="decimal" value={novo.qtd} onInput={(e) => setNovo({ ...novo, qtd: (e.target as HTMLInputElement).value })} /></label>
        <label class="campo"><span>Unidade</span><select value={novo.unidade} onChange={(e) => setNovo({ ...novo, unidade: (e.target as HTMLSelectElement).value as Unidade })}>{UNIDADES.map((u) => <option value={u.v}>{u.nome}</option>)}</select></label></div>
      <button class="btn" disabled={!novo.nome.trim()} onClick={async () => { const q = novo.qtd ? Number(novo.qtd.replace(',', '.')) : null; await gravar([...lista.itens, { id: uid(8), nome: novo.nome.trim(), qtd: q, unidade: q == null ? 'agosto' : novo.unidade, secao: secaoDe(novo.nome, aj?.secoes), receitas: [], comprado: false, jaTenho: false, manual: true }]); setNovo({ nome: '', qtd: '', unidade: 'un' }); setFolha(''); }}>Adicionar</button>
    </Folha>
    <Folha aberta={folha === 'item' && !!item} fechar={() => setFolha('')} titulo={item?.nome ?? ''}>
      {item && <>
        <div class="grade2"><label class="campo"><span>Quantidade</span><input inputMode="decimal" value={item.qtd ?? ''} onInput={(e) => setItem({ ...item, qtd: (e.target as HTMLInputElement).value ? Number((e.target as HTMLInputElement).value.replace(',', '.')) : null })} /></label>
          <label class="campo"><span>Unidade</span><select value={item.unidade} onChange={(e) => setItem({ ...item, unidade: (e.target as HTMLSelectElement).value as Unidade })}>{UNIDADES.map((u) => <option value={u.v}>{u.nome}</option>)}</select></label></div>
        <label class="campo"><span>Seção do mercado</span><select value={item.secao} onChange={(e) => setItem({ ...item, secao: (e.target as HTMLSelectElement).value })}>{SECOES.map((s) => <option>{s}</option>)}</select></label>
        <p class="peq mudo" style={{ margin: 0 }}>Se mudar a seção, o app lembra para as próximas listas.</p>
        <button class="btn" onClick={salvarItem}>Salvar</button>
        <div class="linha-btns"><button class="btn ghost" onClick={async () => { await toggle(item, 'jaTenho'); setFolha(''); }}>{item.jaTenho ? 'Preciso comprar' : 'Já tenho em casa'}</button>
          <button class="btn ghost" onClick={async () => { await gravar(lista.itens.filter((x) => x.id !== item.id)); setFolha(''); }}><Icone n="trash" s={18} />Remover</button></div>
      </>}
    </Folha>
    <Folha aberta={folha === 'nome'} fechar={() => setFolha('')} titulo="Nome da lista">
      <label class="campo"><span class="sr">Nome</span><input value={nome} onInput={(e) => setNome((e.target as HTMLInputElement).value)} /></label>
      <button class="btn" onClick={async () => { await salvar('listas', { ...lista, nome: nome.trim() || lista.nome }); setFolha(''); }}>Salvar</button>
    </Folha>
    <FolhaCompartilhar aberta={folha === 'enviar'} fechar={() => setFolha('')} tipo="lista" item={lista} texto={(lk) => textoLista(lista, lk)} />
  </main>;
}
