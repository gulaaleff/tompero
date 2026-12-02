import type { ReceitaBase, Ingrediente } from '../lib/types';
import { fmtIngrediente } from '../lib/porcoes';

export function Ingredientes({ ings, titulo = 'Ingredientes', direita }: { ings: Ingrediente[]; titulo?: string; direita?: string }) {
  const grupos: [string, Ingrediente[]][] = [];
  for (const i of ings) { const g = i.grupo || ''; const e = grupos.find((x) => x[0] === g); if (e) e[1].push(i); else grupos.push([g, [i]]); }
  return <section>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><h2>{titulo}</h2>{direita && <span class="peq mudo">{direita}</span>}</div>
    {grupos.map(([g, lst]) => <>
      {g && <div class="sobre" style={{ marginTop: 14 }}>{g}</div>}
      <ul class="lista-ing">{lst.map((i) => <li><span>{fmtIngrediente(i)}</span>{i.revisar && <span class="revisar">revisar: “{i.original}”</span>}</li>)}</ul>
    </>)}
  </section>;
}

export function Passos({ passos }: { passos: string[] }) {
  return <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}><h2>Modo de preparo</h2>
    <ol class="passos">{passos.filter(Boolean).map((p, n) => <li><span class="n">{n + 1}</span><span>{p}</span></li>)}</ol></section>;
}

export function Fonte({ r }: { r: ReceitaBase }) {
  if (r.origem === 'base') return <p class="peq mudo" style={{ margin: 0 }}>Fonte: base Tômpero.</p>;
  if (r.origem === 'themealdb') return <p class="peq mudo" style={{ margin: 0 }}>Fonte: <a href={r.linkFonte} target="_blank" rel="noopener">TheMealDB</a> (traduzida automaticamente; confira as medidas marcadas para revisar).</p>;
  return <p class="peq mudo" style={{ margin: 0 }}>Receita própria.</p>;
}
