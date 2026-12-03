import { useState } from 'preact/hooks';
import { Logo } from '../components/Icone';
import { sb, fimRecuperacao } from '../lib/supabase';
import { ir, useSessao, avisar } from '../lib/hooks';
import { problemaSenha, traduzirErroAuth } from '../lib/senha';
import { CampoSenha } from './Entrar';

/** Aberta pelo link "Esqueci a senha": a sessão já vem do link, falta definir a senha nova. */
export function NovaSenha() {
  const sessao = useSessao();
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function salvar(e: Event) {
    e.preventDefault(); setErro('');
    const p = problemaSenha(s1); if (p) { setErro(p); return; }
    if (s1 !== s2) { setErro('As senhas não conferem.'); return; }
    setOcupado(true);
    const { error } = await sb!.auth.updateUser({ password: s1 });
    setOcupado(false);
    if (error) { setErro(traduzirErroAuth(error.message)); return; }
    fimRecuperacao();
    avisar('Senha nova salva');
    ir(location.hash === '#/' ? '/?' : '/');
  }

  return <main class="tela sem-nav" style={{ gap: 18 }}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '32px 0 4px' }}>
      <Logo s={64} /><h1 style={{ margin: 0 }}>Criar senha nova</h1>
    </div>
    {sessao === null && <p class="aviso">O link expirou ou já foi usado. Volte para a entrada e peça outro em “Esqueci a senha”.</p>}
    {sessao === null && <button class="btn" onClick={() => { fimRecuperacao(); ir('/entrar'); }}>Voltar para a entrada</button>}
    {sessao && <form class="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={salvar}>
      <p class="peq mudo" style={{ margin: 0 }}>Conta: {sessao.user.email}</p>
      <CampoSenha rotulo="Nova senha" valor={s1} onInput={setS1} novo />
      <span class="peq mudo" style={{ marginTop: -8 }}>Pelo menos 8 caracteres, com letras e números.</span>
      <CampoSenha rotulo="Repita a nova senha" valor={s2} onInput={setS2} novo />
      {erro && <p class="aviso" role="alert" style={{ margin: 0 }}>{erro}</p>}
      <button class="btn" disabled={ocupado}>{ocupado ? 'Aguarde…' : 'Salvar e entrar'}</button>
    </form>}
  </main>;
}
