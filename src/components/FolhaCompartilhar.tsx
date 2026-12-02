import { useState } from 'preact/hooks';
import { Folha } from './ui';
import { Icone } from './Icone';
import { abrirWhatsApp, copiar, criarLink, compartilharNativo } from '../lib/compartilhar';
import { temNuvem } from '../lib/supabase';
import { avisar } from '../lib/hooks';
import type { Receita, Lista } from '../lib/types';

export function FolhaCompartilhar({ aberta, fechar, tipo, item, texto }: { aberta: boolean; fechar: () => void; tipo: 'receita' | 'lista'; item: Receita | Lista; texto: (link?: string) => string }) {
  const [link, setLink] = useState<string>();
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState('');
  async function gerar() {
    setGerando(true); setErro('');
    try { const l = await criarLink(tipo, item); setLink(l); await copiar(l); avisar('Link copiado'); }
    catch (e: any) { setErro(e.message || 'Não foi possível gerar o link.'); }
    finally { setGerando(false); }
  }
  const titulo = tipo === 'receita' ? (item as Receita).titulo : (item as Lista).nome;
  return <Folha aberta={aberta} fechar={fechar} titulo={tipo === 'receita' ? 'Enviar receita' : 'Enviar lista'}>
    <button class="btn" style={{ background: 'var(--dest-txt)', borderColor: 'var(--dest-txt)' }} onClick={() => abrirWhatsApp(texto(link))}><Icone n="chat" s={20} />Enviar no WhatsApp</button>
    <div class="linha-btns">
      <button class="btn ghost" onClick={async () => { (await copiar(texto(link))) ? avisar('Texto copiado') : avisar('Não deu para copiar'); }}><Icone n="copy" s={18} />Copiar texto</button>
      {'share' in navigator && <button class="btn ghost" onClick={() => compartilharNativo(titulo, texto(link))}><Icone n="share" s={18} />Outros apps</button>}
    </div>
    <div class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontWeight: 600 }}>Link do app</div>
      <p class="peq mudo" style={{ margin: 0 }}>Quem recebe abre sem precisar de conta, só para leitura. Você pode desativar o link no Perfil.</p>
      {link ? <div style={{ display: 'flex', gap: 8 }}><input readOnly value={link} style={{ flex: 1, minHeight: 44, border: '1px solid var(--linha)', borderRadius: 10, padding: '0 10px', fontSize: 13 }} onFocus={(e) => (e.target as HTMLInputElement).select()} /><button class="btn pequeno ghost" onClick={() => copiar(link).then(() => avisar('Link copiado'))}>Copiar</button></div>
        : <button class="btn ghost" onClick={gerar} disabled={gerando || !temNuvem}><Icone n="link" s={18} />{gerando ? 'Gerando…' : 'Gerar link'}</button>}
      {!temNuvem && <p class="peq mudo" style={{ margin: 0 }}>Disponível quando a conta na nuvem estiver configurada.</p>}
      {erro && <p class="aviso" style={{ margin: 0 }}>{erro}</p>}
    </div>
  </Folha>;
}
