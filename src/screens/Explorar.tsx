import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../components/Icone';
import { FotoReceita, Nav } from '../components/ui';
import { buscarRepositorio, buscarMealDB, TIPOS, PAISES, type ResumoExterno } from '../lib/catalogo';
import type { ReceitaBase } from '../lib/types';

export function Explorar() {
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState<string | undefined>();
  const [pais, setPais] = useState<string | undefined>();
  const [res, setRes] = useState<ReceitaBase[] | null>(null);
  const [fora, setFora] = useState<ResumoExterno[] | null>(null);
  const [buscandoFora, setBuscandoFora] = useState(false);
  const [erroFora, setErroFora] = useState('');
  useEffect(() => {
    let vivo = true; setFora(null); setErroFora('');
    const t = setTimeout(() => buscarRepositorio(q.trim(), tipo, pais).then((r) => vivo && setRes(r)), 200);
    return () => { vivo = false; clearTimeout(t); };
  }, [q, tipo, pais]);
  async function irFora() {
    setBuscandoFora(true); setErroFora('');
    try { const r = await buscarMealDB(q.trim(), tipo, pais); setFora(r); if (!r.length) setErroFora('Nada encontrado fora também. Tente outro termo, em português ou inglês.'); }
    catch { setErroFora('Sem conexão com a fonte externa agora.'); }
    finally { setBuscandoFora(false); }
  }
  const titulo = [tipo, pais && `de ${pais}`].filter(Boolean).join(' ') || (q ? `Resultados para “${q}”` : 'Todas as receitas');
  return <>
    <main class="tela">
      <header class="topo"><h1>Explorar</h1></header>
      <label class="busca"><Icone n="search" s={20} /><span class="sr">Buscar receitas</span><input type="search" placeholder="Receita, ingrediente ou país" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></label>
      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><h2>Tipo de prato</h2>
        <div class="chips">{TIPOS.map((t) => <button class="chip" aria-pressed={tipo === t} onClick={() => setTipo(tipo === t ? undefined : t)}>{t}</button>)}</div></section>
      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}><h2>País</h2>
        <div class="chips">{PAISES.map((t) => <button class="chip" aria-pressed={pais === t} onClick={() => setPais(pais === t ? undefined : t)}>{t}</button>)}</div></section>
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}><h2>{titulo}</h2><span class="peq mudo">{res ? `${res.length} no repositório` : 'buscando…'}</span></div>
        <div class="grade2">
          {res?.map((r) => <a class="card cartao" href={`#/catalogo/${r.id}`}><FotoReceita r={r} h={112} raio={0} /><div class="corpo"><span style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.25 }}>{r.titulo}</span><span class="peq mudo">{r.pais} · {r.rendimento} porções</span><span style={{ fontSize: 11, fontWeight: 600, color: 'var(--dest-txt)' }}>{r.origem === 'base' ? 'Base Tômpero' : 'Importada'}</span></div></a>)}
        </div>
      </section>
      {fora && fora.length > 0 && <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2>Encontradas fora (TheMealDB)</h2>
        <p class="peq mudo" style={{ margin: 0 }}>Ao abrir, a receita é traduzida, as medidas viram gramas e mililitros, e ela entra no repositório.</p>
        <div class="grade2">{fora.map((m) => <a class="card cartao" href={`#/catalogo/${m.id}`}><div class="foto" style={{ height: 112, borderRadius: 0 }}>{m.foto && <img src={m.foto} alt={`Foto de ${m.titulo}`} loading="lazy" />}</div><div class="corpo"><span style={{ fontWeight: 600, fontSize: 14 }}>{m.titulo}</span><span class="peq mudo">{m.pais}</span></div></a>)}</div>
      </section>}
      <div class="card pad" style={{ borderStyle: 'dashed', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p style={{ margin: 0, fontSize: 14 }}><strong>Não achou?</strong> <span class="mudo">Buscamos em fontes da internet, traduzimos e guardamos no repositório.</span></p>
        <button class="btn ghost" onClick={irFora} disabled={buscandoFora || (!q.trim() && !tipo && !pais)}><Icone n="search" s={18} />{buscandoFora ? 'Buscando…' : 'Buscar fora do Tômpero'}</button>
        {erroFora && <p class="peq mudo" style={{ margin: 0 }}>{erroFora}</p>}
      </div>
    </main>
    <Nav ativo="/explorar" />
  </>;
}
