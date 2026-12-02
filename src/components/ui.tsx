import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Icone } from './Icone';
import { useLive, voltar, registrarToast } from '../lib/hooks';
import { db } from '../lib/db';
import { fotoExemplo } from '../lib/catalogo';
import { urlDaFoto } from '../lib/fotos';
import type { ReceitaBase, Receita, FotoExemplo } from '../lib/types';

const NAV = [['/', 'home', 'Início'], ['/explorar', 'search', 'Explorar'], ['/caderno', 'book', 'Caderno'], ['/banquete', 'cal', 'Banquete'], ['/feira', 'cart', 'Feira']];
export function Nav({ ativo }: { ativo: string }) {
  return <nav class="inferior" aria-label="Navegação principal">
    {NAV.map(([h, i, l]) => <a href={'#' + h} aria-current={ativo === h ? 'page' : undefined}><Icone n={i} /><span>{l}</span></a>)}
  </nav>;
}

export function Topo({ titulo, padrao = '/', direita }: { titulo: string; padrao?: string; direita?: ComponentChildren }) {
  return <header class="topo"><button class="voltar" aria-label="Voltar" onClick={() => voltar(padrao)}><Icone n="back" s={24} /></button><h1 style={{ fontSize: 20 }}>{titulo}</h1>{direita}</header>;
}

export function Stepper({ rotulo, valor, onChange, min = 0, max = 999, sub }: { rotulo: string; valor: number; onChange: (n: number) => void; min?: number; max?: number; sub?: string }) {
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
    <div><div style={{ fontWeight: 600 }}>{rotulo}</div>{sub && <div class="peq mudo">{sub}</div>}</div>
    <div class="stepper">
      <button type="button" aria-label={`Diminuir ${rotulo.toLowerCase()}`} onClick={() => onChange(Math.max(min, valor - 1))}>−</button>
      <output aria-live="polite">{valor}</output>
      <button type="button" aria-label={`Aumentar ${rotulo.toLowerCase()}`} onClick={() => onChange(Math.min(max, valor + 1))}>+</button>
    </div>
  </div>;
}

export function Folha({ aberta, fechar, titulo, children }: { aberta: boolean; fechar: () => void; titulo: string; children: ComponentChildren }) {
  useEffect(() => {
    if (!aberta) return;
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar(); };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [aberta]);
  if (!aberta) return null;
  return <div class="folha-fundo" onClick={fechar}>
    <div class="folha" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
      <div class="alca" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2>{titulo}</h2><button class="ico-btn" aria-label="Fechar" onClick={fechar}><Icone n="x" /></button></div>
      {children}
    </div>
  </div>;
}

export function Toast() {
  const [m, setM] = useState<string | null>(null);
  useEffect(() => { let t: any; registrarToast((x) => { setM(x); clearTimeout(t); t = setTimeout(() => setM(null), 2800); }); }, []);
  return m ? <div class="toast" role="status">{m}</div> : null;
}

const TINTAS = ['#E8D7BF', '#EADFB8', '#DCE3C8', '#E3D3C8'];
function tinta(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return TINTAS[Math.abs(h) % TINTAS.length]; }

/** Capa: foto minha > foto da receita > Wikimedia > cor. */
export function FotoReceita({ r, h, raio = 14, credito = false, marca = false, w }: { r: ReceitaBase | Receita; h: number; raio?: number; credito?: boolean; marca?: boolean; w?: number | string }) {
  const minha = useLive(async () => ('jaFiz' in r ? db.fotos.where('receitaId').equals(r.id).filter((f) => f.capa).first() : undefined), [r.id]);
  const [ext, setExt] = useState<FotoExemplo | null | undefined>(r.fotoExemplo);
  useEffect(() => {
    setExt(r.fotoExemplo);
    if (!r.fotoExemplo) { let vivo = true; fotoExemplo(r.busca || r.titulo).then((f) => vivo && setExt(f)); return () => { vivo = false; }; }
  }, [r.id, r.fotoExemplo?.url]);
  const urlMinha = urlDaFoto(minha);
  const src = urlMinha ?? ext?.url;
  return <div class="foto" style={{ height: h, borderRadius: raio, width: w, background: tinta(r.titulo) }} role={src ? undefined : 'img'} aria-label={src ? undefined : `Sem foto: ${r.titulo}`}>
    {src && <img src={src} alt={urlMinha ? `Minha foto de ${r.titulo}` : `Foto de exemplo de ${r.titulo}`} loading="lazy" />}
    {marca && src && <span class="marca">{urlMinha ? 'Foto minha' : 'Foto de exemplo'}</span>}
    {credito && !urlMinha && ext?.credito && (ext.link ? <a class="cred" href={ext.link} target="_blank" rel="noopener">{ext.credito}</a> : <span class="cred">{ext.credito}</span>)}
  </div>;
}

export function ItemReceita({ r }: { r: Receita }) {
  return <a class="card item" href={`#/receita/${r.id}`}>
    <FotoReceita r={r} h={68} raio={12} w={68} />
    <div class="info">
      <span class="tit">{r.titulo}</span>
      <span class="peq mudo">{r.tipo} · {r.pais}</span>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {r.jaFiz ? <span class="selo feito">Já fiz {r.vezes}x{r.nota ? ` · nota ${r.nota}` : ''}</span> : <span class="selo">Quero fazer</span>}
        {r.favorita && <span class="selo pri">Favorita</span>}
      </div>
    </div>
    <Icone n="chev" s={20} cor="var(--mudo)" />
  </a>;
}

export function Vazio({ titulo, texto, children }: { titulo: string; texto?: string; children?: ComponentChildren }) {
  return <div class="vazio"><h3>{titulo}</h3>{texto && <p style={{ margin: 0 }}>{texto}</p>}{children}</div>;
}
