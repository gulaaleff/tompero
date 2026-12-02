import { useState } from 'preact/hooks';
import { Icone } from '../components/Icone';
import { Nav, ItemReceita, Vazio, Folha } from '../components/ui';
import { useLive } from '../lib/hooks';
import { db, salvar, apagar } from '../lib/db';
import { normalizar } from '../lib/util';
import { novaColecao } from '../lib/acoes';
import { agendarSync } from '../lib/sync';

function Cabeca({ aba }: { aba: 'r' | 'f' }) {
  return <>
    <header class="topo"><h1>Caderno</h1><a class="ico-btn pri" href="#/nova" aria-label="Nova receita"><Icone n="plus" s={22} w={2.2} /></a></header>
    <div class="abas"><a href="#/caderno" aria-current={aba === 'r' ? 'page' : undefined}>Receitas</a><a href="#/caderno/favoritos" aria-current={aba === 'f' ? 'page' : undefined}>Favoritos</a></div>
  </>;
}

export function Caderno() {
  const [filtro, setFiltro] = useState<'todas' | 'feitas' | 'quero'>('todas');
  const [q, setQ] = useState('');
  const todas = useLive(() => db.receitas.toArray(), []);
  const lista = (todas ?? []).filter((r) => (filtro === 'todas' || (filtro === 'feitas' ? r.jaFiz : !r.jaFiz)) && (!q || normalizar(r.titulo + ' ' + r.pais + ' ' + r.tipo).includes(normalizar(q))))
    .sort((a, b) => b.alteradoEm - a.alteradoEm);
  return <>
    <main class="tela">
      <Cabeca aba="r" />
      <div class="chips">
        <button class="chip" aria-pressed={filtro === 'todas'} onClick={() => setFiltro('todas')}>Todas</button>
        <button class="chip" aria-pressed={filtro === 'feitas'} onClick={() => setFiltro('feitas')}>Já fiz</button>
        <button class="chip" aria-pressed={filtro === 'quero'} onClick={() => setFiltro('quero')}>Quero fazer</button>
      </div>
      {(todas?.length ?? 0) > 5 && <label class="busca" style={{ height: 44 }}><Icone n="search" s={18} /><span class="sr">Buscar no caderno</span><input type="search" placeholder="Buscar no caderno" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></label>}
      {todas && !todas.length ? <Vazio titulo="Caderno vazio" texto="Guarde receitas do catálogo ou cadastre as suas."><a class="btn" href="#/explorar">Explorar receitas</a><a class="btn ghost" href="#/nova">Cadastrar receita</a></Vazio>
        : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{lista.map((r) => <ItemReceita r={r} />)}{todas && !lista.length && <p class="mudo">Nada com esse filtro.</p>}</div>}
    </main>
    <Nav ativo="/caderno" />
  </>;
}

const CORES = ['#4F5D27', '#A34B32', '#C28A2E', '#7A6A4F', '#3E6B7A', '#8A4F6B'];

export function Favoritos() {
  const cols = useLive(() => db.colecoes.orderBy('ordem').toArray(), []);
  const favs = useLive(() => db.receitas.filter((r) => r.favorita).toArray(), []);
  const [sel, setSel] = useState<string>('todas');
  const [tipo, setTipo] = useState<string>();
  const [pais, setPais] = useState<string>();
  const [nova, setNova] = useState(false);
  const [nome, setNome] = useState('');
  const [cor, setCor] = useState(CORES[0]);
  const [edit, setEdit] = useState<string | null>(null);
  const col = cols?.find((c) => c.id === sel);
  const base = (favs ?? []).filter((r) => !col || col.receitas.includes(r.id));
  const tipos = [...new Set(base.map((r) => r.tipo))]; const paises = [...new Set(base.map((r) => r.pais))];
  const itens = base.filter((r) => (!tipo || r.tipo === tipo) && (!pais || r.pais === pais));
  const contar = (id: string) => cols?.find((c) => c.id === id)?.receitas.length ?? 0;
  return <>
    <main class="tela">
      <Cabeca aba="f" />
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2>Coleções</h2>
        <div class="grade2">
          <button class="card pad" aria-pressed={sel === 'todas'} onClick={() => setSel('todas')} style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8, cursor: 'pointer', borderColor: sel === 'todas' ? 'var(--pri)' : undefined, borderWidth: sel === 'todas' ? 2 : 1 }}>
            <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--dest)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icone n="heart" s={18} cor="#fff" /></span>
            <span style={{ fontWeight: 600 }}>Todas as favoritas</span><span class="peq mudo">{favs?.length ?? 0} receitas</span></button>
          {cols?.map((c) => <button class="card pad" aria-pressed={sel === c.id} onClick={() => setSel(c.id)} onContextMenu={(e) => { e.preventDefault(); setEdit(c.id); }} style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8, cursor: 'pointer', borderColor: sel === c.id ? 'var(--pri)' : undefined, borderWidth: sel === c.id ? 2 : 1 }}>
            <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 10, background: c.cor }} />
            <span style={{ fontWeight: 600 }}>{c.nome}</span><span class="peq mudo">{contar(c.id)} receita{contar(c.id) === 1 ? '' : 's'}</span></button>)}
          <button onClick={() => setNova(true)} style={{ gridColumn: '1 / -1', minHeight: 52, border: '1.5px dashed var(--linha)', borderRadius: 16, background: 'transparent', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}><Icone n="plus" s={18} />Nova coleção</button>
        </div>
      </section>
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2>{col?.nome ?? 'Todas as favoritas'}</h2>{col && <button class="btn txt" onClick={() => setEdit(col.id)}>Editar</button>}</div>
        {(tipos.length > 1 || paises.length > 1) && <div class="chips">
          {tipos.length > 1 && tipos.map((t) => <button class="chip" aria-pressed={tipo === t} onClick={() => setTipo(tipo === t ? undefined : t)}>{t}</button>)}
          {paises.length > 1 && paises.map((t) => <button class="chip" aria-pressed={pais === t} onClick={() => setPais(pais === t ? undefined : t)}>{t}</button>)}
        </div>}
        {itens.length ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{itens.map((r) => <ItemReceita r={r} />)}</div>
          : <p class="mudo" style={{ margin: 0 }}>{favs?.length ? 'Nenhuma receita aqui ainda. Na ficha da receita, toque no coração para incluir.' : 'Toque no coração de uma receita para favoritar e organizar em coleções.'}</p>}
      </section>
    </main>
    <Nav ativo="/caderno" />
    <Folha aberta={nova} fechar={() => setNova(false)} titulo="Nova coleção">
      <label class="campo"><span>Nome</span><input value={nome} onInput={(e) => setNome((e.target as HTMLInputElement).value)} placeholder="Ex.: Churrasco, Natal, Rápidas" /></label>
      <div class="chips" role="radiogroup" aria-label="Cor">{CORES.map((c) => <button role="radio" aria-checked={cor === c} aria-label={`Cor ${c}`} onClick={() => setCor(c)} style={{ width: 40, height: 40, borderRadius: 12, background: c, border: cor === c ? '3px solid var(--txt)' : '0', cursor: 'pointer' }} />)}</div>
      <button class="btn" disabled={!nome.trim()} onClick={async () => { const c = await novaColecao(nome.trim(), cor); setSel(c.id); setNome(''); setNova(false); }}>Criar</button>
    </Folha>
    <FolhaEditarColecao id={edit} fechar={() => setEdit(null)} aoApagar={() => setSel('todas')} />
  </>;
}

function FolhaEditarColecao({ id, fechar, aoApagar }: { id: string | null; fechar: () => void; aoApagar: () => void }) {
  const c = useLive(() => (id ? db.colecoes.get(id) : undefined), [id]);
  const [nome, setNome] = useState('');
  if (!id || !c) return null;
  return <Folha aberta fechar={fechar} titulo="Editar coleção">
    <label class="campo"><span>Nome</span><input value={nome || c.nome} onInput={(e) => setNome((e.target as HTMLInputElement).value)} /></label>
    <div class="chips">{CORES.map((x) => <button aria-label={`Cor ${x}`} aria-pressed={c.cor === x} onClick={() => salvar('colecoes', { ...c, cor: x })} style={{ width: 40, height: 40, borderRadius: 12, background: x, border: c.cor === x ? '3px solid var(--txt)' : '0', cursor: 'pointer' }} />)}</div>
    <button class="btn" onClick={async () => { if (nome.trim()) await salvar('colecoes', { ...c, nome: nome.trim() }); agendarSync(); setNome(''); fechar(); }}>Salvar</button>
    <button class="btn perigo" onClick={async () => { if (confirm(`Apagar a coleção “${c.nome}”? As receitas continuam no caderno.`)) { await apagar('colecoes', c.id); agendarSync(); aoApagar(); fechar(); } }}>Apagar coleção</button>
  </Folha>;
}
