import { useEffect, useState } from 'preact/hooks';
import { Topo, FotoReceita } from '../components/ui';
import { Ingredientes, Passos, Fonte } from '../components/VisaoReceita';
import { obterDoCatalogo } from '../lib/catalogo';
import { adicionarAoCaderno, noCaderno } from '../lib/acoes';
import { ir, useLive, avisar } from '../lib/hooks';
import type { ReceitaBase } from '../lib/types';

export function Catalogo({ id }: { id: string }) {
  const [r, setR] = useState<ReceitaBase | null | undefined>();
  const [msg, setMsg] = useState(id.startsWith('mealdb-') ? 'Traduzindo e convertendo as medidas…' : 'Carregando…');
  const salva = useLive(() => noCaderno(id), [id]);
  useEffect(() => { obterDoCatalogo(id).then((x) => { setR(x ?? null); if (!x) setMsg('Receita não encontrada ou sem conexão.'); }).catch(() => { setR(null); setMsg('Sem conexão com a fonte agora.'); }); }, [id]);
  if (!r) return <main class="tela sem-nav"><Topo titulo="Receita" padrao="/explorar" /><p class="mudo">{msg}</p></main>;
  async function salvar() { const n = await adicionarAoCaderno(r!); avisar('Guardada no caderno'); ir(`/receita/${n.id}`); }
  return <main class="tela sem-nav">
    <Topo titulo="Do catálogo" padrao="/explorar" />
    <FotoReceita r={r} h={240} credito />
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 6 }}><span class="selo pri">{r.tipo}</span><span class="selo">{r.pais}</span></div>
      <h1 style={{ fontSize: 30 }}>{r.titulo}</h1>
      <p class="mudo" style={{ margin: 0, fontSize: 14 }}>{r.rendimento} porções{r.tempoMin ? ` · ${r.tempoMin} min` : ''}</p>
    </div>
    {salva ? <a class="btn" href={`#/receita/${salva.id}`}>Abrir no meu caderno</a> : <button class="btn" onClick={salvar}>Guardar no caderno</button>}
    <Ingredientes ings={r.ingredientes} direita={`${r.rendimento} porções`} />
    <Passos passos={r.passos} />
    <Fonte r={r} />
  </main>;
}
