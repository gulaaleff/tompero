import { useEffect, useState } from 'preact/hooks';
import { Icone } from '../components/Icone';
import { Topo, Folha } from '../components/ui';
import { CampoSenha } from './Entrar';
import { problemaSenha, traduzirErroAuth } from '../lib/senha';
import { useLive, usePerfil, useSessao, ir, avisar } from '../lib/hooks';
import { db, salvar } from '../lib/db';
import { sb, temNuvem } from '../lib/supabase';
import { desativarLink, linkApp, copiar } from '../lib/compartilhar';
import { comprimir, urlDaFoto } from '../lib/fotos';
import { exportar, importar } from '../lib/backup';
import { onSync, sincronizar, type EstadoSync } from '../lib/sync';
import { uid } from '../lib/util';
import type { Perfil as TPerfil, Foto } from '../lib/types';

export function Perfil() {
  const perfil = usePerfil();
  const sessao = useSessao();
  const links = useLive(() => db.compartilhados.filter((c) => c.ativo).toArray(), []);
  const foto = useLive(async () => (perfil?.fotoId ? db.fotos.get(perfil.fotoId) : undefined), [perfil?.fotoId]);
  const aj = useLive(() => db.config.get('ajustes'), []);
  const [nome, setNome] = useState('');
  const [sync, setSync] = useState<EstadoSync>();
  const [trocar, setTrocar] = useState(false);
  const [ns, setNs] = useState(''); const [ns2, setNs2] = useState(''); const [erroS, setErroS] = useState('');
  useEffect(() => onSync(setSync), []);
  useEffect(() => { setNome(perfil?.nome ?? ''); }, [perfil?.nome]);
  const p: TPerfil = perfil ?? { id: 'perfil', nome: '', alteradoEm: 0 };
  const email = sessao?.user?.email ?? p.email;
  async function salvarNome() { if (nome.trim() === p.nome) return; await salvar('config', { ...p, nome: nome.trim() }); if (sb && sessao) sb.auth.updateUser({ data: { nome: nome.trim() } }); sincronizar(); avisar('Nome salvo'); }
  async function trocarFoto(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    const { blob, w, h } = await comprimir(f, 512);
    const ft: Foto = { id: uid(), receitaId: '_perfil', blob, w, h, capa: false, criadaEm: Date.now(), alteradoEm: Date.now() };
    await salvar('fotos', ft); await salvar('config', { ...p, fotoId: ft.id }); sincronizar();
  }
  async function sair() { if (!confirm('Sair da conta? Os dados continuam salvos na nuvem.')) return; await sincronizar(); await sb?.auth.signOut(); await db.delete(); localStorage.removeItem('tompero:local'); location.hash = '/entrar'; location.reload(); }
  async function excluir() {
    if (!confirm('Excluir a conta e TODOS os dados (receitas, fotos, eventos, listas e links)? Isso não pode ser desfeito.')) return;
    if (sb && sessao) {
      for (const bucket of ['fotos', 'publico']) {
        const { data } = await sb.storage.from(bucket).list(sessao.user.id, { limit: 1000 });
        if (data?.length) await sb.storage.from(bucket).remove(data.map((f) => `${sessao.user.id}/${f.name}`));
      }
      const { error } = await sb.rpc('excluir_minha_conta');
      if (error) { avisar('Não foi possível excluir agora. Tente com conexão.'); return; }
      await sb.auth.signOut();
    }
    await db.delete(); localStorage.clear(); location.hash = '/entrar'; location.reload();
  }
  const ultimoBk = (aj as any)?.ultimoBackup as number | undefined;
  return <main class="tela sem-nav">
    <Topo titulo="Perfil" padrao="/" />
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 96, height: 96, borderRadius: '50%', background: 'var(--dest-txt)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--disp)', fontWeight: 800, fontSize: 40, overflow: 'hidden' }}>
        {urlDaFoto(foto) ? <img src={urlDaFoto(foto)} alt="Foto de perfil" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (p.nome || '?').slice(0, 1).toUpperCase()}
      </div>
      <label class="btn txt" style={{ cursor: 'pointer' }}>Trocar foto (opcional)<input type="file" accept="image/*" class="sr" onChange={trocarFoto} /></label>
    </div>
    <section class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <label class="campo"><span>Nome</span><input value={nome} onInput={(e) => setNome((e.target as HTMLInputElement).value)} onBlur={salvarNome} placeholder="Seu nome" /></label>
      <div class="campo"><span>Conta</span><span class="mudo">{temNuvem ? (email ? `${email} · usado para entrar` : 'Sem conta: dados só neste aparelho') : 'Modo local: dados só neste aparelho'}</span></div>
      {temNuvem && !sessao && <a class="btn" href="#/entrar">Entrar ou criar conta</a>}
      {temNuvem && sessao && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><span class="peq mudo"><Icone n="cloud" s={16} /> {sync?.status === 'ok' ? `Sincronizado${sync.ultima ? ' às ' + new Date(sync.ultima).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''}` : sync?.status === 'sincronizando' ? 'Sincronizando…' : sync?.status === 'offline' ? 'Sem conexão; sincroniza quando voltar' : sync?.status === 'erro' ? 'Falha ao sincronizar' : ''}</span><button class="btn pequeno ghost" onClick={() => sincronizar()}>Sincronizar</button></div>}
    </section>
    <section class="card" style={{ padding: '6px 16px' }}>
      <h2 style={{ padding: '10px 0 4px' }}>Links compartilhados</h2>
      {!links?.length && <p class="peq mudo">Nenhum link ativo.</p>}
      {links?.map((c) => <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid var(--linha)' }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--pri-suave)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icone n="link" s={20} cor="var(--pri)" /></div>
        <button class="btn txt" style={{ flex: 1, minWidth: 0, flexDirection: 'column', alignItems: 'flex-start', color: 'var(--txt)', padding: 0 }} onClick={() => copiar(linkApp('/s/' + c.code)).then(() => avisar('Link copiado'))}><span style={{ fontWeight: 600 }}>{c.titulo}</span><span class="peq" style={{ color: 'var(--dest-txt)' }}>{c.tipo === 'receita' ? 'Receita' : 'Lista de compras'} · ativo · copiar</span></button>
        <button class="btn pequeno ghost" onClick={async () => { await desativarLink(c.code); sincronizar(); avisar('Link desativado'); }}>Desativar</button></div>)}
    </section>
    <section class="card" style={{ padding: '6px 16px' }}>
      <a href="#/ajustes" class="check" style={{ textDecoration: 'none', color: 'var(--txt)' }}><Icone n="scale" /><span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 600 }}>Ajustes de porções</span><span class="peq mudo">Fatores de festa, peso da criança, seções</span></span><Icone n="chev" s={20} /></a>
      <button class="check" style={{ width: '100%', border: 0, background: 'transparent', textAlign: 'left' }} onClick={exportar}><Icone n="copy" /><span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 600 }}>Exportar backup</span><span class="peq mudo">{ultimoBk ? `Último em ${new Date(ultimoBk).toLocaleDateString('pt-BR')}` : 'Arquivo com receitas, fotos e listas'}</span></span></button>
      <label class="check" style={{ borderBottom: 0 }}><Icone n="plus" /><span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 600 }}>Importar backup</span><span class="peq mudo">Junta com o que já existe</span></span><input type="file" accept="application/json,.json" class="sr" onChange={async (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return; try { const n = await importar(f); avisar(`${n} receitas importadas`); sincronizar(); } catch (err: any) { avisar(err.message); } }} /></label>
    </section>
    {temNuvem && sessao && <button class="btn ghost" onClick={() => { setTrocar(true); setErroS(''); setNs(''); setNs2(''); }}>Trocar senha</button>}
    {temNuvem && sessao && <button class="btn ghost" onClick={sair}>Sair da conta</button>}
    <a href="#/privacidade" class="peq" style={{ textAlign: 'center' }}>Aviso de privacidade</a>
    <Folha aberta={trocar} fechar={() => setTrocar(false)} titulo="Trocar senha">
      <CampoSenha rotulo="Nova senha" valor={ns} onInput={setNs} novo />
      <CampoSenha rotulo="Repita a nova senha" valor={ns2} onInput={setNs2} novo />
      <span class="peq mudo">Pelo menos 8 caracteres, com letras e números.</span>
      {erroS && <p class="aviso" role="alert" style={{ margin: 0 }}>{erroS}</p>}
      <button class="btn" onClick={async () => {
        const p = problemaSenha(ns); if (p) { setErroS(p); return; }
        if (ns !== ns2) { setErroS('As senhas não conferem.'); return; }
        const { error } = await sb!.auth.updateUser({ password: ns });
        if (error) { setErroS(traduzirErroAuth(error.message)); return; }
        setTrocar(false); avisar('Senha alterada');
      }}>Salvar nova senha</button>
    </Folha>
    <button class="btn perigo" style={{ alignSelf: 'center' }} onClick={excluir}>Excluir conta e todos os dados</button>
    <p class="peq mudo" style={{ textAlign: 'center', margin: 0 }}>Tômpero · versão {__VERSAO__}</p>
  </main>;
}
declare const __VERSAO__: string;
