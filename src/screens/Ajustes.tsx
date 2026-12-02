import { useEffect, useState } from 'preact/hooks';
import { Topo } from '../components/ui';
import { useAjustes, ajustesPadrao, avisar } from '../lib/hooks';
import { salvar } from '../lib/db';
import { PAPEIS } from '../lib/porcoes';
import { agendarSync } from '../lib/sync';
import type { Ajustes as TAj } from '../lib/types';

const LINHAS: [string, string][] = [['so', 'Só este prato'], ['acomp', 'Com acompanhamentos'], ['festa13', 'Festa, 1 a 3 outras'], ['festa4', 'Festa, 4 ou mais']];

export function Ajustes() {
  const aj = useAjustes();
  const [a, setA] = useState<TAj | null>(null);
  useEffect(() => { if (aj && !a) setA(JSON.parse(JSON.stringify(aj))); }, [aj]);
  if (!a) return <main class="tela sem-nav"><Topo titulo="Ajustes" /></main>;
  const num = (s: string) => { const n = Number(s.replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
  async function gravar(x: TAj) { await salvar('config', x); agendarSync(); avisar('Ajustes salvos'); }
  return <main class="tela sem-nav">
    <Topo titulo="Ajustes de porções" padrao="/perfil" />
    <p class="mudo" style={{ margin: 0 }}>Quanto da porção cheia cada pessoa come, conforme o contexto e o papel do prato. 1 = porção cheia.</p>
    <div style={{ overflowX: 'auto' }} class="card">
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
        <thead><tr><th style={{ textAlign: 'left', padding: 8 }}>Contexto</th>{PAPEIS.map((p) => <th style={{ padding: 8 }}>{p.nome.slice(0, 7)}</th>)}</tr></thead>
        <tbody>{LINHAS.map(([k, l]) => <tr style={{ borderTop: '1px solid var(--linha)' }}><th scope="row" style={{ textAlign: 'left', padding: 8, fontWeight: 500 }}>{l}</th>
          {PAPEIS.map((p) => <td style={{ padding: 4 }}><input aria-label={`${l}, ${p.nome}`} inputMode="decimal" value={String(a.fatores[k][p.v]).replace('.', ',')} onChange={(e) => setA({ ...a, fatores: { ...a.fatores, [k]: { ...a.fatores[k], [p.v]: num((e.target as HTMLInputElement).value) } } })} style={{ width: 52, minHeight: 40, textAlign: 'center', border: '1px solid var(--linha)', borderRadius: 8 }} /></td>)}</tr>)}</tbody>
      </table>
    </div>
    <label class="campo"><span>Uma criança equivale a quanto de um adulto?</span><input inputMode="decimal" value={String(a.pesoCrianca).replace('.', ',')} onChange={(e) => setA({ ...a, pesoCrianca: num((e.target as HTMLInputElement).value) })} /></label>
    {Object.keys(a.secoes).length > 0 && <section class="card pad"><h2>Seções que você corrigiu</h2>{Object.entries(a.secoes).map(([k, v]) => <div class="check"><span style={{ flex: 1 }}>{k} → {v}</span><button class="btn pequeno ghost" onClick={() => { const s = { ...a.secoes }; delete s[k]; setA({ ...a, secoes: s }); }}>Esquecer</button></div>)}</section>}
    <button class="btn" onClick={() => gravar(a)}>Salvar ajustes</button>
    <button class="btn ghost" onClick={() => { const p = { ...ajustesPadrao(), ultimoBackup: a.ultimoBackup }; setA(p); gravar(p); }}>Voltar aos valores padrão</button>
  </main>;
}
