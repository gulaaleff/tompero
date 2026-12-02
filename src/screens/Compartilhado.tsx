import { useEffect, useState } from 'preact/hooks';
import { Logo, Marca } from '../components/Icone';
import { Ingredientes, Passos } from '../components/VisaoReceita';
import { abrirCompartilhado } from '../lib/compartilhar';
import { fmtItemLista, SECOES } from '../lib/porcoes';
import { adicionarAoCaderno } from '../lib/acoes';
import { ir, avisar } from '../lib/hooks';
import type { ReceitaBase, Lista } from '../lib/types';

export function Compartilhado({ code }: { code: string }) {
  const [d, setD] = useState<any>();
  useEffect(() => { abrirCompartilhado(code).then((x) => setD(x ?? null)).catch(() => setD(null)); }, [code]);
  const topo = <header class="topo"><a href="#/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}><Logo s={32} /><Marca tam={24} /></a></header>;
  if (d === undefined) return <main class="tela sem-nav">{topo}<p class="mudo">Abrindo…</p></main>;
  if (!d || !d.ativo) return <main class="tela sem-nav">{topo}<div class="vazio"><h3>Link indisponível</h3><p style={{ margin: 0 }}>Quem compartilhou desativou este link, ou ele não existe.</p></div></main>;
  if (d.tipo === 'receita') {
    const r = d.data as ReceitaBase & { fotoPublica?: string };
    const src = r.fotoPublica ?? r.fotoExemplo?.url;
    return <main class="tela sem-nav">{topo}
      {src && <div class="foto" style={{ height: 240 }}><img src={src} alt={`Foto de ${r.titulo}`} /></div>}
      <div><div class="sobre">{r.tipo} · {r.pais}</div><h1 style={{ fontSize: 30, marginTop: 4 }}>{r.titulo}</h1><p class="mudo" style={{ margin: '6px 0 0' }}>{r.rendimento} porções</p></div>
      <button class="btn" onClick={async () => { const { id, ...resto } = r as any; const n = await adicionarAoCaderno({ ...resto, id: 'compart-' + code, origem: 'propria' }); avisar('Guardada no seu caderno'); ir(`/receita/${n.id}`); }}>Guardar no meu caderno</button>
      <Ingredientes ings={r.ingredientes} /><Passos passos={r.passos} />
    </main>;
  }
  const l = d.data as Lista;
  return <main class="tela sem-nav">{topo}<h1>{l.nome}</h1>
    {SECOES.map((s) => { const its = l.itens.filter((i) => i.secao === s && !i.jaTenho); if (!its.length) return null; return <section><div class="sobre">{s}</div>{its.map((i) => <div class={'check' + (i.comprado ? ' feito' : '')}><span class="nome" style={{ flex: 1 }}>{i.nome}</span><strong>{fmtItemLista(i)}</strong></div>)}</section>; })}
    <p class="peq mudo">Lista somente leitura, enviada pelo Tômpero.</p>
  </main>;
}
