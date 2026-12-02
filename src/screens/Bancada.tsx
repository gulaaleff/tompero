import { useEffect, useState } from 'preact/hooks';
import { Icone, Logo, Marca } from '../components/Icone';
import { FotoReceita, Nav } from '../components/ui';
import { useLive, usePerfil } from '../lib/hooks';
import { db } from '../lib/db';
import { receitasBase } from '../lib/catalogo';
import type { ReceitaBase, Receita } from '../lib/types';
import { MESES } from '../lib/util';
import { onSync, type EstadoSync } from '../lib/sync';

function saudacao() { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }

export function Bancada() {
  const perfil = usePerfil();
  const recentes = useLive(() => db.receitas.orderBy('alteradoEm').reverse().limit(3).toArray(), []);
  const proximo = useLive(async () => { const hoje = new Date().toISOString().slice(0, 10); return (await db.eventos.orderBy('data').toArray()).find((e) => !e.data || e.data >= hoje); }, []);
  const lista = useLive(async () => (await db.listas.orderBy('alteradoEm').reverse().toArray()).find((l) => l.itens.some((i) => !i.comprado && !i.jaTenho)), []);
  const [sug, setSug] = useState<{ r: ReceitaBase | Receita; minha: boolean } | null>(null);
  const [desloc, setDesloc] = useState(0);
  const [sync, setSync] = useState<EstadoSync>();
  useEffect(() => onSync(setSync), []);
  useEffect(() => {
    (async () => {
      const minhas = (await db.receitas.toArray()).filter((r) => !r.jaFiz);
      const pool: { r: ReceitaBase | Receita; minha: boolean }[] = minhas.length ? minhas.map((r) => ({ r, minha: true })) : (await receitasBase()).filter((r) => r.tipo === 'Principal').map((r) => ({ r, minha: false }));
      const dia = Math.floor(Date.now() / 864e5);
      if (pool.length) setSug(pool[(dia + desloc) % pool.length]);
    })();
  }, [desloc]);
  const data = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const feitos = lista ? lista.itens.filter((i) => i.comprado || i.jaTenho).length : 0;
  return <>
    <main class="tela">
      <header class="topo">
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Logo s={36} /><Marca /></span>
        <a href="#/perfil" aria-label="Perfil" style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--dest-txt)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, textDecoration: 'none', position: 'relative' }}>
          {(perfil?.nome || '?').slice(0, 1).toUpperCase()}
          {sync && sync.status !== 'local' && <span title={sync.status} style={{ position: 'absolute', right: 0, bottom: 0, width: 12, height: 12, borderRadius: '50%', border: '2px solid var(--fundo)', background: sync.status === 'ok' ? '#4F5D27' : sync.status === 'sincronizando' ? '#C28A2E' : '#B42318' }} />}
        </a>
      </header>
      <div>
        <h1 style={{ fontSize: 26 }}>{perfil?.nome ? `${saudacao()}, ${perfil.nome.split(' ')[0]}!` : 'O que vai pro fogo hoje?'}</h1>
        <p class="mudo" style={{ margin: '6px 0 0', fontSize: 14 }}>{data[0].toUpperCase() + data.slice(1)}</p>
      </div>
      <a class="busca" href="#/explorar"><Icone n="search" s={20} /><span>Receita, ingrediente ou país</span></a>
      {sug && <article class="card" style={{ overflow: 'hidden' }}>
        <FotoReceita r={sug.r} h={170} raio={0} credito />
        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span class="sobre" style={{ color: 'var(--dest-txt)' }}>Sugestão do dia</span>
          <h2 style={{ fontSize: 22 }}>{sug.r.titulo}</h2>
          <p class="peq mudo" style={{ margin: 0 }}>{sug.r.tipo} · {sug.r.pais} · {sug.r.rendimento} porções{sug.minha ? ' · do seu caderno' : ''}</p>
          <div class="linha-btns" style={{ marginTop: 8 }}>
            <a class="btn" href={sug.minha ? `#/receita/${sug.r.id}` : `#/catalogo/${sug.r.id}`}>Ver receita</a>
            <button class="btn ghost" onClick={() => setDesloc(desloc + 1)}>Outra ideia</button>
          </div>
        </div>
      </article>}
      {proximo && <a class="card pad" href={`#/banquete/${proximo.id}`} style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', color: 'var(--txt)' }}>
        <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--pri-suave)', color: 'var(--pri)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {proximo.data ? <><span style={{ fontSize: 11, fontWeight: 600 }}>{MESES[Number(proximo.data.slice(5, 7)) - 1]}</span><span style={{ fontFamily: 'var(--disp)', fontWeight: 800, fontSize: 22, lineHeight: 1 }}>{proximo.data.slice(8, 10)}</span></> : <Icone n="cal" />}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}><div class="sobre">Próximo evento</div><div style={{ fontWeight: 600, fontSize: 16 }}>{proximo.nome}</div><div class="peq mudo">{proximo.adultos} adultos · {proximo.criancas} crianças · {proximo.itens.length} receitas</div></div>
        <Icone n="chev" s={20} cor="var(--mudo)" />
      </a>}
      {lista && <a class="card pad" href={`#/feira/${lista.id}`} style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', color: 'var(--txt)' }}>
        <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--dest-suave)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icone n="cart" s={26} cor="var(--dest-txt)" /></div>
        <div style={{ flex: 1, minWidth: 0 }}><div class="sobre">Lista em aberto</div><div style={{ fontWeight: 600, fontSize: 16 }}>{lista.nome}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}><div class="barra" style={{ flex: 1 }}><div style={{ width: `${(feitos / lista.itens.length) * 100}%` }} /></div><span class="peq mudo">{feitos} de {lista.itens.length}</span></div></div>
        <Icone n="chev" s={20} cor="var(--mudo)" />
      </a>}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><h2>Do seu caderno</h2><a href="#/caderno" style={{ fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>Ver tudo</a></div>
        {recentes?.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 10 }}>
          {recentes.map((r) => <a href={`#/receita/${r.id}`} style={{ textDecoration: 'none', color: 'var(--txt)', display: 'flex', flexDirection: 'column', gap: 6 }}><FotoReceita r={r} h={86} /><span style={{ fontSize: 13, fontWeight: 600 }}>{r.titulo}</span></a>)}
        </div> : <div class="card pad mudo peq">Seu caderno ainda está vazio. Em <a href="#/explorar">Explorar</a> você escolhe receitas para guardar, ou <a href="#/nova">cadastre uma sua</a>.</div>}
      </section>
    </main>
    <Nav ativo="/" />
  </>;
}
