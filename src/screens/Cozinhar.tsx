import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../components/Icone';
import { useLive, voltar } from '../lib/hooks';
import { db } from '../lib/db';
import { fmtIngrediente } from '../lib/porcoes';

export function Cozinhar({ id }: { id: string }) {
  const r = useLive(() => db.receitas.get(id), [id]);
  const [i, setI] = useState(-1);
  useEffect(() => {
    let lock: any; const pedir = async () => { try { lock = await (navigator as any).wakeLock?.request('screen'); } catch { /* sem suporte */ } };
    pedir(); const v = () => document.visibilityState === 'visible' && pedir();
    document.addEventListener('visibilitychange', v);
    return () => { document.removeEventListener('visibilitychange', v); lock?.release?.(); };
  }, []);
  if (!r) return <main class="tela sem-nav" />;
  const passos = r.passos.filter(Boolean);
  const total = passos.length;
  return <main class="tela sem-nav" style={{ minHeight: '100dvh' }}>
    <header class="topo"><button class="voltar" aria-label="Sair do modo cozinhar" onClick={() => voltar(`/receita/${id}`)}><Icone n="x" s={24} /></button><h1 style={{ fontSize: 18 }}>{r.titulo}</h1><span class="peq mudo">{i < 0 ? 'Separar' : `${i + 1} de ${total}`}</span></header>
    <div class="barra"><div style={{ width: `${((i + 1) / (total + 1)) * 100}%` }} /></div>
    <section style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, justifyContent: 'center', minHeight: '55dvh' }} aria-live="polite">
      {i < 0 ? <><h2 style={{ fontSize: 24 }}>Separe os ingredientes</h2><ul class="lista-ing" style={{ fontSize: 18 }}>{r.ingredientes.map((x) => <li>{fmtIngrediente(x)}</li>)}</ul></>
        : <><div class="sobre" style={{ color: 'var(--dest-txt)' }}>Passo {i + 1}</div><p style={{ fontSize: 26, lineHeight: 1.35, margin: 0, fontFamily: 'var(--disp)', fontWeight: 600 }}>{passos[i]}</p></>}
    </section>
    <div class="linha-btns" style={{ position: 'sticky', bottom: 16 }}>
      <button class="btn ghost" disabled={i < 0} onClick={() => setI(i - 1)}>Anterior</button>
      {i < total - 1 ? <button class="btn" onClick={() => setI(i + 1)}>{i < 0 ? 'Começar' : 'Próximo'}</button> : <button class="btn" onClick={() => voltar(`/receita/${id}`)}>Terminei</button>}
    </div>
  </main>;
}
