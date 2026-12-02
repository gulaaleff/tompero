import { useState } from 'preact/hooks';
import { Icone } from '../components/Icone';
import { FotoReceita, Folha, Vazio } from '../components/ui';
import { Ingredientes, Passos, Fonte } from '../components/VisaoReceita';
import { FolhaCompartilhar } from '../components/FolhaCompartilhar';
import { useLive, voltar, ir, avisar } from '../lib/hooks';
import { db, salvar, apagar } from '../lib/db';
import { marcarFeita, gravarReceita, removerReceita, novaColecao } from '../lib/acoes';
import { adicionarFoto, urlDaFoto } from '../lib/fotos';
import { textoReceita, linkApp } from '../lib/compartilhar';
import { agendarSync } from '../lib/sync';
import type { Receita } from '../lib/types';

const CORES = ['#4F5D27', '#A34B32', '#C28A2E', '#7A6A4F', '#3E6B7A', '#8A4F6B'];

export function Ficha({ id }: { id: string }) {
  const r = useLive(() => db.receitas.get(id), [id]);
  const fotos = useLive(() => db.fotos.where('receitaId').equals(id).toArray(), [id]);
  const colecoes = useLive(() => db.colecoes.orderBy('ordem').toArray(), []);
  const [folha, setFolha] = useState<'' | 'feita' | 'enviar' | 'fav' | 'fotos' | 'obs' | 'mais'>('');
  const [nota, setNota] = useState(0);
  const [obs, setObs] = useState('');
  const [novaCol, setNovaCol] = useState('');
  if (r === undefined) return <main class="tela sem-nav" />;
  if (!r) return <main class="tela sem-nav"><Vazio titulo="Receita não encontrada"><a class="btn" href="#/caderno">Ir para o caderno</a></Vazio></main>;
  const rec = r as Receita;
  const nFotos = fotos?.length ?? 0;
  const acao = (icone: string, rot: string, fn: () => void, on = false) => <button class="card" onClick={fn} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 68, borderRadius: 14, cursor: 'pointer', fontWeight: 600, fontSize: 12, background: on ? 'var(--dest-txt)' : '#fff', color: on ? '#fff' : 'var(--txt)', borderColor: on ? 'var(--dest-txt)' : 'var(--linha)' }}><Icone n={icone} s={22} />{rot}</button>;
  async function aoEscolherFoto(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    await adicionarFoto(rec.id, f, !(fotos ?? []).some((x) => x.capa)); agendarSync(); avisar('Foto adicionada');
    (e.target as HTMLInputElement).value = '';
  }
  return <main class="tela sem-nav" style={{ paddingTop: 0 }}>
    <div style={{ position: 'relative', margin: '0 -20px' }}>
      <FotoReceita r={rec} h={300} raio={0} credito marca />
      <div style={{ position: 'absolute', top: 16, left: 16, right: 16, display: 'flex', justifyContent: 'space-between' }}>
        <button class="ico-btn claro" aria-label="Voltar" onClick={() => voltar('/caderno')}><Icone n="back" /></button>
        <div style={{ display: 'flex', gap: 10 }}>
          <button class="ico-btn claro" aria-label={rec.favorita ? 'Favorita: organizar coleções' : 'Favoritar'} onClick={() => setFolha('fav')}><Icone n="heart" cor={rec.favorita ? 'var(--dest)' : 'currentColor'} /></button>
          <button class="ico-btn claro" aria-label="Fotos" onClick={() => setFolha('fotos')}><Icone n="camera" /></button>
        </div>
      </div>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><span class="selo pri">{rec.tipo}</span><span class="selo">{rec.pais}</span>{nFotos > 0 && <span class="selo">{nFotos} foto{nFotos > 1 ? 's' : ''}</span>}</div>
      <h1 style={{ fontSize: 30 }}>{rec.titulo || 'Sem título'}</h1>
      <p class="mudo" style={{ margin: 0, fontSize: 14 }}>{rec.rendimento} porções{rec.tempoMin ? ` · ${rec.tempoMin} min` : ''}{rec.nota ? ` · nota ${rec.nota}` : ''}{rec.ultimaVez ? ` · última vez em ${new Date(rec.ultimaVez).toLocaleDateString('pt-BR')}` : ''}</p>
    </div>
    <div style={{ display: 'flex', gap: 8 }}>
      {acao('check', rec.jaFiz ? `Já fiz · ${rec.vezes}x` : 'Já fiz', () => { setNota(rec.nota ?? 0); setFolha('feita'); }, rec.jaFiz)}
      {acao('scale', 'Porções', () => ir(`/porcoes/${rec.id}`))}
      {acao('edit', 'Editar', () => ir(`/receita/${rec.id}/editar`))}
      {acao('share', 'Enviar', () => setFolha('enviar'))}
    </div>
    <Ingredientes ings={rec.ingredientes} direita={`${rec.rendimento} porções`} />
    <Passos passos={rec.passos} />
    <button class="card pad" style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }} onClick={() => { setObs(rec.obs ?? ''); setFolha('obs'); }}>
      <span class="sobre">Minhas observações</span>
      <span style={{ fontSize: 15 }}>{rec.obs || <span class="mudo">Toque para anotar o que mudar na próxima vez.</span>}</span>
    </button>
    <a class="btn" href={`#/cozinhar/${rec.id}`}><Icone n="pot" s={20} />Modo cozinhar</a>
    <Fonte r={rec} />
    <button class="btn perigo" style={{ alignSelf: 'center' }} onClick={async () => { if (confirm(`Remover “${rec.titulo}” do caderno? As fotos também serão apagadas.`)) { await removerReceita(rec.id); ir('/caderno'); } }}>Remover do caderno</button>

    <Folha aberta={folha === 'feita'} fechar={() => setFolha('')} titulo="Fiz essa receita">
      <p class="mudo" style={{ margin: 0 }}>Que nota você dá desta vez?</p>
      <div style={{ display: 'flex', gap: 8 }} role="radiogroup" aria-label="Nota">{[1, 2, 3, 4, 5].map((n) => <button role="radio" aria-checked={nota === n} class="chip" aria-pressed={nota === n} style={{ flex: 1 }} onClick={() => setNota(n)}>{n}</button>)}</div>
      <button class="btn" onClick={async () => { await marcarFeita(rec, nota || undefined); setFolha(''); avisar(`Registrado: ${rec.vezes + 1}ª vez`); }}>Registrar</button>
      {rec.jaFiz && <button class="btn txt" onClick={async () => { await gravarReceita({ ...rec, jaFiz: false, vezes: 0, ultimaVez: undefined }); setFolha(''); }}>Voltar para “quero fazer”</button>}
    </Folha>

    <Folha aberta={folha === 'obs'} fechar={() => setFolha('')} titulo="Minhas observações">
      <label class="campo"><span class="sr">Observações</span><textarea value={obs} onInput={(e) => setObs((e.target as HTMLTextAreaElement).value)} placeholder="Ex.: menos sal, dobrar o molho" /></label>
      <button class="btn" onClick={async () => { await gravarReceita({ ...rec, obs }); setFolha(''); }}>Salvar</button>
    </Folha>

    <Folha aberta={folha === 'fav'} fechar={() => setFolha('')} titulo="Favoritos e coleções">
      <label class="check"><input type="checkbox" checked={rec.favorita} onChange={async (e) => gravarReceita({ ...rec, favorita: (e.target as HTMLInputElement).checked })} /><span class="nome" style={{ fontWeight: 600 }}>Favorita</span></label>
      <div class="sobre">Coleções</div>
      {colecoes?.map((c) => <label class="check"><input type="checkbox" checked={c.receitas.includes(rec.id)} onChange={async (e) => {
        const on = (e.target as HTMLInputElement).checked;
        await salvar('colecoes', { ...c, receitas: on ? [...c.receitas, rec.id] : c.receitas.filter((x) => x !== rec.id) });
        if (on && !rec.favorita) await gravarReceita({ ...rec, favorita: true });
        agendarSync();
      }} /><span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 4, background: c.cor }} /><span class="nome">{c.nome}</span></label>)}
      <div style={{ display: 'flex', gap: 8 }}><input aria-label="Nome da nova coleção" placeholder="Nova coleção" value={novaCol} onInput={(e) => setNovaCol((e.target as HTMLInputElement).value)} style={{ flex: 1, minHeight: 44, border: '1px solid var(--linha)', borderRadius: 10, padding: '0 10px' }} />
        <button class="btn pequeno" disabled={!novaCol.trim()} onClick={async () => { const c = await novaColecao(novaCol.trim(), CORES[(colecoes?.length ?? 0) % CORES.length]); await salvar('colecoes', { ...c, receitas: [rec.id] }); if (!rec.favorita) await gravarReceita({ ...rec, favorita: true }); setNovaCol(''); }}>Criar</button></div>
    </Folha>

    <Folha aberta={folha === 'fotos'} fechar={() => setFolha('')} titulo="Fotos da receita">
      <label class="btn" style={{ cursor: 'pointer' }}><Icone n="camera" s={20} />Tirar ou escolher foto<input type="file" accept="image/*" class="sr" onChange={aoEscolherFoto} /></label>
      {!nFotos && <p class="mudo peq" style={{ margin: 0 }}>Sem foto sua, o app mostra uma foto de exemplo da internet, com crédito.</p>}
      <div class="grade2">{fotos?.map((f) => <div class="card" style={{ overflow: 'hidden' }}>
        <div class="foto" style={{ height: 120, borderRadius: 0 }}>{urlDaFoto(f) ? <img src={urlDaFoto(f)} alt="Foto da receita" /> : <span class="peq mudo" style={{ padding: 8, display: 'block' }}>Baixando…</span>}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: 6 }}>
          <button class="btn txt" style={{ fontSize: 13 }} disabled={f.capa} onClick={async () => { for (const o of fotos!) if (o.capa) await salvar('fotos', { ...o, capa: false }); await salvar('fotos', { ...f, capa: true }); agendarSync(); }}>{f.capa ? 'Capa' : 'Usar como capa'}</button>
          <button class="ico-btn" aria-label="Apagar foto" onClick={async () => { if (confirm('Apagar esta foto?')) { await apagar('fotos', f.id); agendarSync(); } }}><Icone n="trash" s={20} /></button>
        </div></div>)}</div>
    </Folha>

    <FolhaCompartilhar aberta={folha === 'enviar'} fechar={() => setFolha('')} tipo="receita" item={rec} texto={(l) => textoReceita(rec, undefined, undefined, l)} />
  </main>;
}
