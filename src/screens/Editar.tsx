import { useEffect, useState } from 'preact/hooks';
import { Topo } from '../components/ui';
import { Icone } from '../components/Icone';
import { db } from '../lib/db';
import { gravarReceita, receitaVazia } from '../lib/acoes';
import { ir, avisar } from '../lib/hooks';
import { UNIDADES, type Receita, type Ingrediente, type Unidade } from '../lib/types';

const TIPOS = ['Entrada', 'Principal', 'Acompanhamento', 'Massa', 'Sobremesa', 'Petisco', 'Café da manhã', 'Bebida'];
const TAGS = [['carne', 'Carne'], ['ave', 'Ave'], ['peixe', 'Peixe'], ['vegetariano', 'Vegetariano']];

export function Editar({ id }: { id?: string }) {
  const [r, setR] = useState<Receita | null>(null);
  useEffect(() => { if (id) db.receitas.get(id).then((x) => setR(x ? JSON.parse(JSON.stringify(x)) : null)); else setR(receitaVazia()); }, [id]);
  if (!r) return <main class="tela sem-nav"><Topo titulo="Receita" /></main>;
  const up = (p: Partial<Receita>) => setR({ ...r, ...p });
  const upIng = (n: number, p: Partial<Ingrediente>) => up({ ingredientes: r.ingredientes.map((i, k) => (k === n ? { ...i, ...p, revisar: p.qtd !== undefined || p.unidade !== undefined ? false : i.revisar } : i)) });
  const pend = r.ingredientes.filter((i) => i.revisar).length;
  async function salvar() {
    if (!r!.titulo.trim()) { avisar('Dê um nome para a receita'); return; }
    const limpo: Receita = { ...r!, titulo: r!.titulo.trim(), ingredientes: r!.ingredientes.filter((i) => i.nome.trim()).map((i) => ({ ...i, nome: i.nome.trim(), qtd: i.unidade === 'agosto' ? null : i.qtd })), passos: r!.passos.map((p) => p.trim()).filter(Boolean) };
    await gravarReceita(limpo); avisar('Receita salva'); ir(`/receita/${limpo.id}`);
  }
  return <main class="tela sem-nav">
    <Topo titulo={id ? 'Ajustar receita' : 'Nova receita'} padrao="/caderno" direita={<button class="btn pequeno" onClick={salvar}>Salvar</button>} />
    {pend > 0 && <p class="aviso" style={{ margin: 0 }}>{pend} ingrediente{pend > 1 ? 's' : ''} vindo{pend > 1 ? 's' : ''} da tradução precisa{pend > 1 ? 'm' : ''} de revisão. Enquanto não for revisado, fica fora do cálculo de porções.</p>}
    <label class="campo"><span>Nome</span><input value={r.titulo} onInput={(e) => up({ titulo: (e.target as HTMLInputElement).value })} placeholder="Ex.: Bolo da vó" /></label>
    <div class="grade2">
      <label class="campo"><span>Tipo</span><select value={r.tipo} onChange={(e) => up({ tipo: (e.target as HTMLSelectElement).value })}>{TIPOS.map((t) => <option>{t}</option>)}</select></label>
      <label class="campo"><span>País</span><input value={r.pais} onInput={(e) => up({ pais: (e.target as HTMLInputElement).value })} /></label>
      <label class="campo"><span>Rende (porções)</span><input type="number" inputMode="numeric" min={1} value={r.rendimento} onInput={(e) => up({ rendimento: Math.max(1, Number((e.target as HTMLInputElement).value) || 1) })} /></label>
      <label class="campo"><span>Tempo (min)</span><input type="number" inputMode="numeric" min={0} value={r.tempoMin ?? ''} onInput={(e) => up({ tempoMin: Number((e.target as HTMLInputElement).value) || undefined })} /></label>
    </div>
    <div class="chips" aria-label="Categoria">{TAGS.map(([v, l]) => <button class="chip" aria-pressed={!!r.tags?.includes(v)} onClick={() => up({ tags: r.tags?.includes(v) ? r.tags.filter((x) => x !== v) : [...(r.tags ?? []), v] })}>{l}</button>)}</div>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h2>Ingredientes</h2>
      <div class="ing-ed peq mudo" aria-hidden="true"><span>Qtd.</span><span>Unidade</span><span>Ingrediente</span><span /></div>
      {r.ingredientes.map((i, n) => <div>
        <div class="ing-ed">
          <input aria-label={`Quantidade do ingrediente ${n + 1}`} type="number" inputMode="decimal" step="any" min={0} disabled={i.unidade === 'agosto'} value={i.qtd ?? ''} onInput={(e) => upIng(n, { qtd: (e.target as HTMLInputElement).value === '' ? null : Number((e.target as HTMLInputElement).value) })} style={i.revisar ? { borderColor: 'var(--dest)' } : undefined} />
          <select aria-label={`Unidade do ingrediente ${n + 1}`} value={i.unidade} onChange={(e) => upIng(n, { unidade: (e.target as HTMLSelectElement).value as Unidade })}>{UNIDADES.map((u) => <option value={u.v}>{u.nome}</option>)}</select>
          <input aria-label={`Nome do ingrediente ${n + 1}`} value={i.nome} placeholder="ex.: farinha de trigo" onInput={(e) => upIng(n, { nome: (e.target as HTMLInputElement).value })} />
          <button class="ico-btn" style={{ width: 36, height: 36 }} aria-label={`Remover ingrediente ${n + 1}`} onClick={() => up({ ingredientes: r.ingredientes.filter((_, k) => k !== n) })}><Icone n="x" s={18} /></button>
        </div>
        {i.revisar && <div class="peq" style={{ color: 'var(--dest-txt)', marginTop: 2 }}>Original: “{i.original}”. Ajuste a quantidade ou a unidade.</div>}
        {i.grupo !== undefined && <input aria-label="Grupo" value={i.grupo} placeholder="Grupo (ex.: Cobertura)" onInput={(e) => upIng(n, { grupo: (e.target as HTMLInputElement).value })} style={{ marginTop: 4, minHeight: 36, border: '1px dashed var(--linha)', borderRadius: 8, padding: '0 8px', width: '100%', fontSize: 13 }} />}
      </div>)}
      <div class="linha-btns"><button class="btn ghost" onClick={() => up({ ingredientes: [...r.ingredientes, { nome: '', qtd: null, unidade: 'g' }] })}><Icone n="plus" s={18} />Ingrediente</button>
        <button class="btn ghost" onClick={() => up({ ingredientes: [...r.ingredientes, { nome: '', qtd: null, unidade: 'g', grupo: '' }] })}><Icone n="plus" s={18} />Com grupo</button></div>
    </section>
    <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h2>Modo de preparo</h2>
      {r.passos.map((p, n) => <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <span class="passos" style={{ display: 'contents' }}><span class="n" style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--pri-suave)', color: 'var(--pri)', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 8 }}>{n + 1}</span></span>
        <textarea aria-label={`Passo ${n + 1}`} value={p} onInput={(e) => up({ passos: r.passos.map((x, k) => (k === n ? (e.target as HTMLTextAreaElement).value : x)) })} style={{ flex: 1, minHeight: 64, border: '1px solid var(--linha)', borderRadius: 10, padding: 8, resize: 'vertical' }} />
        <button class="ico-btn" style={{ width: 36, height: 36 }} aria-label={`Remover passo ${n + 1}`} onClick={() => up({ passos: r.passos.filter((_, k) => k !== n) })}><Icone n="x" s={18} /></button>
      </div>)}
      <button class="btn ghost" onClick={() => up({ passos: [...r.passos, ''] })}><Icone n="plus" s={18} />Passo</button>
    </section>
    <button class="btn" onClick={salvar}>Salvar receita</button>
  </main>;
}
